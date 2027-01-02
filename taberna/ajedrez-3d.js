/* ♟️ El tablero del ajedrez en 3D (2026-12-26, dueño: «sus propias fichitas como si fueran en 3D, vistas desde arriba, picadas»; «simple, como si
   fuera un juego de mesa»). Módulo que carga taberna/ajedrez.js recién cuando se abre el juego. Todo está dibujado con código, sin imágenes.
   No sabe de reglas: recibe las fichas y los eventos de comun/ajedrez.js y los muestra. Three.js (MIT) va en lib/, de la casa: no depende de otro sitio. */
import * as T from './lib/three.module.min.js';
let A = Ajedrez;   // (con las casillas del tablero que se está viendo: lo cambia `mapa`)
const M = (c, o = {}) => new T.MeshStandardMaterial({color: c, roughness: .65, ...o});
// 🛡️ La burbuja del Escudo (`br`: por dónde va el brillo que le pasa cada tanto; dueño, 2026-12-27): el borde bien marcado y el centro casi transparente, para que se vea todo el tiempo que dura sin tapar al héroe (dueño, 2026-12-27: «si le queda es muy tenue»).
const burbujaM = () => new T.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {op: {value: 1}, br: {value: -1}}, vertexShader: 'varying float b; varying vec3 q; void main(){ q = position / .62; vec4 p = modelViewMatrix * vec4(position, 1.); b = 1. - abs(dot(normalize(normalMatrix * normal), normalize(-p.xyz))); gl_Position = projectionMatrix * p; }',
  fragmentShader: 'uniform float op; uniform float br; varying float b; varying vec3 q; void main(){ float r = pow(b, 2.2), x = q.y * .8 + q.x * .6, l = smoothstep(.2, 0., abs(x - br)) + .6 * smoothstep(.06, 0., abs(x - br + .34)); gl_FragColor = vec4(mix(mix(vec3(.25, .62, 1.), vec3(.86, .97, 1.), smoothstep(.55, 1., b)), vec3(1.), min(1., l)), min(1., .2 + r * .8 + l * .75) * op); }'});
const add = (p, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
const cil = (a, b, h, n = 24) => new T.CylinderGeometry(a, b, h, n), esf = a => new T.SphereGeometry(a, 20, 14), caja = (a, b, c) => new T.BoxGeometry(a, b, c),
  cono = (a, h, n = 24) => new T.ConeGeometry(a, h, n), tor = (a, b) => new T.TorusGeometry(a, b, 8, 28);
const PI = Math.PI, su = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const EQ = [{b: 0x1f8f7c, t: 0x2fb59c, o: 0x135e52}, {b: 0xb0303c, t: 0xdc4a4f, o: 0x701c26}, {b: 0x2a55b8, t: 0x4a7fe0, o: 0x1a3478}, {b: 0xc79a10, t: 0xf0c93a, o: 0x7d5f08}, {b: 0x7a35a8, t: 0xa960d8, o: 0x4a1c6a}, {b: 0xc85a12, t: 0xf08838, o: 0x7a3408}], TINTA = [0x00707e, 0xb00f1c, 0x0a5cff, 0xc99a00, 0x8f12c4, 0xd05500];   // verde, rojo, azul, amarillo, violeta, naranja

// ---------- Las fichitas ----------
// Para sumar un rol (las razas del GM): una función más acá. `k` trae las telas del equipo y ayudas; dibuja en `cu` (el cuerpo) y `arma`.
// La cáscara de la nuez: una esfera con surcos.
const nuezG = (h = [0, 6.2832]) => { const g = new T.SphereGeometry(.4, 72, 54, ...h), p = g.attributes.position, c = [], v = new T.Vector3(), a = new T.Color(0xc08a4c), b = new T.Color(0x5e3818), q = new T.Color();
  for(let i = 0; i < p.count; i++){ v.fromBufferAttribute(p, i); const x = v.x * 13, y = v.y * 10, z = v.z * 13, w = Math.abs(Math.sin(x + 1.7 * Math.sin(y * .9 + z * .4)) * .6 + Math.sin(y * 1.3 + 1.9 * Math.sin(x * .7 - z * .5)) * .5), k = Math.pow(Math.max(0, 1 - w * 1.5), 1.6); v.multiplyScalar(1.02 - .075 * k); p.setXYZ(i, v.x * .94, v.y * 1.14, v.z * .92); q.copy(a).lerp(b, k); c.push(q.r, q.g, q.b); }
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; };
const FIG = {
  warrior(k){ const {cu, arma} = k; k.pies(); add(cu, cil(.17, .22, .34), k.tela, 0, .4, 0); add(cu, tor(.2, .03), k.cuero, 0, .33, 0, PI / 2); add(cu, esf(.19), k.piel, 0, .74, 0); k.ojos(.75, .175);
    add(cu, new T.SphereGeometry(.21, 24, 12, 0, 6.3, 0, 1.45), k.acero, 0, .77, -.01); [-1, 1].forEach(s => add(cu, cono(.055, .24), M(0xf2e6c8), s * .25, .9, 0, 0, 0, -s * .55)); add(cu, cono(.13, .22), M(0xc46a2a), 0, .6, .12, PI - .3);
    arma.position.set(.29, .45, .1); add(arma, esf(.075), k.piel); add(arma, cil(.028, .028, .85), k.mad, 0, .16, 0); add(arma, cil(.2, .2, .045), k.acero, .08, .45, 0, PI / 2).scale.set(.85, 1, 1); k.mano(-.27, .42, .1); },
  asalto(k){ const {cu, arma} = k; k.pies(); add(cu, cil(.13, .2, .36), k.osc, 0, .4, 0, .12); add(cu, tor(.17, .025), k.cuero, 0, .32, 0, PI / 2); add(cu, esf(.165), k.piel, 0, .7, .04); k.ojos(.72, .195);
    add(cu, new T.SphereGeometry(.185, 24, 14, 0, 6.3, 0, 1.75), k.tela, 0, .73, .01); add(cu, cono(.08, .2), k.tela, 0, .87, -.12, -1.1); add(cu, cil(.15, .17, .1), k.tela, 0, .61, .05); add(cu, caja(.09, .03, .36), k.tela, .1, .56, -.24, .5, -.25);
    arma.position.set(.26, .42, .2); const pu = (g, x) => { add(g, esf(.065), k.piel, x); add(g, cil(.022, .022, .1), k.mad, x, 0, .02, PI / 2); add(g, caja(.12, .02, .025), k.oro, x, 0, .08); add(g, cono(.035, .32, 4), k.acero, x, 0, .25, PI / 2); }; pu(arma, 0);
    const o = new T.Group(); o.position.set(-.26, .4, .16); o.rotation.set(-.5, .4, 0); cu.add(o); pu(o, 0); },
  tanque(k){ const {cu, arma} = k; k.pies(); add(cu, cil(.24, .28, .4), k.acero, 0, .42, 0); add(cu, cil(.285, .3, .1), k.tela, 0, .28, 0); [-1, 1].forEach(s => add(cu, esf(.14), k.acero, s * .28, .6, 0)); add(cu, cil(.19, .2, .32), k.acero, 0, .8, 0);
    add(cu, esf(.19), k.acero, 0, .95, 0).scale.y = .55; add(cu, caja(.27, .045, .05), M(0x15100c), 0, .83, .175); add(cu, cono(.06, .28), k.tela, 0, 1.13, -.05, -.4);
    arma.position.set(-.16, .48, .34); add(arma, cil(.32, .32, .06, 6), k.tela, 0, 0, 0, PI / 2); add(arma, tor(.3, .032), k.oro); add(arma, esf(.09), k.oro, 0, 0, .04); k.mano(.34, .42, .08); },
  shooter(k){ const {cu, arma} = k; k.pies(); add(cu, cono(.27, .6), k.tela, 0, .44, 0); add(cu, esf(.17), k.piel, 0, .73, .02); k.ojos(.74, .18); add(cu, cil(.33, .33, .03), k.osc, 0, .83, 0); add(cu, cil(.13, .19, .18), k.osc, 0, .92, 0); add(cu, tor(.175, .02), k.oro, 0, .86, 0, PI / 2);
    add(cu, cono(.03, .3), M(0xfff0d0), .17, 1, -.05, -.5, 0, -.4); arma.position.set(.02, .5, .28); add(arma, cil(.035, .045, .62), k.acero, 0, .03, .22, PI / 2); add(arma, caja(.07, .1, .28), k.mad, 0, -.02, -.1, .15); add(arma, cil(.065, .05, .1), k.oro, 0, .03, .54, PI / 2);
    [-.09, .09].forEach((x, i) => add(arma, esf(.07), k.piel, x * .8, -.02, i * .18 - .05)); },
  mago(k){ const {cu, arma} = k; add(cu, cono(.31, .75), k.tela, 0, .48, 0); add(cu, tor(.27, .025), k.oro, 0, .2, 0, PI / 2); add(cu, esf(.17), k.piel, 0, .77, .02); k.ojos(.79, .18); add(cu, cono(.13, .3), M(0xf4f1ea), 0, .6, .14, PI - .25); add(cu, cil(.32, .32, .025), k.osc, 0, .87, 0);
    add(cu, cono(.2, .42), k.osc, 0, 1.08, -.03, -.15); add(cu, cono(.08, .2), k.osc, 0, 1.3, -.12, -.9); arma.position.set(.3, .5, .1); add(arma, esf(.07), k.piel); add(arma, cil(.026, .03, .95), k.mad, 0, .08, 0);
    k.g.orbe = add(arma, new T.IcosahedronGeometry(.11, 0), M(0xffa030, {emissive: 0xff6a10, emissiveIntensity: 1.6}), 0, .64, 0); k.mano(-.24, .5, .14); },
  support(k){ const {cu, arma} = k; k.pies(); add(cu, cil(.17, .26, .42), M(0xf3ead6), 0, .42, 0); add(cu, caja(.13, .42, .03), k.tela, 0, .42, .235, -.2); add(cu, esf(.18), k.piel, 0, .76, 0); k.ojos(.77, .17); add(cu, new T.SphereGeometry(.205, 24, 14, 0, 6.3, 0, 1.75), k.tela, 0, .79, -.03);
    k.g.orbe = add(cu, tor(.17, .02), M(0xffe07a, {emissive: 0xffc830, emissiveIntensity: 1.2}), 0, 1.1, 0, PI / 2); arma.position.set(.28, .46, .12); add(arma, esf(.07), k.piel); add(arma, cil(.026, .026, .5), k.oro, 0, .1, 0); add(arma, esf(.09), k.oro, 0, .38, 0);
    [0, 1, 2].forEach(i => add(arma, tor(.095, .014), k.oro, 0, .38, 0, 0, i * 1.05)); k.mano(-.25, .44, .14); },
  debuffer(k){ const {cu, arma} = k, luz = M(0xb6ff4a, {emissive: 0x8dff20, emissiveIntensity: 1.2}); add(cu, cono(.33, .8), k.osc, 0, .5, 0); add(cu, esf(.2), k.osc, 0, .8, -.02); add(cu, cono(.17, .34), k.osc, 0, 1, -.12, -.6); add(cu, esf(.145), M(0x120d10), 0, .79, .085); [-.05, .05].forEach(x => add(cu, esf(.026), luz, x, .8, .225));
    // La calavera (dueño, 2026-12-27: antes era un caldero y no se entendía), en las dos manos; `boca` es la mandíbula, que se abre al atacar.
    const hu = M(0xf2ead2, {roughness: .5}), ne = M(0x17100c); arma.position.set(0, .5, .37); const c = new T.Group(); arma.add(c); c.rotation.x = -.3;
    add(c, esf(.18), hu, 0, .045, 0).scale.set(.95, .92, 1.08); add(c, esf(.1), hu, 0, -.045, .1).scale.set(1.15, .75, .85); [-1, 1].forEach(l => { add(c, esf(.055), ne, l * .07, .035, .15).scale.set(1, 1.1, .6); add(c, esf(.02), luz, l * .07, .035, .18); add(arma, esf(.06), M(0x9db58a), l * .185, -.03, .02); }); add(c, cono(.022, .05, 3), ne, 0, -.03, .185);
    for(let i = -2; i < 3; i++) add(c, caja(.026, .04, .022), hu, i * .032, -.105, .165 - Math.abs(i) * .012);
    const m = k.g.boca = new T.Group(); c.add(m); m.position.set(0, -.09, -.01); add(m, esf(.1), hu, 0, -.055, .1).scale.set(1.05, .42, .85); for(let i = -2; i < 3; i++) add(m, caja(.024, .04, .02), hu, i * .031, -.022, .165 - Math.abs(i) * .012); add(c, esf(.075), ne, 0, -.09, .08).scale.set(1, .6, 1); },
  summoner(k){ const {cu, arma} = k, hoja = M(0x6f9a3c), rama = M(0x8a5a2c), miel = M(0xffb020, {emissive: 0xff8a00, emissiveIntensity: .55, roughness: .3}); k.pies(); add(cu, cil(.15, .3, .5), k.osc, 0, .42, 0); add(cu, cil(.2, .315, .2), k.tela, 0, .3, 0);
    for(let i = 0; i < 9; i++){ const a = i * .7; add(cu, cono(.075, .2, 4), i % 2 ? hoja : M(0x8fb84c), Math.sin(a) * .2, .6, Math.cos(a) * .2, Math.cos(a) * 2.5, 0, -Math.sin(a) * 2.5).scale.z = .45; }
    add(cu, esf(.175), k.piel, 0, .78, .03); k.ojos(.79, .195); add(cu, new T.SphereGeometry(.21, 24, 14, 0, 6.3, 0, 2), k.tela, 0, .82, -.045, -.45); add(cu, cono(.12, .26), k.tela, 0, .9, -.17, -1.2); add(cu, tor(.178, .024), k.osc, 0, .82, .075, -.12);
    [-1, 1].forEach(s => { add(cu, cil(.018, .032, .27, 8), rama, s * .17, 1.05, -.02, 0, 0, -s * .55); add(cu, cil(.012, .02, .19, 8), rama, s * .27, 1.21, -.02, 0, 0, s * .1); add(cu, cil(.01, .018, .17, 8), rama, s * .3, 1.12, -.02, 0, 0, -s * 1.15); add(cu, esf(.045), hoja, s * .38, 1.16, -.02).scale.set(1.3, .5, .8); });
    arma.position.set(.33, .48, .12); add(arma, esf(.07), k.piel); k.mano(-.27, .47, .14); const o = k.g.orbe = new T.Group(); cu.add(o); o.position.y = 1.02; const b = new T.Group(); o.add(b); b.position.set(.5, .05, 0);
    // Los cuatro cetros, y se ve uno: el neutro mientras no tiene bicho, y el del bicho que invocó (dueño, 2027-01-02). `cetro(g, bi)` lo cambia.
    k.g.cetros = {}; ['', ...Object.keys(CETRO).filter(x => x)].forEach(x => { const a = new T.Group(), c = new T.Group(); arma.add(a); b.add(c); CETRO[x](k, a, c, rama, hoja); k.g.cetros[x] = [a, c]; }); cetro(k.g, k.bi); },
  avispon(k){ const {cu, arma, g} = k, am = M(0xffc220, {roughness: .45}), ne = M(0x231812, {roughness: .5}), v = new T.Group(); g.base.scale.set(.74, .8, .74); g.aro.scale.setScalar(.74); g.aro.position.y = .1; cu.add(v); v.position.y = .62; g.vuela = v; v.add(arma);
    add(v, esf(.17), ne, 0, .02, 0); add(v, tor(.155, .05), k.tela, 0, .035, .07, .12); add(v, cono(.075, .2, 4), k.tela, .1, -.08, .13, PI - .2, 0, .3).scale.z = .4; add(v, esf(.185), am, 0, .09, .22); [-1, 1].forEach(s => { add(v, esf(.078), M(0x16100c, {roughness: .15}), s * .1, .13, .345).scale.set(.85, 1.15, .7); add(v, esf(.02), M(0xffffff), s * .085, .17, .4); add(v, caja(.12, .03, .03), ne, s * .1, .23, .365, 0, 0, s * .45); add(v, cil(.012, .012, .2, 6), ne, s * .08, .31, .27, .35, 0, -s * .4); add(v, esf(.028), am, s * .12, .4, .305); add(v, cono(.03, .08, 6), ne, s * .04, -.02, .37, PI - .2, 0, s * .4); });
    arma.position.set(0, -.02, -.12); arma.rotation.x = 0; const ab = new T.Group(); arma.add(ab); ab.rotation.x = -.3; [[.165, -.02, am], [.2, -.12, ne], [.205, -.21, am], [.18, -.3, ne], [.135, -.38, am]].forEach(([r, z, m]) => add(ab, esf(r), m, 0, 0, z).scale.z = .5); add(ab, cono(.04, .2), M(0xf2e6c8), 0, 0, -.52, -PI / 2);
    g.alas = [-1, 1].map(s => { const w = new T.Group(); v.add(w); w.position.set(s * .1, .16, -.02); const m = M(0xe6f6ff, {transparent: true, opacity: .72, roughness: .2}); add(w, esf(.2), m, s * .24, .03, -.03, 0, s * .25).scale.set(1.25, .07, .55); add(w, esf(.14), m, s * .18, .01, -.18, 0, s * .7).scale.set(1.2, .07, .55); w.lado = s; w.rotation.z = s * .5; return w; });
    [-1, 1].forEach(s => [0, 1].forEach(i => add(v, cil(.012, .012, .15, 6), ne, s * .1, -.15, .08 - i * .1, .2, 0, s * .4))); },
  wallnut(k){ const {cu, arma, g} = k , o = M(0x7c4d24, {roughness: .85}); g.base.scale.set(.92, .7, .92); g.aro.scale.setScalar(.92); g.aro.position.y = .085; k.g.nuez = add(cu, nuezG(), M(0xffffff, {vertexColors: true, roughness: .8}), 0, .53, 0); add(cu, tor(.4, .034), o, 0, .53, -.03).scale.set(.94, 1.15, 1);
    [-1, 1].forEach(s => { add(cu, esf(.085), M(0xfff8ea), s * .115, .66, .315).scale.set(1, 1.1, .6); add(cu, esf(.036), M(0x1d130d), s * .098, .645, .37); add(cu, caja(.19, .05, .06), M(0x4d2d14), s * .12, .755, .36, 0, 0, s * .4); }); add(cu, caja(.17, .028, .03), M(0x4d2d14), 0, .47, .385); [-1, 1].forEach(s => add(cu, caja(.06, .026, .03), M(0x4d2d14), s * .1, .452, .372, 0, 0, -s * .7));
    add(cu, cil(.022, .03, .12, 8), M(0x5d7a2c), 0, 1.03, 0); [-1, 1].forEach(s => add(cu, esf(.12), k.tela, s * .12, 1.1, 0, 0, 0, s * .45).scale.set(1.15, .22, .6)); },
  // Lobo: en cuatro patas, pecho peludo y un pañuelo del color del equipo. `arma` es la cabeza: muerde.
  lobo(k){ const {cu, arma, g} = k, pe = M(0x7d8896, {roughness: .9}), os = M(0x4a5361, {roughness: .9}), cl = M(0xd9dde2, {roughness: .9}), ne = M(0x17120f, {roughness: .3}); g.base.scale.set(.95, .85, .95); g.aro.scale.setScalar(.95); g.aro.position.y = .104;
    add(cu, esf(.2), pe, 0, .5, -.12).scale.set(.95, .95, 1.35); add(cu, esf(.225), pe, 0, .55, .1); add(cu, esf(.17), cl, 0, .47, .17).scale.set(.85, 1.15, .75); [0, 1, 2].forEach(i => add(cu, cono(.075, .19, 5), os, 0, .74 - i * .035, .02 - i * .14, -1.05).scale.x = .7);
    g.patas = [[-1, .13], [1, .13], [-1, -.27], [1, -.27]].map(([l, z]) => { const p = new T.Group(); cu.add(p); p.position.set(l * .125, .42, z); if(z < 0) add(p, esf(.105), pe, 0, .01, .01).scale.set(.8, 1.2, 1.1); add(p, cil(.055, .045, .28), pe, 0, -.13, 0); add(p, esf(.062), cl, 0, -.26, .025).scale.set(1, .7, 1.35); return p; });
    const co = g.cola = new T.Group(); cu.add(co); co.position.set(0, .56, -.36); co.rotation.x = .75; add(co, esf(.085), pe, 0, 0, -.1).scale.set(.9, .9, 1.7); add(co, esf(.1), os, 0, .01, -.24).scale.set(.9, .9, 1.6); add(co, cono(.075, .18), cl, 0, .015, -.41, -PI / 2);
    add(cu, tor(.155, .06), k.tela, 0, .66, .16, 1.15); add(cu, cono(.115, .24, 4), k.tela, 0, .5, .315, PI - .25).scale.z = .35;
    arma.position.set(0, .8, .26); add(arma, esf(.175), pe).scale.set(1.05, .95, 1); [-1, 1].forEach(l => { add(arma, cono(.075, .2, 4), os, l * .115, .19, -.03, -.1, .4 * l, -l * .22); add(arma, cono(.042, .12, 4), M(0xd9a090), l * .113, .178, .008, -.05, .4 * l, -l * .22); add(arma, cono(.075, .19, 5), cl, l * .165, -.045, -.01, PI - .1, 0, l * .75).scale.z = .6;
      add(arma, esf(.034), M(0xffc83a, {emissive: 0x8a5200, roughness: .25}), l * .078, .045, .145).scale.z = .6; add(arma, esf(.016), ne, l * .074, .043, .167); add(arma, caja(.1, .026, .03), os, l * .08, .092, .15, 0, 0, l * .42); });
    add(arma, cil(.062, .1, .2), cl, 0, -.03, .2, PI / 2).scale.z = .8; add(arma, esf(.038), ne, 0, .015, .305); const m = g.boca = new T.Group(); arma.add(m); m.position.set(0, -.085, .1); add(m, cil(.045, .075, .17), cl, 0, 0, .09, PI / 2).scale.z = .45; add(m, esf(.04), M(0xd8606a), 0, .028, .12).scale.set(.8, .3, 1.7); [-1, 1].forEach(l => { add(m, cono(.014, .05, 5), M(0xfffaf0), l * .036, .045, .16); add(arma, cono(.015, .055, 5), M(0xfffaf0), l * .042, -.095, .265, PI); }); },
  // Sapo: gordo, con papada, ojazos arriba y una coronita. `arma` es la boca, de donde sale la lengua.
  sapo(k){ const {cu, arma, g} = k, ve = M(0x86a838, {roughness: .55}), os = M(0x55752a, {roughness: .6}), cl = M(0xf0e6ae, {roughness: .6}), ne = M(0x17120f, {roughness: .15}); g.base.scale.set(1, .85, 1); g.aro.position.y = .104;
    add(cu, esf(.32), ve, 0, .4, -.05).scale.set(1.08, .86, 1); add(cu, esf(.265), cl, 0, .33, .1).scale.set(1.05, .85, .85); g.papada = add(cu, esf(.17), cl, 0, .42, .2); g.papada.scale.set(1.3, .75, .8);
    add(cu, esf(.265), ve, 0, .59, .06).scale.set(1.15, .66, 1.02); add(cu, tor(.215, .016), M(0x3e5220), 0, .55, .105, PI / 2).scale.set(1.17, 1, 1); [-1, 1].forEach(l => {
      add(cu, esf(.115), ve, l * .165, .755, .09); add(cu, esf(.092), M(0xfff6d8, {roughness: .2}), l * .178, .775, .13); add(cu, esf(.05), ne, l * .185, .778, .188).scale.set(1.25, .8, .7); add(cu, esf(.014), M(0xffffff), l * .17, .8, .222); add(cu, esf(.113), os, l * .17, .795, .083).scale.set(1.02, .72, .95);
      add(cu, esf(.15), ve, l * .28, .27, -.12).scale.set(.75, .85, 1.35); add(cu, esf(.075), os, l * .33, .155, .06).scale.set(1.1, .42, 1.8); add(cu, cil(.052, .045, .2), ve, l * .23, .25, .2, .2, 0, l * .3); [-1, 0, 1].forEach(d => add(cu, esf(.034), os, l * .26 + d * .05, .15, .3 - Math.abs(d) * .015)); add(cu, esf(.013), ne, l * .04, .635, .318); });
    [[.2, .62, -.17], [-.12, .67, -.17], [.05, .6, -.27], [-.26, .52, -.16], [.27, .47, -.2], [-.12, .5, -.33], [.15, .45, -.35]].forEach(([x, y, z], i) => add(cu, esf(.034 + i % 3 * .01), os, x, y, z));
    add(cu, tor(.285, .042), k.tela, 0, .465, .03, PI / 2 + .16).scale.set(1.04, 1, 1); add(cu, cono(.1, .2, 4), k.tela, .24, .38, .24, PI - .3, .5, .2).scale.z = .35;
    const co = new T.Group(); cu.add(co); co.position.set(0, .8, -.03); co.rotation.set(-.12, 0, .12); add(co, cil(.1, .09, .06), k.oro); [0, 1, 2, 3, 4].forEach(i => { const a = i * 1.2566; add(co, cono(.032, .1, 4), k.oro, Math.sin(a) * .08, .07, Math.cos(a) * .08); }); add(co, esf(.026), M(0xd8323c, {roughness: .2}), 0, .005, .095);
    arma.position.set(0, .54, .3); const b = g.boca = add(arma, esf(.12), M(0x6d1f2c), 0, 0, 0); b.scale.set(1.5, .01, .35); b.visible = false; }
};
// El cetro del Summoner según con qué bicho va (dueño, 2026-12-26), y lo que le da vueltas alrededor de la cabeza (`b`).
const cetro = (g, bi) => { if(!g.cetros) return; bi = bi in g.cetros ? bi : ''; if(g.bi === bi && g.cetroVa) return; g.bi = bi; g.cetroVa = true; Object.keys(g.cetros).forEach(x => g.cetros[x].forEach(o => { o.visible = x === bi; })); };
const CETRO = {
  // Sin bicho: una rama con cuernitos como los suyos, una semilla que brilla y espinas. Da vueltas una hojita.
  ''(k, arma, b, rama, hoja){ const brote = M(0x9be86a, {emissive: 0x4fc020, emissiveIntensity: .9, roughness: .3}), pua = M(0x3f2a18, {roughness: .7}); add(arma, cil(.026, .034, .95, 8), rama, 0, .08, 0);
    [-1, 1].forEach(s => { add(arma, cil(.016, .028, .26, 8), rama, s * .09, .66, 0, 0, 0, -s * .6); add(arma, cil(.011, .018, .2, 8), rama, s * .2, .83, 0, 0, 0, s * .12); add(arma, cil(.009, .016, .15, 8), rama, s * .22, .72, 0, 0, 0, -s * 1.2); add(arma, esf(.04), hoja, s * .29, .75, 0).scale.set(1.3, .5, .8); });
    add(arma, new T.IcosahedronGeometry(.085, 0), brote, 0, .74, 0); [.12, .3, .44].forEach((y, i) => add(arma, cono(.016, .09, 6), pua, (i % 2 ? -1 : 1) * .05, y, 0, 0, 0, (i % 2 ? 1 : -1) * 1.2));
    add(b, esf(.05), brote).scale.set(1.5, .35, .8); add(b, cono(.014, .07, 5), pua, .09, 0, 0, 0, 0, -PI / 2); },
  avispon(k, arma, b, rama){ const miel = M(0xffb020, {emissive: 0xff8a00, emissiveIntensity: .55, roughness: .3}); add(arma, cil(.026, .034, .95, 8), rama, 0, .08, 0); [[0, .72], [.115, .655], [-.115, .655], [0, .59], [.115, .785], [-.115, .785], [0, .85]].forEach(([x, y]) => { add(arma, cil(.068, .068, .1, 6), miel, x, y, 0, PI / 2); add(arma, cil(.04, .04, .104, 6), M(0xc06a08), x, y, 0, PI / 2); });
    add(b, esf(.05), M(0xffc62e)).scale.set(1, .9, 1.35); add(b, cil(.047, .047, .022), M(0x1d130d), 0, 0, 0, PI / 2); [-1, 1].forEach(s => add(b, esf(.04), M(0xffffff, {transparent: true, opacity: .7}), s * .05, .05, 0, 0, 0, s * .5).scale.set(1.2, .2, .7)); },
  // Lobo: vara de hueso, una luna de plata y dos colmillos colgando.
  lobo(k, arma, b){ const hueso = M(0xe9dfc6, {roughness: .6}), plata = M(0xc9d6e6, {metalness: .35, roughness: .25, emissive: 0x6f9fe0, emissiveIntensity: .35}), pelo = M(0x5d6875, {roughness: .9}); add(arma, cil(.026, .034, .95, 8), hueso, 0, .08, 0); [.2, -.12].forEach(y => add(arma, tor(.034, .012), M(0x6b4a2a), 0, y, 0, PI / 2));
    const l = add(arma, new T.TorusGeometry(.17, .05, 10, 30, 4.3), plata, 0, .75, 0, 0, 0, PI / 2 + .99); l.scale.z = .7; [-1, 1].forEach(s => { const a = PI / 2 + s * .99; add(arma, cono(.05, .15, 10), plata, Math.cos(a) * .17 - s * -.03, .75 + Math.sin(a) * .17 + .05, 0, 0, 0, s * .75).scale.z = .7; });
    [-1, 1].forEach(s => { add(arma, cil(.007, .007, .13, 5), M(0x6b4a2a), s * .11, .55, 0); add(arma, cono(.036, .15, 8), M(0xfffaf0, {roughness: .3}), s * .11, .43, 0, PI); }); for(let i = 0; i < 6; i++){ const a = i * 1.05; add(arma, cono(.04, .15, 5), pelo, Math.cos(a) * .045, .49, Math.sin(a) * .045, PI - .3 * Math.sin(a), 0, .3 * Math.cos(a)); }
    add(b, cono(.045, .17, 8), M(0xfffaf0, {roughness: .3, emissive: 0x6f9fe0, emissiveIntensity: .3}), 0, 0, 0, PI, 0, .3); },
  // Sapo: un junco con una hoja de irupé, el sapito sentado arriba y una burbuja en la boca.
  sapo(k, arma, b){ const ju = M(0x4f7a34), ve = M(0x86c23a, {roughness: .4}), pomp = () => M(0xa8e6ff, {transparent: true, opacity: .5, roughness: .05, metalness: .1, emissive: 0x4fb8e0, emissiveIntensity: .35, depthWrite: false}); add(arma, cil(.026, .034, .95, 8), ju, 0, .08, 0); [0, 2.6].forEach((a, i) => add(arma, esf(.07), M(0x6f9a3c), Math.cos(a) * .07, .15 + i * .2, 0, 0, 0, .6 - i * 1.2).scale.set(1.5, .22, .7));
    add(arma, cil(.2, .15, .035, 18), M(0x3f8a3a), 0, .565, 0); add(arma, cil(.12, .1, .037, 14), M(0x66ad4a), 0, .568, 0); add(arma, esf(.15), ve, 0, .69, 0).scale.set(1.1, .85, 1); add(arma, esf(.12), M(0xf0e6ae), 0, .655, .055).scale.set(1.05, .65, 1); [-1, 1].forEach(s => { add(arma, esf(.058), ve, s * .085, .81, .035); add(arma, esf(.036), M(0xffd84a, {roughness: .15}), s * .09, .82, .072); add(arma, esf(.018), M(0x17120f), s * .092, .822, .103); add(arma, esf(.05), ve, s * .13, .6, .08).scale.set(1, .6, 1.3); });
    add(arma, esf(.085), pomp(), 0, .72, .2).castShadow = false; [[0, 0, .075], [.09, .07, .04], [-.06, .09, .028]].forEach(([x, y, r]) => { add(b, esf(r), pomp(), x, y, 0).castShadow = false; add(b, esf(r * .2), new T.MeshBasicMaterial({color: 0xffffff}), x + r * .4, y + r * .5, r * .6); }); }
};
const amuleto = () => { const o = new T.Group(); [[.2, 0x1746b8], [.14, 0xf4f8ff], [.095, 0x49b4ee], [.05, 0x0c1330]].forEach(([r, c], i) => { [-1, 1].forEach(s => add(o, cil(r, r, .02, 24), new T.MeshBasicMaterial({color: c}), 0, 0, s * (.02 + i * .012), PI / 2)); }); return o; };
function figura(rol, e, bi){
  const g = new T.Group(), q = EQ[e], cu = new T.Group(), arma = new T.Group(); g.add(cu); cu.add(arma);
  const k = {g, cu, arma, bi, tela: M(q.t), osc: M(q.o), oro: M(0xe0a93f, {metalness: .35, roughness: .35}), acero: M(0xb9c4cf, {metalness: .25, roughness: .38}), piel: M(0xe9b48a), mad: M(0x7a4a22), cuero: M(0x5b3a22)};
  k.ojos = (y, z) => [-.07, .07].forEach(x => add(cu, esf(.026), M(0x1d130d), x, y, z));
  k.pies = () => [-.1, .1].forEach(x => add(cu, esf(.09), k.cuero, x, .18, .05).scale.set(1, .8, 1.3));
  k.mano = (x, y, z) => add(cu, esf(.075), k.piel, x, y, z);
  g.base = add(g, cil(.38, .42, .12, 32), M(q.b, {roughness: .35, metalness: .3}), 0, .06, 0); g.aro = add(g, tor(.385, .022), M(0xe0a93f, {metalness: .35, roughness: .35}), 0, .12, 0, PI / 2);
  (FIG[rol] || FIG.warrior)(k);
  g.cu = cu; g.arma = arma; arma.p0 = arma.position.clone(); g.fase = Math.random() * 6; g.gira = e ? 0 : PI; g.rotation.y = g.gira;
  g.mats = []; g.traverse(o => { if(o.material && !g.mats.includes(o.material)) g.mats.push(o.material); }); g.mats.forEach(m => { m.userData.op = m.opacity; });   // (las alas del avispón ya son medio transparentes)
  g.burbuja = add(g, esf(.62), burbujaM(), 0, .6, 0); g.burbuja.onBeforeRender = (_, __, ___, ____, m) => { m.uniforms.op.value = m.opacity * (.86 + .14 * Math.sin(performance.now() / 420)); m.uniforms.br.value = (performance.now() / 1000 + g.fase) % 3.4 * 3 - 1.3; }; g.burbuja.castShadow = g.burbuja.receiveShadow = false; g.burbuja.visible = false;
  // 🐈‍⬛ La Maldición: una calaverita violeta que le da vueltas mientras dura.
  g.mal = new T.Group(); g.add(g.mal); g.mal.position.y = .95; { const c = calavera(g.mal, M(0xb58aff, {emissive: 0x6a35c8, emissiveIntensity: .75}), 1.35); c.position.z = .52; c.children[0].onBeforeRender = () => { const s = performance.now() / 1000 + g.fase; g.mal.rotation.y = s * 1.9; c.position.y = .07 * Math.sin(s * 3); }; g.mal.traverse(o => { o.castShadow = o.receiveShadow = false; }); } g.mal.visible = false;
  // 🐍 El veneno: una viborita verde que le da vueltas ondulando mientras dura (dueño, 2026-12-29). Más abajo que la calavera y para el otro lado: con las dos, se ven las dos.
  g.ven = viborita(g); g.ven.visible = false;
  g.avi = avispita(g); g.avi.visible = false;   // (el veneno del aguijón del avispón: una avispita; dueño, 2027-01-02)
  // 🧿 El Amuleto que tiene puesto le da vueltas, del lado opuesto a la calavera (dueño, 2026-12-30).
  g.amu = new T.Group(); g.add(g.amu); g.amu.position.y = .95; { const o = amuleto(); g.amu.add(o); o.position.z = .54; o.scale.setScalar(.85); o.children[0].onBeforeRender = () => { const s = performance.now() / 1000 + g.fase; g.amu.rotation.y = s * 1.9 + PI; o.position.y = .07 * Math.sin(s * 3 + 1); o.rotation.y = .5 * Math.sin(s * 2.3); }; } g.amu.visible = false;
  g.raices = new T.Group(); for(let i = 0; i < 7; i++){ const a = i * .9; add(g.raices, cono(.045, .42), M(0x4f8f35), Math.cos(a) * .4, .2, Math.sin(a) * .4, Math.sin(a) * -.5, 0, Math.cos(a) * .5); } g.add(g.raices); g.raices.visible = false;
  return g;
}

// ---------- Los escenarios ----------
const PISO = {taberna: [0x3a2416, 0x6b4225, [.36, .225, .12]], bosque: [0x18220f, 0x4a5a2a, [.2, .3, .11]], templo: [0x1c1f26, 0x5a5f69, [.33, .33, .32]]};
// Los obstáculos (dueño, 2026-12-26: «todas las mesas iguales, todos los árboles iguales… un poquito más variado»). `alto` tapa el paso y el tiro: siempre
// más alto que una ficha; `bajo` tapa solo el paso: siempre a la rodilla. Cada función dibuja una variante en `g`; `z(a, b)` es un número al azar entre a y b,
// el mismo en todas las pantallas (sale de la partida y de la casilla). El giro lo pone `mapa`.
const VARO = {flatShading: true}, uno = (l, z) => l[Math.floor(z(0, l.length - .001))];
const barril = (g, z, y = 0, e = 1) => { const b = new T.Group(); g.add(b); b.position.y = y; b.scale.setScalar(e); const pts = [[.29, 0], [.37, .2], [.39, .37], [.37, .54], [.29, .74]].map(a => new T.Vector2(...a)); add(b, new T.LatheGeometry(pts, 20), M(uno([0x8a5428, 0x74431f, 0x9a6636], z))); add(b, cil(.29, .29, .03), M(0xa36a38), 0, .73, 0); add(b, cil(.29, .29, .03), M(0xa36a38), 0, .01, 0); [.15, .58].forEach(y => add(b, tor(.365, .024), M(0x444444, {metalness: .6, roughness: .4}), 0, y, 0, PI / 2)); return b; };
const vela = (g, x, y, z) => { add(g, cil(.035, .04, .14), M(0xf4ead0), x, y + .07, z); const l = add(g, esf(.042), new T.MeshBasicMaterial({color: 0xffc24a}), x, y + .18, z); l.scale.y = 1.8; l.castShadow = false; };
const jarra = (g, x, y, z) => { add(g, cil(.08, .07, .15), M(0xb9b4a8), x, y + .075, z); add(g, esf(.08), M(0xfff3d6), x, y + .15, z).scale.y = .5; };
const botella = (g, x, y, z, c) => { add(g, cil(.045, .045, .15, 10), M(c, {roughness: .25}), x, y + .075, z); add(g, cil(.016, .03, .08, 8), M(c, {roughness: .25}), x, y + .185, z); };
const plato = (g, x, y, z) => { add(g, cil(.12, .09, .025), M(0xd9d0bd), x, y + .012, z); add(g, esf(.07), M(0xb5652a), x, y + .045, z).scale.y = .6; };
const cajon = (g, l, x, y, z, ry, c) => { const o = new T.Group(); g.add(o); o.position.set(x, y + l / 2, z); o.rotation.y = ry; add(o, caja(l, l, l), M(c)); const m = M(0x5c3719); [-1, 1].forEach(a => { [-1, 1].forEach(b => { add(o, caja(.05, l + .02, .05), m, a * l / 2, 0, b * l / 2); add(o, caja(l + .02, .05, .05), m, 0, a * l / 2, b * l / 2); add(o, caja(.05, .05, l + .02), m, a * l / 2, b * l / 2, 0); }); }); };
const banquito = (g, x, z, y = 0, acostado) => { const o = new T.Group(); g.add(o); o.position.set(x, y + (acostado ? .14 : 0), z); if(acostado) o.rotation.z = 1.7; add(o, cil(.14, .14, .04, 14), M(0x9a6232), 0, .26, 0); [0, 2.1, 4.2].forEach(a => add(o, cil(.018, .024, .26, 8), M(0x5c3719), Math.cos(a) * .09, .13, Math.sin(a) * .09)); };
const piedra = (g, r, x, y, z, c, az) => { const o = add(g, new T.DodecahedronGeometry(r, 0), M(c, VARO), x, y, z, az(0, 3), az(0, 3), az(0, 3)); o.scale.set(az(.9, 1.2), az(.75, 1), az(.9, 1.2)); return o; };
const hongo = (g, x, y, z, e, c) => { add(g, cil(.022 * e, .03 * e, .1 * e), M(0xf0e6d0), x, y + .05 * e, z); add(g, new T.SphereGeometry(.07 * e, 14, 8, 0, 6.3, 0, 1.6), M(c), x, y + .09 * e, z); };
const tronco = (g, x, y, z, largo, r) => { const o = new T.Group(); g.add(o); o.position.set(x, y, z); add(o, cil(r, r * 1.12, largo, 12), M(0x74502e), 0, 0, 0, 0, 0, PI / 2); add(o, cil(r * .84, r * .9, largo + .012, 12), M(0xd0a870), 0, 0, 0, 0, 0, PI / 2); return o; };
const copa = (g, r, x, y, z, c, az) => { const o = add(g, new T.IcosahedronGeometry(r, 1), M(c, VARO), x, y, z, az(0, 3), az(0, 3)); o.scale.y = az(.8, .95); };
const columna = (g, h, p, az, y = .12) => { add(g, caja(.72, .12, .72), p, 0, .06, 0); add(g, cil(.24, .27, h, 10), p, 0, y + h / 2, 0); };
const musgo = (g, az, y = .13, r = .28) => { const a = az(0, 6.3); add(g, esf(az(.09, .14)), M(uno([0x5d8a3e, 0x6f9a48], az)), Math.cos(a) * r, y, Math.sin(a) * r).scale.y = .5; };
const HUESO = 0xe6dcc0;
// 🐝 El veneno del avispón: una avispita que le vuela alrededor, subiendo y bajando, mientras dura (dueño, 2027-01-02: «con su propia animación, una avispita volando alrededor»).
const avispita = g => {
  const o = new T.Group(), b = new T.Group(), am = M(0xffc928, {emissive: 0xb07800, emissiveIntensity: .7}), ne = M(0x1c1408), al = new T.MeshBasicMaterial({color: 0xdff4ff, transparent: true, opacity: .6, depthWrite: false}); g.add(o); o.add(b); o.position.y = .62; b.scale.setScalar(.42);   // (chiquita, como la abejita del cetro: dueño, 2027-01-02)
  [[0, .062, am], [-.07, .07, ne], [-.135, .066, am], [-.195, .052, ne]].forEach(([z, r, m]) => add(b, esf(r), m, 0, 0, z).scale.set(1, .95, 1.1)); add(b, cono(.02, .09, 6), ne, 0, 0, -.27, -PI / 2);
  add(b, esf(.058), ne, 0, .01, .08); [-.03, .03].forEach(x => add(b, esf(.02), M(0xffffff, {emissive: 0xffffff, emissiveIntensity: .5}), x, .03, .12));
  const alas = [-1, 1].map(s => { const a = add(b, esf(.09), al, s * .09, .07, -.06); a.scale.set(1, .08, .55); return a; });
  b.children[0].onBeforeRender = () => { const s = performance.now() / 1000 + (g.fase || 0), a = s * 2.6, r = .56 + .05 * Math.sin(s * 3.1); b.position.set(Math.sin(a) * r, .11 * Math.sin(s * 4.3), Math.cos(a) * r); b.rotation.set(.12 * Math.sin(s * 4.3), a + PI / 2, .25); alas.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (.25 + .5 * Math.sin(s * 70)); }); };
  o.traverse(x => { x.castShadow = x.receiveShadow = x.frustumCulled = false; }); return o;
};
const viborita = g => {
  const o = new T.Group(), N = 22, m = [M(0x8dff20, {emissive: 0x3f9a08, emissiveIntensity: .75}), M(0x2f8f1c, {emissive: 0x145a08, emissiveIntensity: .7})], l = []; g.add(o); o.position.y = .5;
  const cab = new T.Group(); o.add(cab); add(cab, esf(.075), m[0]).scale.set(.95, .72, 1.25); [-.045, .045].forEach(x => { add(cab, esf(.022), M(0xfff27a, {emissive: 0xffc800, emissiveIntensity: .8}), x, .04, .045); add(cab, esf(.011), M(0x101010), x * 1.1, .046, .062); });
  const len = new T.Group(); cab.add(len); len.position.z = .09; add(len, cil(.007, .007, .07, 5), new T.MeshBasicMaterial({color: 0xff3048}), 0, 0, .03, PI / 2); [-1, 1].forEach(s => add(len, cil(.006, .006, .04, 5), new T.MeshBasicMaterial({color: 0xff3048}), s * .012, 0, .078, PI / 2, 0, -s * .5));
  for(let i = 0; i < N; i++) l.push(add(o, esf(.062 * (i < 3 ? .85 + i * .06 : 1 - Math.pow(i / N, 2.2) * .85)), m[i % 4 < 2 ? 0 : 1]));
  const en = (a, s, v) => { const r = .53 + .045 * Math.sin(a * 5 + s * 5); return v.set(Math.sin(a) * r, .085 * Math.sin(a * 3 + s * 4.2), Math.cos(a) * r); }, p = new T.Vector3(), q = new T.Vector3();
  cab.children[0].onBeforeRender = () => { const s = performance.now() / 1000 + (g.fase || 0), a = -s * 1.7; l.forEach((b, i) => en(a + .13 + i * .115, s, b.position)); en(a, s, cab.position); en(a - .12, s, p); cab.rotation.set(0, Math.atan2(p.x - cab.position.x, p.z - cab.position.z), 0); cab.rotation.x = -Math.atan2(p.y - cab.position.y, .065) * .7; cab.rotation.order = 'YXZ'; len.visible = s % 1.3 < .35; };
  o.traverse(x => { x.castShadow = x.receiveShadow = x.frustumCulled = false; }); return o;
};
const calavera = (g, m, e = 1) => { const o = new T.Group(); g.add(o); o.scale.setScalar(e); add(o, esf(.11), m, 0, .03, 0).scale.set(1, .95, 1.08); add(o, caja(.1, .07, .07), m, 0, -.06, .06); [-.042, .042].forEach(x => add(o, esf(.032), M(0x201812), x, .025, .095)); add(o, cono(.014, .03, 4), M(0x201812), 0, -.02, .115); return o; };
// (El orden importa: `ARDE`, en comun/ajedrez.js, dice cuáles se queman.)
const OBS = {
  taberna: {
    alto: [
      (g, z) => barril(g, z, 0, z(1.02, 1.12)),
      (g, z) => { cajon(g, .62, 0, 0, 0, 0, 0xa87444); cajon(g, .4, z(-.08, .08), .62, z(-.06, .06), z(.3, 1.2), 0x96622f); },
      (g, z) => { // el estante de las botellas
        const m = M(0x6e421f); [-.36, .36].forEach(x => add(g, caja(.05, 1.05, .28), m, x, .52, 0)); [.06, .38, .7, 1.03].forEach(y => add(g, caja(.76, .045, .28), m, 0, y, 0)); 
        [.08, .4, .72].forEach(y => [-.24, -.08, .08, .24].forEach(x => { if(z(0, 1) < .8) botella(g, x + z(-.02, .02), y, z(-.06, .06), uno([0x3f7a46, 0x8a2f2f, 0xc98a2a, 0x35607a, 0x6a3a72], z)); })); },
      (g, z) => { // barriles acostados, en pila
        [[-.2, .2], [.2, .2], [0, .54]].forEach(([x, y]) => { const b = barril(g, z, y, .54); b.rotation.x = PI / 2; b.position.set(x, y, -.2); }); add(g, cil(.02, .02, .1), M(0xe0a93f), 0, .5, .26, PI / 2); },
      (g, z) => { // un poste con su farol
        const m = M(0x5c3719); add(g, caja(.5, .1, .5), m, 0, .05, 0); add(g, caja(.2, 1.35, .2), M(0x7a4a22), 0, .72, 0); add(g, caja(.5, .08, .08), m, .18, 1.28, 0); add(g, caja(.15, .2, .15), new T.MeshBasicMaterial({color: 0xffb84a}), .38, 1.08, 0).castShadow = false; [.97, 1.19].forEach(y => add(g, caja(.19, .03, .19), M(0x33302e), .38, y, 0)); add(g, tor(.13, .02), M(0xb9935a), 0, .75, .12); }
    ],
    bajo: [
      (g, z) => { add(g, cil(.47, .47, .06), M(0x9a6232), 0, .36, 0); add(g, cil(.09, .14, .36), M(0x5c3719), 0, .18, 0); jarra(g, .17, .39, .05); vela(g, -.16, .39, -.08); if(z(0, 1) < .6) jarra(g, -.05, .39, .24); },
      (g, z) => { // mesa cuadrada, con la comida
        add(g, caja(.78, .06, .62), M(0x85532a), 0, .36, 0); [-.32, .32].forEach(x => [-.24, .24].forEach(y => add(g, caja(.07, .34, .07), M(0x5c3719), x, .17, y))); plato(g, -.18, .39, .08); botella(g, .08, .39, -.14, uno([0x3f7a46, 0x8a2f2f, 0x35607a], z)); jarra(g, .24, .39, .1); },
      (g, z) => { // mesa de cartas, con su paño
        add(g, cil(.46, .46, .06, 8), M(0x7a4822), 0, .34, 0); add(g, cil(.4, .4, .07, 8), M(uno([0x2f6b4a, 0x7a2a34, 0x2f4f7a], z)), 0, .345, 0); add(g, cil(.16, .24, .32), M(0x5c3719), 0, .16, 0); for(let i = 0; i < 6; i++) add(g, caja(.09, .008, .13), M(0xf6efdc), z(-.26, .26), .385 + i * .003, z(-.26, .26), 0, z(0, 3)); [0, 1, 2].forEach(i => add(g, cil(.04, .04, .018), M(0xe0a93f, {metalness: .4, roughness: .3}), .06, .39 + i * .019, .03)); },
      (g, z) => { // bolsas de harina
        [[-.2, .02, .24], [.2, .06, .23], [0, -.2, .2]].forEach(([x, y, r]) => { add(g, esf(r), M(uno([0xc9ad7c, 0xb89a68, 0xd6bd90], z)), x, r * .78, y).scale.y = .85; add(g, cil(.035, .07, .09), M(0xc9ad7c), x, r * 1.62, y); add(g, tor(.045, .014), M(0x7a4a22), x, r * 1.56, y, PI / 2); }); },
      (g, z) => { // un banco largo y un banquito caído
        add(g, caja(.86, .06, .24), M(0x8a5a2e), 0, .27, -.12); [-.32, .32].forEach(x => add(g, caja(.06, .25, .2), M(0x5c3719), x, .13, -.12)); banquito(g, .1, .26, 0, true); jarra(g, z(-.3, .2), .3, -.12); },
      (g, z) => { const b = barril(g, z, .27, .72); b.rotation.x = PI / 2; b.position.z = -.27; add(g, caja(.1, .09, .5), M(0x5c3719), -.27, .045, 0); add(g, caja(.1, .09, .5), M(0x5c3719), .27, .045, 0); }
    ]
  },
  bosque: {
    alto: [
      (g, z) => { add(g, cil(.09, .14, .5), M(0x6a4526), 0, .25, 0); const v = uno([0x3f7a36, 0x4c8a3c, 0x2f6a33, 0x2d6b48], z), e = z(.92, 1.08); [[.5, .62, .6], [.4, .55, .95], [.27, .45, 1.27]].forEach(([r, h, y]) => add(g, cono(r * e, h, 9), M(v, VARO), 0, y, 0, 0, z(0, 3))); },
      (g, z) => { // pino flaco y alto
        const v = uno([0x2f6a33, 0x2d6b48, 0x3a7440], z); add(g, cil(.06, .1, .4), M(0x5e3d20), 0, .2, 0); [[.36, .5, .5], [.32, .46, .8], [.26, .42, 1.08], [.19, .38, 1.34], [.1, .3, 1.58]].forEach(([r, h, y]) => add(g, cono(r, h, 8), M(v, VARO), 0, y, 0, 0, z(0, 3))); },
      (g, z) => { // de copa redonda; a veces, con manzanas
        const c = uno([0x5f9a3a, 0x4f8f35, 0x79a63c], z); add(g, cil(.08, .15, .7), M(0x6a4526), 0, .35, 0); copa(g, .42, 0, .98, 0, c, z); copa(g, .28, .25, .8, .1, c, z); copa(g, .26, -.24, .86, -.08, c, z); if(z(0, 1) < .5) for(let i = 0; i < 6; i++){ const a = i * 1.05, q = z(.75, 1.1); add(g, esf(.045), M(0xc8402f), Math.cos(a) * .4, q, Math.sin(a) * .4); } },
      (g, z) => { // otoñal
        const c = uno([0xc8742a, 0xb8502a, 0xd09a30], z); add(g, cil(.07, .13, .75), M(0x5a4030), 0, .37, 0); copa(g, .38, .04, 1.02, 0, c, z); copa(g, .27, -.2, .82, .14, c, z); copa(g, .22, .24, .78, -.1, c, z); [0, 1, 2, 3].forEach(() => add(g, caja(.07, .01, .05), M(c), z(-.4, .4), .015, z(-.4, .4), 0, z(0, 3))); },
      (g, z) => { // seco
        const m = M(0x7d6a58, VARO); add(g, cil(.07, .17, .95, 7), m, 0, .47, 0); [[.7, .5, .55, 0], [.55, -.7, .5, 2.2], [.85, .45, .42, 4], [.95, -.2, .4, 5.3]].forEach(([y, i, l, a]) => { const o = new T.Group(); o.position.y = y; o.rotation.y = a; g.add(o); add(o, cil(.02, .05, l, 6), m, Math.sin(Math.abs(i) + .3) * l / 2, Math.cos(Math.abs(i) + .3) * l / 2, 0, 0, 0, -Math.abs(i) - .3); }); hongo(g, .2, 0, .16, .9, 0xc8402f); },
      (g, z) => { // peñasco
        const c = uno([0x8a8d86, 0x7d8079, 0x969183], z); piedra(g, .44, 0, .36, 0, c, z); piedra(g, .34, .1, .82, -.04, c, z); piedra(g, .2, -.3, .15, .24, c, z); musgo(g, z, .72, .26); musgo(g, z, 1.08, .06); }
    ],
    bajo: [
      (g, z) => { const o = tronco(g, 0, .18, 0, z(.75, .92), .17); hongo(o, .2, .14, .03, .9, 0xc8402f); hongo(o, -.16, .14, -.02, .8, 0xc8402f); musgo(g, z, .3, .1); },
      (g, z) => { // leña apilada
        [[0, .1, -.13], [0, .1, .13], [0, .29, 0]].forEach(([x, y, q]) => { tronco(g, z(-.04, .04), y, q, z(.62, .78), .115); }); },
      (g, z) => { // tocón, con el hacha o con hongos
        add(g, cil(.26, .33, .3, 12), M(0x74502e), 0, .15, 0); add(g, cil(.23, .23, .01, 12), M(0xd0a870), 0, .305, 0); add(g, tor(.13, .008), M(0xa87c48), 0, .312, 0, PI / 2); [0, 2.2, 4.1].forEach(a => add(g, cono(.09, .3, 6), M(0x74502e), Math.cos(a) * .32, .06, Math.sin(a) * .32, Math.sin(a) * 1.3, 0, -Math.cos(a) * 1.3));
        if(z(0, 1) < .5){ add(g, cil(.02, .024, .42), M(0x9a6a3a), .12, .46, 0, 0, 0, -.75); add(g, caja(.04, .16, .16), M(0xb9c4cf, {metalness: .3, roughness: .4}), -.02, .36, 0, 0, 0, -.75); } else { hongo(g, .3, 0, .22, 1.2, 0xd8a24a); hongo(g, .38, 0, .08, .8, 0xd8a24a); hongo(g, -.08, .3, .04, .8, 0xd8a24a); } },
      (g, z) => { // arbusto con frutitas o flores
        const c = uno([0x4f8f35, 0x3f7a36, 0x6c9a3a], z), f = uno([0xc8402f, 0x6a4aa8, 0xf2d6e4, 0xf0c84a], z); [[0, 0, .3], [.24, .08, .22], [-.22, .1, .23], [.03, -.24, .2]].forEach(([x, q, r]) => copa(g, r, x, r * .7, q, c, z)); for(let i = 0; i < 9; i++){ const a = i * .7; add(g, esf(.035), M(f), Math.cos(a) * z(.2, .36), z(.26, .4), Math.sin(a) * z(.2, .34)); } },
      (g, z) => { const c = uno([0x8a8d86, 0x7d8079, 0x969183], z); piedra(g, .27, -.12, .18, 0, c, z); piedra(g, .2, .23, .13, .1, c, z); piedra(g, .13, .06, .08, .3, c, z); musgo(g, z, .32, .12); },
      (g, z) => { // ronda de hongos
        const c = uno([0xc8402f, 0xd8a24a, 0x8a5aa8], z); hongo(g, 0, 0, 0, 3.6, c); [[0, .055], [1.3, .1], [2.7, .1], [4, .09], [5.2, .1]].slice(1).forEach(([a]) => add(g, esf(.03), M(0xf6efdc), Math.cos(a) * .15, .5, Math.sin(a) * .15)); [[.3, .16, 2], [-.28, .2, 1.6], [.08, -.32, 1.8]].forEach(([x, q, e]) => hongo(g, x, 0, q, e, c)); },
      (g, z) => { g.mira = true;   // cabeza de vaca muerta (dueño, 2026-12-26), con unas costillas
        const m = M(HUESO, VARO), n = M(0x2a211a), o = new T.Group(); g.add(o); o.position.set(-.02, .27, .02); o.rotation.set(.62, 0, z(-.15, .15));
        add(o, esf(.17), m, 0, .06, -.06).scale.set(1.15, .85, .95); add(o, cil(.085, .15, .36, 8), m, 0, -.02, .19, PI / 2).scale.set(1, 1, .8); add(o, caja(.17, .09, .1), m, 0, -.02, .38); [-1, 1].forEach(s => {
          add(o, esf(.05), n, s * .125, .08, .06); add(o, esf(.022), n, s * .045, .01, .43); add(o, cil(.032, .05, .2, 7), M(0xcbb48c), s * .24, .12, -.09, 0, 0, s * -1.35); add(o, cono(.034, .26, 7), M(0x8a7350), s * .37, .24, -.09, 0, 0, s * -.35); });
        [0, 1, 2].forEach(i => { const c = add(g, new T.TorusGeometry(.17 - i * .025, .02, 6, 12, 2.6), m, -.3 + i * .02, .02, -.18 - i * .1, 0, .3, .25); c.scale.y = 1.2; }); add(g, cil(.022, .022, .3, 6), m, .3, .03, -.2, PI / 2, 0, .7); [0, 1, 2].forEach(() => add(g, cono(.016, .15, 4), M(0x5f9a3a), z(-.35, .35), .06, z(.2, .38), z(-.3, .3))); }
    ]
  },
  templo: {
    alto: [
      (g, z) => { const p = M(uno([0xb8b3a4, 0xaaa89c], z), VARO), h = z(1.05, 1.3); columna(g, h, p, z); add(g, caja(.6, .12, .6), p, 0, .18 + h, 0); musgo(g, z); },
      (g, z) => { const p = M(0xb8b3a4, VARO), h = z(.75, .95); columna(g, h, p, z); add(g, cono(.22, .18, 6), p, .04, .19 + h, 0, .3); piedra(g, .12, .36, .1, .24, 0xb8b3a4, z); musgo(g, z); },
      (g, z) => { g.mira = true;   // estatua de guardia
        const p = M(0x9fa39c, VARO); add(g, caja(.62, .2, .62), M(0x8d8a7e, VARO), 0, .1, 0); add(g, cil(.17, .24, .56, 8), p, 0, .48, 0); add(g, esf(.23), p, 0, .76, 0).scale.set(1.05, .6, .75); add(g, esf(.13), p, 0, 1, .02); add(g, cono(.12, .15, 8), p, 0, 1.13, 0); add(g, cil(.02, .02, 1.05), p, .28, .72, .1); if(z(0, 1) < .6) add(g, cono(.05, .16, 6), p, .28, 1.32, .1); add(g, cil(.17, .17, .04, 16), p, -.24, .55, .14, PI / 2, 0, .3); musgo(g, z, .22, .22); },
      (g, z) => { // obelisco con runas
        const p = M(0x7f848c, VARO), l = uno([0x62d8e8, 0xb08cf0, 0x8be08a], z); add(g, caja(.6, .14, .6), p, 0, .07, 0); add(g, cil(.15, .25, 1.1, 4), p, 0, .69, 0, 0, PI / 4); add(g, cono(.15, .2, 4), p, 0, 1.34, 0, 0, PI / 4); [0, PI / 2, PI, -PI / 2].forEach(a => [.5, .74, .96].forEach((y, i) => { const d = .177 - (y - .14) * .064, o = add(g, caja([.09, .05, .07][i], .035, .012), M(l, {emissive: l, emissiveIntensity: .9}), Math.sin(a) * d, y, Math.cos(a) * d, 0, a); o.castShadow = false; })); },
      (g, z) => { // un pedazo de pared
        [0, 1, 2, 3].forEach(y => [-.27, 0, .27].forEach((x, i) => { if(y > 1 && i === 2 && z(0, 1) < .8 || y > 2 && i === 0) return; add(g, caja(.265, .27, .3), M(uno([0xa39e90, 0xb3ae9f, 0x969184], z), VARO), x + (y % 2 ? .04 : -.04), .14 + y * .28, z(-.02, .02), 0, z(-.04, .04)); })); musgo(g, z, .06, .3); musgo(g, z, 1.13, .02); }
    ],
    bajo: [
      (g, z) => { const p = M(0xa39e90, VARO); [[0, .13, 0, .3], [.24, .09, .16, .19], [-.22, .1, .14, .21], [.02, .08, -.26, .17]].forEach(([x, y, q, s], j) => add(g, caja(s, s * .8, s), p, x, y, q, z(0, 1), z(0, 3), z(0, 1))); musgo(g, z, .06, .3); },
      (g, z) => { // columna caída
        const p = M(0xb8b3a4, VARO); add(g, cil(.19, .19, .52, 10), p, -.14, .19, 0, 0, 0, PI / 2); add(g, cil(.19, .19, .22, 10), p, .32, .18, .08, 0, .5, PI / 2); musgo(g, z, .36, .1); },
      (g, z) => { // vasijas
        const v = (x, q, e, rota) => { const o = new T.Group(); g.add(o); o.position.set(x, rota ? .15 * e : 0, q); o.scale.setScalar(e); if(rota) o.rotation.z = 1.4; const pts = [[.09, 0], [.19, .14], [.2, .24], [.1, .38], [.13, .44]].map(a => new T.Vector2(...a)); add(o, new T.LatheGeometry(pts, 16), M(uno([0xb0653a, 0xc08050, 0x7d8a92], z), {side: T.DoubleSide})); add(o, tor(.2, .012), M(0xe8d8b0), 0, .22, 0, PI / 2); }; v(-.18, 0, 1, false); v(.2, .14, .8, false); v(.14, -.22, .75, true); },
      (g, z) => { g.mira = true;   // la cabeza de una estatua
        const p = M(0x9fa39c, VARO), o = new T.Group(); g.add(o); o.position.y = .22; o.rotation.set(-.25, 0, z(.2, .5)); add(o, esf(.25), p).scale.set(.9, 1.05, 1); add(o, caja(.07, .13, .09), p, 0, 0, .25); [-.09, .09].forEach(x => add(o, esf(.035), M(0x5a5f59), x, .06, .215)); add(o, caja(.13, .025, .03), M(0x5a5f59), 0, -.11, .225); add(o, tor(.24, .035), p, 0, .13, 0, PI / 2); piedra(g, .1, .32, .07, .1, 0x9fa39c, z); },
      (g, z) => { const p = M(0xa8a496, VARO); add(g, caja(.86, .1, .34), p, 0, .32, 0); [-.28, .28].forEach(x => add(g, caja(.16, .28, .28), p, x, .14, 0)); musgo(g, z, .38, .2); if(z(0, 1) < .6) vela(g, z(-.25, .25), .37, 0); },
      (g, z) => { g.mira = true;   // un esqueleto sentado contra una piedra (dueño, 2026-12-26), con su espada
        const h = M(HUESO); add(g, caja(.62, .42, .2), M(0xa39e90, VARO), 0, .21, -.27, -.08, z(-.1, .1)); musgo(g, z, .42, .26);
        const o = new T.Group(); g.add(o); o.position.set(0, .04, -.08); o.rotation.x = -.22; add(o, cil(.022, .022, .4, 6), h, 0, .24, 0); add(o, esf(.085), h, 0, .06, .02).scale.set(1.2, .55, .8); [.2, .27, .34].forEach((y, i) => add(o, tor(.115 - i * .008, .015), h, 0, y, .035, PI / 2 + .15).scale.set(1, .75, 1)); add(o, cil(.016, .016, .3, 6), h, 0, .41, .02, 0, 0, PI / 2);
        const c = new T.Group(); o.add(c); c.position.set(0, .53, .05); c.rotation.set(.3, z(-.5, .5), z(-.3, .3)); calavera(c, h, 1.15);
        [-1, 1].forEach(s => { add(o, cil(.015, .018, .24, 6), h, s * .17, .3, .03, .1, 0, s * .22); add(o, cil(.013, .016, .24, 6), h, s * .2, .12, .13, 1.1); add(g, cil(.02, .024, .26, 6), h, s * .11, .14, .1, 1.05, 0, s * -.2); add(g, cil(.017, .02, .26, 6), h, s * .15, .13, .31, -1, 0, 0); add(g, caja(.05, .06, .1), h, s * .15, .03, .43); });
        add(g, caja(.045, .012, .5), M(0x8f8a80, {metalness: .4, roughness: .5}), .34, .02, .12, 0, .35); add(g, caja(.16, .025, .03), M(0x7a5a2a), .26, .025, -.1, 0, .35); },
      (g, z) => { g.mira = true;   // un sarcófago con la tapa corrida, y alguien adentro
        const p = M(0x9c9789, VARO); add(g, caja(.86, .06, .46), p, 0, .03, 0); [-.2, .2].forEach(y => add(g, caja(.86, .3, .06), p, 0, .19, y)); [-.4, .4].forEach(x => add(g, caja(.06, .3, .4), p, x, .19, 0)); add(g, caja(.72, .02, .34), M(0x2c2a28), 0, .2, 0); add(g, caja(.5, .07, .5), M(0xb0ab9c, VARO), .24, .37, .05, 0, .16, .02);
        const c = new T.Group(); g.add(c); c.position.set(-.26, .27, 0); c.rotation.set(-1.1, 0, 0); c.rotation.order = 'YXZ'; c.rotation.y = -PI / 2; calavera(c, M(HUESO), 1.05); musgo(g, z, .05, .38); }
    ],
    altar(g){ const p = M(0xa39e90, VARO); add(g, caja(.8, .3, .56), p, 0, .15, 0); add(g, caja(.9, .08, .66), p, 0, .34, 0); const o = add(g, new T.OctahedronGeometry(.13), M(0x62d8e8, {emissive: 0x2ab0d0, emissiveIntensity: 1.3}), 0, .58, 0); g.flota = o; }
  }
};
// Detalles chiquitos del piso, contra el borde de la casilla: no estorban nada (las fichas pasan por arriba).
const DETALLE = {
  taberna: [(g, z) => [0, 1, 2, 3].forEach(() => add(g, caja(.16, .008, .014), M(0xd9b860), z(-.09, .09), .006, z(-.09, .09), 0, z(0, 3))), (g, z) => add(g, caja(.09, .006, .13), M(0xf6efdc), 0, .005, 0, 0, z(0, 3)), g => add(g, cil(.035, .035, .014), M(0xe0a93f, {metalness: .4, roughness: .3}), 0, .008, 0)],
  bosque: [(g, z) => [0, 1, 2, 3, 4].forEach(i => add(g, cono(.016, z(.09, .16), 4), M(0x5f9a3a), z(-.07, .07), .05, z(-.07, .07), z(-.3, .3), 0, z(-.3, .3))), (g, z) => { const c = uno([0xf6efdc, 0xf0c84a, 0xd88ac0, 0x8fa8f0], z); [0, 1, 2].forEach(() => { const x = z(-.1, .1), q = z(-.1, .1); add(g, cil(.007, .007, .08, 5), M(0x4f8f35), x, .04, q); add(g, esf(.026), M(c), x, .085, q).scale.y = .6; }); }, (g, z) => piedra(g, .05, 0, .025, 0, 0x8a8d86, z)],
  templo: [(g, z) => { calavera(g, M(HUESO), .62).position.y = .05; add(g, cil(.014, .014, .16, 6), M(HUESO), .1, .015, -.05, PI / 2, 0, z(0, 3)); }, (g, z) => [0, 1, 2].forEach(() => piedra(g, z(.025, .05), z(-.1, .1), .02, z(-.1, .1), 0xa39e90, z)), (g, z) => [0, 1, 2].forEach(() => { add(g, esf(z(.04, .07)), M(0x5d8a3e), z(-.08, .08), .004, z(-.08, .08)).scale.y = .3; })]
};
// Números al azar que salen siempre iguales de la misma semilla: todas las pantallas dibujan lo mismo.
const sembrar = s => { let a = 7; for(const c of String(s)) a = Math.imul(a ^ c.charCodeAt(0), 2654435761) >>> 0; return () => { a = a + 0x6D2B79F5 >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

// `manual` (para grabar las animaciones: docs/bocetos/ajedrez-animaciones.html): no dibuja solo; se avanza con `paso(t)` y el reloj es `ahora`.
// 🔊 Qué suena y cuándo: [sonido, a los cuántos milisegundos de empezada la animación]. Los sonidos: herramientas/efectos_ajedrez.py. El golpe, la cura y la caída salen solos cuando llegan (`recibe`).
const SON = {
  golpe: {espinas: [['hojas', 180], ['filo', 520]], abejas: [['bzz', 280]], colmillos: [['grr', 100], ['muerde', 960]], burbujas: [['glu', 250], ['glu', 700]], avispon: [['bzz', 0]], lobo: [['grr', 120], ['muerde', 510]], sapo: [['lengua', 250]], warrior: [['tira', 260]], asalto: [['filo', 130]], tanque: [['tira', 180], ['metal', 370]],
    shooter: [['tiro', 350]], mago: [['chispa', 320]], support: [['brillo', 260]], debuffer: [['maldice', 260]]},
  hab: {invocar: [['envion', 0], ['enjambre', 540], ['bzz', 1690]], invocarLobo: [['envion', 0], ['hojas', 540], ['aullido', 1330]], invocarSapo: [['envion', 0], ['glu', 560], ['croac', 1560]], wallnut: [['tira', 380], ['rama', 900], ['brota', 1300]], lengua: [['lengua', 320], ['vuela', 780]],
    fuerte: [['tira', 320], ['hojas', 640]], embestida: [['hojas', 60], ['hojas', 260], ['vuela', 480]], sigilo: [['humo', 160]], daga: [['tira', 130], ['filo', 480]], provocar: [['metal', 80], ['metal', 250], ['metal', 420], ['grr', 560]], escudo: [['escudo', 330]],
    tiro: [['mecha', 220], ['tiro', 830]], bola: [['mecha', 60], ['fueguito', 560], ['boom', 1000]], curar: [['brillo', 240]], envion: [['envion', 150], ['envion', 480]], raices: [['hojas', 240], ['rama', 420]], maldicion: [['maldice', 240], ['maldice', 980]]},
  item: {potas: [['glu', 420]], antidoto: [['glu', 480]], cuerno: [['cuerno', 240]], bomba: [['tira', 100], ['mecha', 420], ['boom', 1040]], botella: [['tira', 100], ['vidrio', 700], ['fueguito', 740]], revive: [['tira', 100], ['vidrio', 790], ['sube', 940]], ojo: [['brillo', 300]], cepo: [['hojas', 480]], gancho: [['soga', 0], ['metal', 640], ['vuela', 760]]},
  salta: {mago: [['aparece', 60], ['aparece', 420]], shooter: [['salta', 140], ['pisoton', 710]]}
};
export function crear(caja0, {dormir, sonar = () => {}, alTocar = () => {}, alPasar = () => {}, sirve = () => false, quieto, manual, ahora = () => performance.now()}){
  const r = new T.WebGLRenderer({antialias: true, alpha: true, powerPreference: 'high-performance'});
  let dpr = Math.min(1.5, window.devicePixelRatio || 1);
  r.setPixelRatio(dpr); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
  caja0.appendChild(r.domElement); r.domElement.className = 'aj-lienzo';
  const S = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 220);
  const cielo = new T.HemisphereLight(0xffe6c0, 0x30201a, 1.15); S.add(cielo);
  const sol = new T.DirectionalLight(0xffe2b0, 2.5); sol.position.set(-6, 11, 4); sol.castShadow = true; sol.shadow.mapSize.set(1536, 1536); Object.assign(sol.shadow.camera, {left: -8, right: 8, top: 8, bottom: -8}); sol.shadow.radius = 4; S.add(sol);
  const chispaLuz = new T.PointLight(0xff7a20, 0, 5); S.add(chispaLuz);
  const pos = (i, y = 0) => { const p = A.xy(i); return new T.Vector3(p.x * 1.04, y, p.z * 1.04); };
  const ALTO = .08;

  // El tablero. Las casillas de salida van teñidas con el color de su equipo (fuerte mientras se ponen las fichas, apenas al jugar); las del medio, la zona neutral, sin teñir.
  let LADO, TINTE, eqs = 2;   // `eqs`: cuántos equipos hay (con más de dos, cada uno sale de su rincón y mira para el centro)
  const alCentro = p => { if(eqs === 2) return p.e ? 0 : PI; const q = pos(p.p); return Math.atan2(-q.x, -q.z); };
  function tamano(rad){ A = Ajedrez.para(rad); LADO = 1.04 * rad + 1.34; TINTE = [...Array(eqs).keys()].map(e => ({c: new T.Color(TINTA[e]), l: new Set(A.zona(e, eqs))}));
    const k = LADO + 1.5; Object.assign(sol.shadow.camera, {left: -k, right: k, top: k, bottom: -k, far: 80}); sol.shadow.camera.updateProjectionMatrix(); sol.position.set(-6, 11, 4).multiplyScalar(k / 8); }
  tamano(5);
  const capa = new T.Group(); S.add(capa); let mapaVisto = '', casillas = {}, flotan = []; const rotas = new Set();
  // `semilla`: el número de la partida: qué objeto toca en cada obstáculo, para dónde mira y los detalles del piso. `ter`: dónde están (los de esta partida; si no, los de muestra).
  // (`mira`: lo que tiene cara mira para el lado del grupo.)
  function mapa(k, semilla = 0, ter, rad = 5, n = 2){
    if(rad !== A.RAD || n !== eqs){ const era = A.RAD; eqs = n; tamano(rad); if(rad !== era) medir(); }
    const T0 = ter || A.terreno[k], clave = rad + '/' + n + k + semilla + Object.entries(T0).join(); if(clave === mapaVisto) return; mapaVisto = clave; capa.traverse(o => { if(o.isMesh){ o.geometry.dispose(); o.material.dispose(); } }); capa.clear(); casillas = {}; flotan = []; rotas.clear();
    const [, borde, col] = PISO[k];
    add(capa, cil(LADO + .05, LADO + .25, .3, 6), M(borde, {roughness: .55}), 0, -.23, 0, 0, PI / 6);   // el hexágono grande, con las puntas a los costados
    add(capa, new T.TorusGeometry(LADO, .05, 8, 6), M(0xe0a93f, {metalness: .3, roughness: .4}), 0, -.07, 0, PI / 2);
    const h = cil(.575, .59, .16, 6);
    A.CEL.forEach(i => { const v = ((i * 7) % 5) * .014, p = pos(i); const k0 = new T.Color(col[0] + v * 2.2, col[1] + v * 2, col[2] + v), o = add(capa, h, M(k0, {roughness: .85}), p.x, 0, p.z); o.userData.k0 = k0.clone(); o.userData.i = i; casillas[i] = o; });
    const az = sembrar(k + semilla), z = (a, b) => a + az() * (b - a);
    // Qué objeto va en cada casilla lo dicen las reglas (`AJ.objetos`), porque unos se queman y otros no.
    const ob = A.objetos(k, T0), saca = i => OBS[k][T0[i]][ob[i] % OBS[k][T0[i]].length];
    const planta = (i, f, x = 0, y = 0) => { const g = new T.Group(), p = pos(i); g.position.set(p.x + x, ALTO, p.z + y); g.rotation.y = z(0, 2 * PI); f(g, z); if(g.mira) g.rotation.y = z(-.8, .8); g.traverse(o => { o.userData.i = i; }); if(g.flota) flotan.push(g.flota); capa.add(g); };
    A.CEL.forEach(i => {
      if(T0[i]) return planta(i, OBS[k].altar && i === A.id(A.RAD, A.RAD) && T0[i] === 'bajo' ? OBS[k].altar : saca(i));
      if(az() < .3){ const a = z(0, 2 * PI); planta(i, uno(DETALLE[k], z), Math.cos(a) * .36, Math.sin(a) * .36); }
    });
    cielo.color.set(k === 'bosque' ? 0xe6f2c8 : k === 'templo' ? 0xd5e0f2 : 0xffe6c0);
  }
  // 💣 Los obstáculos que rompió la bomba: se van y quedan unos escombros chatos, que no tapan nada.
  // 🔥 `ceniza`: los que se quemaron, que dejan tizones negros en vez de escombros.
  function rotos(l, ceniza = []){ l.forEach(i => {
    if(rotas.has(i) || !casillas[i]) return; rotas.add(i); capa.children.filter(g => g.isGroup && g.userData.i === i).forEach(g => capa.remove(g));
    const az = sembrar('rotos' + i), g = new T.Group(); g.position.copy(pos(i)).setY(ALTO); for(let n = 0; n < 7; n++){ const a = n * .9 + az() * .6, d = .12 + az() * .3, t = .06 + az() * .07; add(g, caja(t * 1.5, t * .7, t), M((ceniza.includes(i) ? [0x1d1815, 0x3a302a, 0x15110f] : [0x6b5a48, 0x8a7a66, 0x4a3b2e])[n % 3], {roughness: .95}), Math.cos(a) * d, t * .35, Math.sin(a) * d, az() * .3, az() * 6, az() * .3); }
    g.traverse(o => { o.userData.i = i; }); capa.add(g); }); }
  // Se prenden fuego: arden un momento, se ponen negros, se vienen abajo y quedan las cenizas.
  // Las cajitas que agarra el fuego: se prenden y se consumen.
  async function quemaCajas(l){
    if(!l || !l.length) return; suena('fueguito'); const gs = l.map(c => saca('caja' + c)).filter(Boolean); gs.forEach(g => { S.add(g); g.late = null; });
    l.forEach(c => { chispas(pos(c, .4), 0xffa030, 16, 800); humo(pos(c, .35), 0xff6a20, 7, .42, 800, .75); });
    await tw(700, t => gs.forEach(g => g.scale.setScalar(1.001 - t * t))); gs.forEach(g => S.remove(g)); l.forEach(c => humo(pos(c, .2), 0x2c2521, 6, .34, 700, .7));
  }
  async function quemar(l){
    if(!l || !l.length) return; suena('fueguito'); const gs = capa.children.filter(g => g.isGroup && l.includes(g.userData.i) && !rotas.has(g.userData.i)), ms = [], ne = new T.Color(0x120d0a);
    gs.forEach(g => g.traverse(o => { if(o.material && o.material.color) ms.push([o.material, o.material.color.clone()]); })); let u = 0;
    l.forEach(c => { chispas(pos(c, .4), 0xffa030, 14, 800); humo(pos(c, .3), 0xff6a20, 7, .42, 800, .75); });
    await tw(1000, t => { ms.forEach(([m, c]) => m.color.copy(c).lerp(ne, Math.min(1, t * 1.6))); gs.forEach(g => g.scale.set(1 - .12 * t, 1 - .72 * t * t, 1 - .12 * t)); if(t - u > .22){ u = t; l.forEach(c => { humo(pos(c, .45 + .4 * (1 - t)), t < .6 ? 0xffb040 : 0x2c2521, 3, .34, 620, .7); }); } });
    rotos(l, l);
  }
  // Los que se lleva puestos la Embestida: cada uno se rompe cuando el Warrior le pasa por encima. Devuelve qué hacer en cada cuadro.
  const arrasa = (g, l) => { const q = [...(l || [])]; return () => { for(let k = q.length; k--;) if(g.position.distanceTo(pos(q[k], g.position.y)) < .75){ const c = q.splice(k, 1)[0], z = pos(c, .35); suena('rompe'); humo(z, 0x8a7a66, 8, .5, 900, .6); chispas(z, 0x9a8468, 14, 700); rotos([c]); } }; };
  let zonaVista = '';
  function zonas(f){ const v = mapaVisto + f; if(v === zonaVista) return; zonaVista = v; TINTE.forEach(z => z.l.forEach(i => casillas[i].material.color.copy(casillas[i].userData.k0).lerp(z.c, f))); }
  // 🔥 El incendio (dueño, 2026-12-26): los `n` anillos de afuera, prendidos. Cinco llamas por casilla, contra el borde para no tapar a la ficha; se dibujan todas juntas.
  // Un anillo nuevo se prende de a una casilla, dando la vuelta. Lo quemado queda negro.
  const LLAMAS = 5, llama = [[.15, .85, 0xff5a10, .85], [.085, .5, 0xffd24a, .95]].map(([r, h, c, o]) => { const g = cono(r, h, 6); g.translate(0, h / 2, 0); const m = new T.InstancedMesh(g, new T.MeshBasicMaterial({color: c, transparent: true, opacity: o, depthWrite: false}), A.para(10).CEL.length * LLAMAS); m.count = 0; m.frustumCulled = false; S.add(m); return m; });
  let arde = [], fuegoVisto = ''; const mat4 = new T.Object3D(), brasa = new T.Color(0x24130c);
  function fuego(n){
    const v = zonaVista + '|' + n; if(v === fuegoVisto) return; fuegoVisto = v; const antes = new Map(arde.map(q => [q.i, q.t])), t = ahora();
    arde = A.CEL.filter(i => A.anillo(i) < n).map(i => { const p = pos(i); return {i, p, t: antes.has(i) ? antes.get(i) : t + (Math.atan2(p.z, p.x) / PI + 1) * 450, negra: false}; });
  }
  function llamear(t, s){
    let k = 0;
    [...arde, ...prendidas].forEach(q => {
      const e = Math.min(1, (t - q.t) / 500); if(e <= 0) return;
      if(!q.negra){ q.negra = true; casillas[q.i].material.color.lerp(brasa, .78); const m = new Set(); capa.children.forEach(g => { if(g.isGroup && g.userData.i === q.i) g.traverse(o => { if(o.material && o.material.color) m.add(o.material); }); }); m.forEach(x => x.color.multiplyScalar(.42)); }
      for(let j = 0; j < LLAMAS; j++, k++){
        const a = j * 1.257 + q.i, d = .36 + (j % 2) * .07, b = quieto ? 1 : .82 + Math.sin(s * (7 + j) + q.i * 3 + j * 2) * .2 + Math.sin(s * 13 + j * 5 + q.i) * .1;
        mat4.position.set(q.p.x + Math.cos(a) * d, ALTO, q.p.z + Math.sin(a) * d); mat4.rotation.set(quieto ? 0 : Math.sin(s * 5 + j + q.i) * .13, a, quieto ? 0 : Math.cos(s * 4 + j) * .13); mat4.scale.set(e, e * b * (j % 2 ? .72 : 1), e); mat4.updateMatrix(); llama.forEach(m => m.setMatrixAt(k, mat4.matrix));
      }
    });
    llama.forEach(m => { m.count = k; m.instanceMatrix.needsUpdate = true; });
  }
  // 🎒 Lo que dejan los consumibles en el piso: `l` = [{c, t}] (el cepo escondido, que solo se le pasa a la pantalla de su equipo, y las llamas de la botella, que se dibujan con las del incendio). `m`: la casilla del medio, donde está el cepo.
  let prendidas = []; const manchas = new Map();
  // El cepo: la base, las dos mandíbulas con dientes (`abre`: de 0, cerrado, a 1) y la cadena.
  function trampera(){
    const g = new T.Group(), h = M(0x8d98a6, {metalness: .5, roughness: .35}), o = M(0x5d4630); add(g, cil(.11, .12, .04, 12), h, 0, .02, 0); g.mand = [-1, 1].map(s => { const q = new T.Group(); g.add(q); add(q, new T.TorusGeometry(.27, .025, 6, 18, PI), h, 0, 0, 0); for(let i = 1; i < 7; i++){ const a = i / 7 * PI; add(q, cono(.03, .09, 5), h, Math.cos(a) * .23, Math.sin(a) * .23, 0, 0, 0, a + PI / 2); } q.lado = s; return q; });
    add(g, cil(.025, .025, .34, 6), o, 0, .03, 0, 0, 0, PI / 2); g.abre = t => g.mand.forEach(q => { q.rotation.x = q.lado * (.12 + 1.36 * t); }); g.abre(1); return g;
  }
  // 🎁 La cajita en paracaídas (dueño, 2026-12-27): de madera, con el signo de exclamación en las cuatro caras. `techo` se abre; `para` es el paracaídas, que se va cuando aterriza.
  const tSigno = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'); x.fillStyle = '#f0b429'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#d99a1c'; [30, 62, 94].forEach(y => x.fillRect(0, y, 128, 3)); x.strokeStyle = '#a3231b'; x.lineWidth = 14; x.strokeRect(7, 7, 114, 114);
    x.fillStyle = '#fff3c4'; x.strokeStyle = '#5a3208'; x.lineWidth = 9; x.lineJoin = 'round'; x.beginPath(); x.moveTo(50, 26); x.lineTo(78, 26); x.lineTo(71, 76); x.lineTo(57, 76); x.closePath(); x.stroke(); x.fill(); x.beginPath(); x.arc(64, 94, 10, 0, 7); x.stroke(); x.fill(); const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return t; })();
  const tExcl = (() => { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 192; const x = cv.getContext('2d'), d = () => { x.beginPath(); x.moveTo(42, 22); x.lineTo(86, 22); x.lineTo(75, 118); x.lineTo(53, 118); x.closePath(); }; x.lineJoin = 'round'; x.strokeStyle = '#4a1408'; x.lineWidth = 20; d(); x.stroke(); x.beginPath(); x.arc(64, 154, 17, 0, 7); x.stroke(); x.fillStyle = '#ffd94a'; d(); x.fill(); x.beginPath(); x.arc(64, 154, 17, 0, 7); x.fill(); const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return t; })();   // (el signo que flota arriba, para que no se confunda con un cajón del mapa)
  function cajita(){
    const g = new T.Group(), m = new T.MeshStandardMaterial({map: tSigno, roughness: .6, emissive: 0xffffff, emissiveMap: tSigno, emissiveIntensity: .22}), o = M(0xc22f24), f = M(0xf7cf5c, {metalness: .5, roughness: .35}); g.cuerpo = add(g, caja(.5, .44, .5), m, 0, .31, 0);
    g.techo = new T.Group(); g.add(g.techo); g.techo.position.set(0, .54, 0); add(g.techo, caja(.56, .07, .56), o); add(g.techo, caja(.1, .08, .58), f); add(g.techo, caja(.58, .08, .1), f); g.rotation.y = .42;
    const q = g.signo = new T.Sprite(new T.SpriteMaterial({map: tExcl, transparent: true, depthWrite: false})); q.scale.set(.42, .63, 1); q.position.y = 1.08; g.add(q); return g;
  }
  function paracaidas(){
    const g = new T.Group(), n = 8, col = [0xe8483a, 0xfff1d6]; for(let k = 0; k < n; k++) add(g, new T.SphereGeometry(.78, 6, 10, k / n * 2 * PI, 2 * PI / n, 0, PI * .46), new T.MeshStandardMaterial({color: col[k % 2], roughness: .8, side: T.DoubleSide}), 0, 1.05, 0).scale.y = .8;
    for(let k = 0; k < 4; k++){ const a = k * PI / 2 + PI / 4, l = new T.Mesh(cil(.009, .009, 1, 4), M(0xe9dcc0)), p = new T.Vector3(Math.cos(a) * .2, .5, Math.sin(a) * .2), q = new T.Vector3(Math.cos(a) * .76, 1.15, Math.sin(a) * .76); l.position.copy(p).lerp(q, .5); l.scale.y = p.distanceTo(q); l.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), q.clone().sub(p).normalize()); g.add(l); } return g;
  }
  // La sombra: dónde va a caer la que viene. Late, con un aro dorado.
  // Quieta en el piso: el signo sube y baja.
  function enPiso(g, k){ if(k.parent !== g) g.add(k); g.late = s => { k.signo.position.y = 1.1 + Math.abs(Math.sin(s * 2.8)) * .14; }; }
  function sombra(g){
    const o = new T.Mesh(new T.PlaneGeometry(1.15, 1.15), new T.MeshBasicMaterial({map: tSombra, transparent: true, depthWrite: false})); o.rotation.x = -PI / 2; o.position.y = .125; g.add(o); const a = new T.Mesh(tor(.42, .024), basic(0xffd257)); a.rotation.x = PI / 2; a.position.y = .13; g.add(a);
    const c = cajita(); c.signo.visible = false; c.scale.setScalar(.42); g.add(c); const v = paracaidas(); v.scale.setScalar(.42); g.add(v); g.late = s => { const b = Math.sin(s * 2.6); o.scale.setScalar(1 + b * .08); a.scale.setScalar(1 + b * .1); a.material.opacity = .6 + b * .3; c.position.y = v.position.y = 1.5 + Math.sin(s * 1.3) * .1; c.rotation.y = v.rotation.y = s * .5; };
    g.late(ahora() / 1000);
  }
  const letrero = (c, txt, clase) => { const e = document.createElement('div'); e.className = 'aj-num ' + (clase || ''); e.textContent = txt; e.p = pos(c, 1.5); etiquetas.appendChild(e); flota.add(e); dormir(1700).then(() => { e.remove(); flota.delete(e); }); };
  const saca = k => { const g = manchas.get(k); if(g){ S.remove(g); manchas.delete(k); } return g; };
  async function anuncia(c){ const g = new T.Group(); g.position.copy(pos(c)); sombra(g); saca('sombra' + c); S.add(g); manchas.set('sombra' + c, g); suena('tira'); letrero(c, '🎁 cae la ronda que viene'); onda(pos(c), 0xffd257, 1, 700); await tw(520, t => g.scale.setScalar(.01 + su(t))); await espera(700); }
  async function aterriza(c){
    [...manchas.keys()].filter(k => k.startsWith('sombra')).forEach(saca); const g = new T.Group(), k = cajita(), v = paracaidas(); k.signo.visible = false; const p = pos(c); g.position.copy(p); g.add(k, v); S.add(g); const o = new T.Mesh(new T.PlaneGeometry(1.15, 1.15), new T.MeshBasicMaterial({map: tSombra, transparent: true, depthWrite: false})); o.rotation.x = -PI / 2; o.position.copy(p).setY(.125); S.add(o); suena('vuela');
    await tw(1500, t => { const b = Math.sin(t * 9) * (1 - t); g.position.y = p.y + (1 - t) * 5.2; g.rotation.z = b * .16; g.position.x = p.x + b * .2; o.material.opacity = .3 + t * .7; o.scale.setScalar(1.5 - t * .6); }); g.rotation.z = 0; g.position.copy(p);
    suena('pum'); polvo(p); onda(p, 0xffd257, .9, 420); await tw(160, t => k.scale.set(1 + .16 * seno(t), 1 - .24 * seno(t), 1 + .16 * seno(t))); k.scale.setScalar(1); S.remove(o);
    await tw(420, t => { v.scale.set(1 + t * .3, 1.001 - t, 1 + t * .3); v.position.x = t * .5; }); g.remove(v); k.signo.visible = true; enPiso(g, k); saca('caja' + c); manchas.set('caja' + c, g);
  }
  async function abreCaja(x, alVida){
    const g = saca('caja' + x.c), f = fichas[x.p], p = pos(x.c); if(g) S.add(g); const k = g && g.children[0]; if(k){ g.late = null; k.signo.visible = false; } suena('rompe', 60);
    if(x.mala){   // la caja trampa: tiembla, revienta y larga humo
      if(k) await tw(420, t => { k.rotation.z = Math.sin(t * 40) * .16; k.scale.setScalar(1 + t * .25); }); if(g) S.remove(g); suena('boom'); humo(p.clone().setY(.4), 0x2a2028, 10, .55, 900, .75); chispas(p.clone().setY(.5), 0xff5a2a, 22, 700); luzazo(p.clone().setY(1), 0xff4a20, 60, 500); onda(p, 0xff5a2a, 1, 420); numero(x.p, '💥 ¡Era una trampa!', 'crit');
      if(f && f.visible) tw(420, t => { f.position.y = ALTO + seno(t) * .4; f.cu.rotation.z = .25 * Math.sin(t * 18) * (1 - t); }); await espera(430); await Promise.all(x.ob.map(q => recibe(q, alVida, 0xff5a2a))); await espera(350); if(f && f.visible && !f.muerto){ reposo(f); f.position.copy(pos(f.casilla, ALTO)); } return;
    } suena('brillo', 240); luzazo(p.clone().setY(1), 0xffd257, 50, 700); if(f && f.visible){ const y = f.position.y; tw(520, t => { f.position.y = y + seno(t) * .55; }); }
    chispas(p.clone().setY(.5), 0xffd257, 26, 800); columna(p, 0xffe9a0, 760, .42); numero(x.p, '🎁 ¡Cajita!', 'crit'); if(k) await tw(460, t => { k.techo.position.y = .54 + t * 1.1; k.techo.rotation.set(t * 4, t * 3, 0); k.scale.setScalar(1.001 - t * t); }); if(g) S.remove(g); if(x.da && fichas[x.d] && fichas[x.d].visible){ await vuela(p.clone().setY(1), pecho(x.d), 0xffd257, {arco: 1.1, ms: 520, tam: .15, luz: true}); chispas(pecho(x.d), 0xffd257, 16, 600);  }   /* el Avispón se la manda (dueño, 2026-12-29) */ await espera(520); if(f && f.visible && !f.muerto){ reposo(f); f.position.copy(pos(f.casilla, ALTO)); }
  }
  // 🎁 Las que se va a llevar si confirma (dueño, 2026-12-27: «que uno ya entienda que se va a seleccionar la cajita»): saltan, con un aro y un cartel encima.
  const marcas = new Map();
  function seLleva(l, txt, arriba){
    marcas.forEach((m, c) => { if(!l.includes(c) || !manchas.has('caja' + c)){ m.e.remove(); S.remove(m.aro); marcas.delete(c); const g = manchas.get('caja' + c), k = g && g.children[0]; if(k){ k.position.y = 0; k.scale.setScalar(1); } } });
    l.forEach(c => { if(marcas.has(c) || !manchas.has('caja' + c)) return; const e = document.createElement('div'); e.className = 'aj-et aj-se-lleva'; e.appendChild(document.createElement('span')); e.p = pos(c, .05); etiquetas.appendChild(e); const aro = new T.Mesh(tor(.46, .045), basic(0xffd94a)); aro.rotation.x = PI / 2; aro.position.copy(pos(c)).setY(.15); S.add(aro); marcas.set(c, {e, aro}); suena('tic'); });
    marcas.forEach(m => { m.e.firstChild.textContent = txt; m.e.p.y = arriba ? 2.7 : .05; });
  }
  // ¿Junta la cajita o la esquiva?: el ✔ sobre la ficha pasa a ser 🎁, y al lado aparece ↪.
  function duda(si){ if(tic.classList.contains('duda') === si) return; tic.classList.toggle('duda', si); const b = tic.querySelector('.si'); b.textContent = si ? '🎁' : '✔'; b.setAttribute('aria-label', si ? 'Juntar la cajita' : 'Confirmar'); }
  const latir = s => marcas.forEach((m, c) => { const g = manchas.get('caja' + c), k = g && g.children[0]; m.e.hidden = !k; if(!k) return; const b = quieto ? .4 : Math.abs(Math.sin(s * 5)); k.position.y = b * .2; k.scale.setScalar(1.12); m.aro.scale.setScalar(1 + b * .12); m.aro.material.opacity = .65 + b * .35; });
  function suelo(l){
    const hay = new Set(l.map(x => x.t + x.c)); manchas.forEach((g, k) => { if(!hay.has(k)){ S.remove(g); manchas.delete(k); } });
    const antes = new Map(prendidas.map(q => [q.i, q])), t = ahora(); prendidas = l.filter((x, i) => ['botella', 'brasa'].includes(x.t) && !l.some((y, j) => j < i && y.c === x.c && ['botella', 'brasa'].includes(y.t))).map((x, k) => antes.get(x.c) || {i: x.c, p: pos(x.c), t: t + k * 90, negra: true});
    // (la que dejó el héroe que está parado ahí va chiquita, a sus pies, hasta que se corra)
    const acomoda = (g, x) => { const p = pos(x.c); g.position.set(p.x + (x.bajo ? .5 : 0), p.y, p.z + (x.bajo ? .42 : 0)); g.scale.setScalar(x.bajo ? .66 : 1); };
    l.forEach(x => { const k = x.t + x.c; if(x.t === 'caja' && manchas.has(k)) acomoda(manchas.get(k), x); if(['botella', 'brasa'].includes(x.t) || manchas.has(k)) return; const g = new T.Group(), p = pos(x.c); g.position.copy(p); S.add(g); manchas.set(k, g);
      if(x.t === 'caja'){ enPiso(g, cajita()); acomoda(g, x); return; } if(x.t === 'sombra'){ sombra(g); return; }
      add(g, tor(.4, .018), basic(0xffc860), 0, .1, 0, PI / 2); if(x.m){ const c = trampera(); c.position.y = .09; g.add(c); } });
  }
  // Luces sobre las casillas: {casilla: color}
  const luzG = cil(.5, .5, .02, 6), luces = new Map();
  // `late`: brillan en olas (dónde se puede poner un héroe; dueño, 2026-12-30: «que los hexágonos tengan un mini brillo»).
  let lateLuz = false;
  function pintarLuces(m, late){
    if(lateLuz && !late) luces.forEach(o => { o.material.opacity = o.op || .72; o.material.emissiveIntensity = .3; o.position.y = .092; }); lateLuz = !!late;
    luces.forEach((o, i) => { if(!(i in m)){ S.remove(o); o.material.dispose(); luces.delete(i); } });
    Object.entries(m).forEach(([i, c]) => { let o = luces.get(i); if(!o){ const p = pos(+i); o = new T.Mesh(luzG, new T.MeshStandardMaterial({transparent: true, opacity: .72, emissiveIntensity: .3})); o.position.set(p.x, .092, p.z); S.add(o); luces.set(i, o); } const op = Array.isArray(c) ? c[1] : .72; if(Array.isArray(c)) c = c[0]; if(o.op !== op){ o.op = op; if(!late) o.material.opacity = op; } o.material.color.set(c); o.material.emissive.set(c); });   // ([color, opacidad]: una luz más suave)
  }
  // A quiénes se les puede hacer lo que está elegido: la base brilla, con un aro, un resplandor en el piso y luz que sube (dueño, 2026-12-26). {ficha: {c: color, f: fuerte (la de abajo del mouse)}}
  const degrade = (w, h, pinta) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'); pinta(x); return new T.CanvasTexture(cv); };
  const tRes = degrade(128, 128, x => { const q = x.createRadialGradient(64, 64, 16, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.45, 'rgba(255,255,255,.8)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); });
  const tSube = degrade(4, 64, x => { const q = x.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = q; x.fillRect(0, 0, 4, 64); });
  const tSombra = degrade(128, 128, x => { const q = x.createRadialGradient(64, 64, 6, 64, 64, 62); q.addColorStop(0, 'rgba(0,0,0,.95)'); q.addColorStop(.6, 'rgba(0,0,0,.72)'); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); });
  const brillos = new Map(), resG = new T.PlaneGeometry(2.1, 2.1), subeG = new T.CylinderGeometry(.52, .44, .62, 32, 1, true), aroG = tor(.45, .05), brillo = (o, t) => new T.MeshBasicMaterial({transparent: true, depthWrite: false, toneMapped: false, map: t || null, ...o});
  function blancos(m){
    brillos.forEach((b, i) => { if(!(i in m)){ S.remove(b); b.children.forEach(o => o.material.dispose()); brillos.delete(i); const g = fichas[i]; if(g) g.base.material.emissive.set(0); } });
    Object.entries(m).forEach(([i, {c, f}]) => { let b = brillos.get(i); if(!b){ b = new T.Group(); b.res = add(b, resG, brillo({}, tRes), 0, .1, 0, -PI / 2); b.sube = add(b, subeG, brillo({side: T.DoubleSide}, tSube), 0, .42, 0); b.aro = add(b, aroG, brillo({}), 0, .14, 0, PI / 2); b.children.forEach(o => { o.castShadow = o.receiveShadow = false; o.raycast = () => {}; }); S.add(b); brillos.set(i, b); }
      b.f = f; b.children.forEach(o => o.material.color.set(c)); b.aro.material.color.lerp(new T.Color(0xffffff), .35); b.c = c; });
  }
  function brillar(s){
    brillos.forEach((b, i) => { const g = fichas[i]; b.visible = !!g && (g.visible || g.muerto || g.tapado); if(!b.visible) return; const u = quieto ? .7 : .5 + .5 * Math.sin(s * 5), k = b.f ? 1 : .72, p = g.muerto ? pos(g.casilla) : g.position; b.position.set(p.x, 0, p.z);
      b.res.material.opacity = (.6 + .4 * u) * k; b.sube.material.opacity = (.35 + .4 * u) * k; b.aro.material.opacity = b.f ? 1 : .8 + .2 * u; b.aro.scale.setScalar(1 + .06 * u + (b.f ? .06 : 0)); g.base.material.emissive.set(b.c); g.base.material.emissiveIntensity = (.7 + .9 * u) * k; });
  }
  // 🔗 La línea de puntos entre el Summoner y su bicho (dueño, 2026-12-31): los puntos van del que está jugando al que juega después. Se ve por encima de todo.
  const lazo = Array.from({length: 22}, () => { const o = add(S, new T.SphereGeometry(.075, 10, 8), new T.MeshBasicMaterial({color: 0xffe9a8, transparent: true, depthTest: false}), 0, 0, 0); o.castShadow = false; o.renderOrder = 9; o.visible = false; return o; }); let une = [-1, -1];
  function enlaza(s){
    const [a, b] = une.map(i => fichas[i]), va = !!a && !!b && a.visible && b.visible && !a.muerto && !b.muerto, d = va ? Math.hypot(a.position.x - b.position.x, a.position.z - b.position.z) : 0, n = va ? Math.max(6, Math.min(lazo.length, Math.round(d / .26))) : 0;
    lazo.forEach((o, k) => { o.visible = k < n; if(!o.visible) return; const t = (k + (quieto ? .5 : s * 1.1 % 1)) / n, x = Math.sin(t * PI); o.position.set(a.position.x + (b.position.x - a.position.x) * t, .55 + x * Math.max(.55, Math.min(.8, d * .22)), a.position.z + (b.position.z - a.position.z) * t); o.material.opacity = Math.min(1, x * 4); });
  }
  const elegida = add(S, tor(.5, .035), new T.MeshBasicMaterial({color: 0xffe08a}), 0, 0, 0, PI / 2); elegida.castShadow = false; elegida.visible = false;

  // Las fichas
  const fichas = []; let sel = -1;
  const etiquetas = document.createElement('div'); etiquetas.className = 'aj-etiquetas'; caja0.appendChild(etiquetas);
  // El ✔ y el ✕ sobre la ficha que se acaba de mover (dueño, 2026-12-27): se confirma ahí mismo, sin ir a buscar el menú.
  const tic = document.createElement('div'); tic.className = 'aj-tic'; tic.hidden = true; let ticEn = -1, ticC = -1, ticGira = false;
  tic.innerHTML = '<button type="button" class="gi" data-aj-acc="girai" aria-label="Girar a la izquierda">↺</button><button type="button" class="gi" data-aj-acc="girad" aria-label="Girar a la derecha">↻</button><button type="button" class="si" data-aj-acc="si" aria-label="Confirmar">✔</button><button type="button" class="sin" data-aj-acc="sin" aria-label="No juntar la cajita">↪</button><button type="button" class="no" data-aj-acc="no" aria-label="Cancelar">✕</button>'; caja0.appendChild(tic);
  // En el teléfono (`aparte`) el ✔ y el ✕ van sobre la casilla, como en el resto, y en el borde quedan solo ↺ ↻ (dueño, 2026-12-30: abajo ya está «✔ Confirmar», y uno al lado del otro parecían repetidos).
  const ticG = document.createElement('div'); ticG.className = 'aj-tic gira'; ticG.hidden = true; tic.querySelectorAll('.gi').forEach(b => ticG.appendChild(b.cloneNode(true))); caja0.appendChild(ticG);
  function confirma(i, c = -1, gira = false, aparte = false){ if(gira && !((ticGira || !ticG.hidden) && ticC === c)) [tic, ticG].forEach(x => x.classList.toggle('arriba', v3.copy(pos(c, ALTO)).project(cam).y < -.1)); ticG.hidden = !(gira && aparte); tic.classList.toggle('alto', gira && aparte); if(aparte) gira = false; ticGira = gira; tic.classList.toggle('gira', gira); if(gira) tic.style.transform = '';   // (el cepo: un comando fijo en el borde que no lo tapa)
    ticEn = i; ticC = i < 0 ? c : -1; tic.hidden = ticEn < 0 && ticC < 0; }   // sobre la ficha `i`, o sobre la casilla `c`   // (el ✔ solo confirma la casilla: el turno se termina con el botón de abajo)
  // (Al pasar de opaca a transparente hay que avisarle al material: si no, sigue opaca.)
  const velo = (g, f) => g.mats.forEach(m => { const o = f * m.userData.op; if(m.transparent !== o < 1){ m.transparent = o < 1; m.needsUpdate = true; } m.opacity = o; });
  // El cetro cambia envuelto en una nube: se achica el viejo, y al despejarse está el nuevo (dueño, 2027-01-02). La primera vez que se dibuja, sin vueltas.
  async function cambiaCetro(g, bi){
    bi = bi in g.cetros ? bi : ''; if(!g.cetroVisto || !g.visible){ g.cetroVisto = true; return cetro(g, bi); } if(g.bi === bi || g.cetroCamb) return; g.cetroCamb = true;
    const de = g.cetros[g.bi] || [], a = g.cetros[bi], c = g.arma.localToWorld(new T.Vector3(0, .72, 0)), col = {avispon: 0xffd86a, lobo: 0xcfe0ff, sapo: 0xb8f0c8}[bi] || 0xd8f0c0;
    humo(c, col, 9, .26, 900, .8); humo(c.clone().setY(c.y - .12), 0xffffff, 6, .16, 700, .6); await tw(240, t => de.forEach(o => o.scale.setScalar(Math.max(.001, 1 - t))));
    cetro(g, bi); de.forEach(o => o.scale.setScalar(1)); chispas(c, col, 12, 420); await tw(320, t => a.forEach(o => o.scale.setScalar(Math.max(.001, su(t) * (1 + .25 * seno(t)))))); a.forEach(o => o.scale.setScalar(1)); g.cetroCamb = false;
  }
  // 🛡️ El escudo se prende y se apaga como una luz con baja tensión: unos parpadeos desparejos y queda (dueño, 2027-01-03).
  function parpadea(g, on){
    g.escV = on; const n = g.escN = (g.escN || 0) + 1, bu = g.burbuja, pat = on ? [1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1] : [0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 0], ms = [45, 80, 40, 120, 50, 70, 35, 140, 60, 45, 90]; let k = 0;
    const f = () => { if(g.escN !== n) return; if(k >= pat.length){ bu.visible = on; return; } bu.visible = !!pat[k]; setTimeout(f, ms[k++]); }; f();
  }
  function vestir(g, p, puede){
    velo(g, p.sig ? .34 : 1); g.tit = !!p.tit;
    { const e = !!p.esc; if(g.escV === undefined){ g.escV = e; g.burbuja.visible = e; } else if(g.escV !== e) parpadea(g, e); } g.raices.visible = !!p.raiz; g.mal.visible = !!p.mal; g.ven.visible = !!p.ven && !p.venB; g.avi.visible = !!p.ven && !!p.venB; g.amu.visible = !!p.ojo; g.aro.material.emissive.set(puede ? 0xffc840 : 0); g.aro.material.emissiveIntensity = puede ? .9 : 0;
  }
  function limpiar(){ confirma(-1); blancos({}); suelo([]); fichas.splice(0).forEach(g => { S.remove(g); g.et.remove(); }); }
  function ponerFicha(p, i){
    const g = figura(p.rol, p.e); g.et = document.createElement('div'); g.et.className = 'aj-et e' + p.e; etiquetas.appendChild(g.et);
    g.position.copy(pos(p.p, ALTO)); g.casilla = p.p; g.eq = p.e; g.gira = g.rotation.y = alCentro(p); g.traverse(o => { o.userData.f = i; }); S.add(g); fichas[i] = g; return g;
  }
  // Deja todo como dice el estado, sin animar. `et(i)`: el cartelito de cada ficha. `at`: {i, c} la que se está probando en otra casilla.
  function sincronizar(P, {et, puede, at, cad, oc} = {}){
    if(fichas.length > P.length || fichas.some((g, i) => P[i] && (g.rol !== P[i].rol || g.eq !== P[i].e))) limpiar();
    P.forEach((p, i) => {
      const g = fichas[i] || ponerFicha(p, i); g.rol = p.rol;
      const c = at && at.i === i ? at.c : p.p, muerto = !(p.v > 0) && !!cad && cad(i) > 0, tapado = muerto && P.some((q, j) => q.v > 0 && (at && at.i === j ? at.c : q.p) === c);
      g.oculto = !!oc && oc(i);   // un rival en sigilo
      g.visible = !g.oculto && (p.v > 0 || muerto && !tapado); g.tapado = tapado; g.et.hidden = g.oculto || !(p.v > 0 || muerto);   // (si hay alguien parado encima, del caído se ve solo la calavera)
      if(muerto || g.muerto){ g.casilla = c; reposo(g); tumba(g, muerto ? 1 : 0); g.muerto = muerto; }
      if(g.casilla !== c){ g.casilla = c; g.position.copy(pos(c, ALTO)); }
      if(g.et.dataset.h !== et(i)){ g.et.innerHTML = et(i); g.et.dataset.h = et(i); }
      vestir(g, p, puede && puede(i)); if(g.cetros){ const q = P.find(q => q.inv === i && q.v > 0 && q.rol in CETRO); cambiaCetro(g, q ? q.rol : ''); }
    });
  }
  // ---- Animaciones: avanzan con los cuadros, pero terminan por reloj (una pestaña que no se mira no dibuja cuadros) ----
  let vel = quieto ? .35 : 1;   // (`apura`: con varias compus, sus turnos se muestran más rápido)
  const vivas = new Set(), vel0 = quieto ? .35 : 1, suena = (q, ms = 0, v = 1) => sonar(q, ms * vel / 1000, v), suenan = l => (l || []).forEach(([q, ms]) => suena(q, ms));
  async function tw(ms, fn){ const a = {t0: ahora(), ms: ms * vel, fn}; vivas.add(a); await dormir(ms * vel); vivas.delete(a); fn(1); }
  const mirar = (g, c) => { const d = pos(c).sub(g.position); if(Math.hypot(d.x, d.z) > .05) g.gira = Math.atan2(d.x, d.z); };
  const basic = (c, o) => new T.MeshBasicMaterial({color: c, transparent: true, ...o});
  async function onda(p, c, tam, ms = 550){ const o = new T.Mesh(tor(.5, .05), basic(c)); o.rotation.x = PI / 2; o.position.set(p.x, .3, p.z); S.add(o); await tw(ms, t => { o.scale.setScalar(.4 + t * tam * 2); o.material.opacity = 1 - t; }); S.remove(o); }
  async function chispas(p, c, n = 16, ms = 650, sube){ const l = [...Array(n)].map((_, i) => { const o = new T.Mesh(esf(.045), basic(i % 3 ? c : 0xffffff)); o.v = new T.Vector3(Math.sin(i * 2.4) * (.6 + i % 3 * .4), sube ? 1.3 + i % 4 * .3 : 1.2 + i % 4 * .5, Math.cos(i * 2.4) * (.6 + i % 3 * .4)); if(sube) o.v.multiply(new T.Vector3(.45, 1, .45)); S.add(o); return o; });
    await tw(ms, t => l.forEach(o => { o.position.copy(p).addScaledVector(o.v, t * .75); if(!sube) o.position.y -= t * t * 1.3; o.scale.setScalar(1.4 * (1 - t) + .01); })); l.forEach(o => S.remove(o)); }
  async function vuela(a, b, c, {tam = .1, arco = .25, ms = 380, luz} = {}){ const o = new T.Mesh(esf(tam), basic(c)); S.add(o); if(luz) chispaLuz.color.set(c);
    await tw(ms, t => { o.position.lerpVectors(a, b, t); o.position.y += Math.sin(t * PI) * arco; if(luz){ chispaLuz.position.copy(o.position); chispaLuz.intensity = 16; } }); S.remove(o); if(luz) tw(400, t => { chispaLuz.intensity = 40 * (1 - t); }); }
  const pecho = i => fichas[i].position.clone().setY(.65);
  function numero(i, txt, clase){ const e = document.createElement('div'); e.className = 'aj-num ' + (clase || ''); e.textContent = txt; e.p = fichas[i].position.clone().setY(1.35); etiquetas.appendChild(e); flota.add(e); dormir(1300).then(() => { e.remove(); flota.delete(e); }); }
  const flota = new Set();
  // Los bichos se van; las fichas quedan tiradas en su casilla (dueño, 2026-12-26). `k`: 1 acostada y gris, 0 de pie.
  const BICHO = ['avispon', 'lobo', 'sapo'], GRIS = new T.Color(0x6d675f);
  function tumba(g, k){ const p = pos(g.casilla, ALTO), a = g.rotation.y; g.rotation.z = 1.45 * k; g.scale.setScalar(1 - .15 * k); g.position.set(p.x + .4 * k * Math.cos(a), ALTO + .2 * k, p.z - .4 * k * Math.sin(a));
    g.mats.forEach(m => { if(!m.color) return; const c = m.userData.c0 || (m.userData.c0 = m.color.clone()); m.color.copy(c).lerp(GRIS, .62 * k); }); }
  // Le llega el golpe: se sacude, el número, y si cae, se da vuelta y se va.
  // 🐝💥 El avispón revienta (dueño, 2026-12-31: «como si se hinchara y explota en pedazos», no una explosión de pólvora): se hincha temblando, estalla, vuelan sus pedazos (amarillos, negros y las alas)
  // y, si `acido`, salpica las seis casillas de al lado con su sangre ácida, que deja un charquito que humea. `porReventar`: los que van a reventar en esta jugada (no hacen la caída de siempre).
  let porReventar = new Set();
  async function revienta(x, alVida){
    const g = fichas[x.p], p = pos(x.c, ALTO), alto = p.clone().setY(1.05), acido = true, vec = A.CEL.filter(c => A.dist(c, x.c) === 1), verde = 0xa6f000, col = acido ? verde : 0xffc21e;
    if(g && g.visible){ g.et.hidden = true; suena('bzz', 0, .7); suena('bzz', 300, .9);
      await tw(680, t => { const s = 1 + t * t * .8 + Math.sin(t * 60) * .05 * t; g.cu.scale.set(s, 1 + t * t * .55, s); g.cu.position.x = Math.sin(t * 80) * .035 * t; g.cu.rotation.z = Math.sin(t * 45) * .08 * t; });
      g.visible = false; g.cu.scale.setScalar(1); g.cu.position.x = 0; g.cu.rotation.z = 0; }
    suena('rompe'); suena('glu', 40); luzazo(alto, col, 40, 380); onda(p, col, 1.5, 420);
    const mat = [M(0xffc220, {roughness: .45}), M(0x231812, {roughness: .5}), M(0xe8f4ff, {transparent: true, opacity: .7, side: T.DoubleSide})];
    const ped = [...Array(16)].map((_, i) => { const k = i % 5 === 4 ? 2 : i % 2, o = new T.Mesh(k === 2 ? new T.BoxGeometry(.42, .02, .19) : i % 3 ? new T.BoxGeometry(.2, .16, .18) : esf(.13), mat[k]), a = i * 2.4 + .3, r = .5 + (i % 4) * .24; o.v = new T.Vector3(Math.cos(a) * r, 1.7 + (i % 3) * .55, Math.sin(a) * r); o.w = [2 + i % 3, 3 + i % 2, 1 + i % 4]; o.castShadow = true; S.add(o); return o; });
    const gotas = acido ? vec.flatMap((c, k) => [0, 1, 2].map(n => { const o = new T.Mesh(esf(.05 + n * .025), basic(verde)); o.b = pos(c, ALTO + .06).add(new T.Vector3(Math.cos(k * 2 + n * 2.1) * .22, 0, Math.sin(k * 2 + n * 2.1) * .22)); o.h = .55 + n * .25; S.add(o); return o; })) : [];
    await tw(640, t => { ped.forEach(o => { o.position.copy(alto).addScaledVector(o.v, t); o.position.y = Math.max(ALTO + .05, alto.y + o.v.y * t - 4.4 * t * t); const q = o.position.y > ALTO + .06 ? t : .7; o.rotation.set(o.w[0] * q * 3, o.w[1] * q * 3, o.w[2] * q * 3); }); gotas.forEach(o => { o.position.lerpVectors(alto, o.b, t); o.position.y += Math.sin(t * PI) * o.h; }); });
    gotas.forEach(o => S.remove(o));
    const ch = acido ? vec.map((c, k) => { const o = new T.Mesh(new T.CircleGeometry(.38, 9), basic(0x86d400, {opacity: .9, depthWrite: false})); o.rotation.x = -PI / 2; o.rotation.z = k; o.position.copy(pos(c, ALTO + .03)); S.add(o); humo(pos(c, .3), 0xc8f07a, 3, .18, 700, .35); return o; }) : [];
    if(acido) suena('fueguito', 0, .5);
    await Promise.all(x.ob.map(q => recibe(q, alVida, col))); await espera(acido ? 500 : 250);
    await tw(600, t => { ch.forEach(o => { o.material.opacity = .9 * (1 - t); }); ped.forEach(o => o.scale.setScalar(1.001 - t)); }); ch.forEach(o => S.remove(o)); ped.forEach(o => S.remove(o));
  }
  function recibe(x, alVida, color){
    const g = fichas[x.i]; if(!g) return null;
    suena(x.ojo ? 'nada' : x.d < 0 ? 'cura' : x.d ? x.m && g.nuez ? 'rompe' : 'golpe' : ''); if(x.d > 0 && x.m && !g.nuez && !porReventar.has(x.i)) suena('cae', BICHO.includes(g.rol) ? 380 : 520);
    if(x.tit){ suena('nada'); numero(x.i, '✨ ¡Nada!', 'cura'); onda(g.position, 0xffe08a, .8, 450); alVida(x.i, 0); return espera(300); }
    if(x.ojo){ g.amu.visible = false; numero(x.i, '🧿 ¡Nada!', 'cura'); const p = pecho(x.i); onda(g.position, 0x49b4ee, .9, 500); chispas(p, 0x8fd4ff, 22, 650); luzazo(p.clone().setY(1.2), 0x49b4ee, 30, 450); alVida(x.i, 0); return espera(420); }   // el Amuleto se rompe
    if(x.d) numero(x.i, x.d > 0 ? '−' + x.d : '+' + -x.d, x.d > 0 ? '' : 'cura');
    alVida(x.i, x.d);
    if(x.d <= 0) return null;
    if(x.m && g.nuez) return (async () => { const p = g.position.clone().setY(.6), l = [0, 1].map(k => { const o = new T.Group(); add(o, nuezG([k * PI, PI]), M(0xffffff, {vertexColors: true, side: T.DoubleSide, roughness: .8})); const m = add(o, new T.CircleGeometry(.37, 28), M(0xf0d9a8, {side: T.DoubleSide}), 0, 0, 0); m.scale.set(.9, 1.1, 1); add(o, esf(.13), M(0xd9b877), 0, .12, k ? -.03 : .03).scale.z = .5; add(o, esf(.13), M(0xd9b877), 0, -.12, k ? -.03 : .03).scale.z = .5; o.position.copy(p); o.rotation.y = g.gira; S.add(o); return o; }), f = frente(g);
      await tw(90, t => { g.cu.position.x = Math.sin(t * 40) * .04; }); g.visible = false; g.et.hidden = true; humo(p, 0xb89868, 7, .35, 500, .5); chispas(p, 0xc08a4c, 20, 700); await tw(720, t => l.forEach((o, k) => { const s = k ? -1 : 1; o.position.copy(p).addScaledVector(f, s * t * .75); o.position.y = p.y + seno(Math.min(1, t * 1.15)) * .45 - t * .42; o.rotation.x = s * t * 2; })); await espera(260); await tw(260, t => l.forEach(o => o.scale.setScalar(1.001 - t))); l.forEach(o => S.remove(o)); g.cu.position.x = 0; })();
    chispas(pecho(x.i), color || 0xffc040, 9, 420);
    if(x.m && porReventar.has(x.i)) return tw(240, t => { g.cu.rotation.x = -.3 * Math.sin(t * PI); });   // (se queda en el aire: enseguida revienta)
    if(x.m) return (async () => { await tw(380, t => { g.cu.rotation.x = -.5 * Math.sin(t * PI / 2); }); g.et.hidden = true;
      if(BICHO.includes(g.rol)){ await tw(520, t => { g.rotation.z = su(t) * 1.45; g.position.y = ALTO + .1 - t * t * .2; }); await tw(260, t => { g.scale.setScalar(1 - t + .001); }); g.visible = false; g.scale.setScalar(1); g.rotation.z = 0; return; }
      g.muerto = true; velo(g, 1); await tw(560, t => { g.cu.rotation.x = -.5 * (1 - t); tumba(g, su(t)); }); polvo(pos(g.casilla, ALTO)); await espera(250); })();
    return tw(420, t => { g.cu.rotation.x = -.42 * Math.sin(t * PI); });
  }

  // ---------- 🎬 Cada fichita con lo suyo (dueño, 2026-12-26: «que cada token tenga animaciones para moverse, para atacar, para sus skills») ----------
  // `g.cu` es el cuerpo (gira sobre los pies), `g.arma` lo que lleva en la mano; el frente es +z. Al terminar, `reposo` deja todo en su lugar.
  // Para una ficha nueva: su paso en ANDA, su golpe en GOLPE y sus skills en HABE. Lo que falte usa lo de siempre.
  const reposo = g => { g.cu.rotation.set(0, 0, 0); g.cu.position.set(0, 0, 0); g.cu.scale.set(1, 1, 1); g.arma.rotation.set(0, 0, 0); if(g.arma.p0) g.arma.position.copy(g.arma.p0); g.position.y = ALTO; };
  const seno = t => Math.sin(t * PI), espera = ms => dormir(ms * vel);
  const vuelta = (g, a, y = .55) => { g.cu.rotation.x = a; g.cu.position.set(0, y - y * Math.cos(a), -y * Math.sin(a)); };   // da vueltas en el aire, sobre su panza
  const frente = g => new T.Vector3(Math.sin(g.gira), 0, Math.cos(g.gira));
  const mano = g => { const p = new T.Vector3(); g.arma.getWorldPosition(p); return p; };
  // Una bolita (o lo que sea) que se infla y se desvanece.
  async function humo(p, c, n = 6, tam = .3, ms = 600, op = .5){ const l = [...Array(n)].map((_, i) => { const o = new T.Mesh(esf(1), basic(c, {opacity: op, depthWrite: false})), a = i * 2.4; o.d = new T.Vector3(Math.cos(a) * tam, .1 + i % 3 * .12, Math.sin(a) * tam); S.add(o); return o; });
    await tw(ms, t => l.forEach((o, i) => { o.position.copy(p).addScaledVector(o.d, su(t) * 1.2); o.scale.setScalar(tam * (.25 + su(t) * (.6 + i % 3 * .2))); o.material.opacity = op * (1 - t); })); l.forEach(o => S.remove(o)); }
  const polvo = p => humo(p.clone().setY(ALTO + .05), 0xcdb892, 5, .2, 420, .45);
  // Una estela: un arco que barre alrededor.
  async function barrido(g, c, ms, desde, hasta, alto = .5, radio = .75){ const o = new T.Mesh(new T.TorusGeometry(radio, .045, 6, 40, 1.5), basic(c, {side: T.DoubleSide})); o.rotation.x = PI / 2; const G = new T.Group(); G.add(o); G.position.copy(g.position).setY(alto); S.add(G); await tw(ms, t => { G.rotation.y = g.gira + desde + (hasta - desde) * t; o.material.opacity = .9 * seno(t); }); S.remove(G); }
  async function rayo(a, b, c, ms = 200, gr = .05){ const d = b.clone().sub(a), o = new T.Mesh(cil(gr, gr, d.length(), 8), basic(c)); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize()); S.add(o); await tw(ms, t => { o.scale.set(1 - t * .8, 1, 1 - t * .8); o.material.opacity = 1 - t * t; }); S.remove(o); }
  async function columna(p, c, ms = 600, rad = .32, alto = 3){ const o = new T.Mesh(new T.CylinderGeometry(rad, rad * 1.15, alto, 20, 1, true), basic(c, {side: T.DoubleSide, depthWrite: false})); o.position.copy(p).setY(alto / 2); S.add(o); await tw(ms, t => { o.scale.set(1 - t * .7, 1, 1 - t * .7); o.material.opacity = .65 * seno(Math.min(1, t * 1.3 + .1)); }); S.remove(o); }
  // Cruces de curación que suben.
  async function cruces(p, c, n = 6, ms = 900){ const l = [...Array(n)].map((_, i) => { const o = new T.Group(), m = basic(c); add(o, caja(.13, .045, .045), m); add(o, caja(.045, .13, .045), m); o.children.forEach(x => { x.castShadow = false; }); o.a = i * 1.1; o.m = m; S.add(o); return o; });
    await tw(ms, t => l.forEach((o, i) => { const k = Math.max(0, Math.min(1, t * 1.5 - i * .08)); o.position.set(p.x + Math.cos(o.a + t * 2) * .36, .2 + k * 1.25, p.z + Math.sin(o.a + t * 2) * .36); o.m.opacity = seno(k); })); l.forEach(o => S.remove(o)); }
  const luzazo = (p, c, i = 30, ms = 300) => { chispaLuz.color.set(c); chispaLuz.position.copy(p); return tw(ms, t => { chispaLuz.intensity = i * (1 - t); }); };
  // Ir de `a` a `b` con el salto y la inclinación que diga `f(t)`.
  const lleva = (g, a, b, ms, f) => tw(ms, t => { g.position.set(a.x + (b.x - a.x) * t, ALTO, a.z + (b.z - a.z) * t); f(t); });

  // Una abejita, para el enjambre del Summoner.
  const abeja = () => { const o = new T.Group(); add(o, esf(.05), M(0xffc62e, {emissive: 0x6a4200})).scale.set(1, .9, 1.4); add(o, cil(.047, .047, .024), M(0x1d130d), 0, 0, 0, PI / 2); [-1, 1].forEach(l => add(o, esf(.045), basic(0xffffff, {opacity: .7}), l * .055, .05, 0, 0, 0, l * .5).scale.set(1.2, .2, .7)); S.add(o); return o; };
  const hojas = (p, n = 10, ms = 700) => { const l = [...Array(n)].map((_, i) => { const o = new T.Mesh(esf(.06), basic(i % 2 ? 0x7fb043 : 0xa9cf5a)); o.scale.set(1.4, .25, .7); o.a = i * 2.4; S.add(o); return o; }); return tw(ms, t => l.forEach((o, i) => { const r = .2 + su(t) * (.45 + i % 3 * .15); o.position.set(p.x + Math.cos(o.a + t * 2) * r, p.y + seno(Math.sqrt(t)) * (.5 + i % 4 * .15), p.z + Math.sin(o.a + t * 2) * r); o.rotation.set(t * 7 + i, i, t * 5); o.material.opacity = 1 - t * t; })).then(() => l.forEach(o => S.remove(o))); };
  // La lengua del sapo: de la boca a `p`, con la puntita pegajosa. Devuelve cómo estirarla y cómo guardarla.
  const lengua = g => { const m = M(0xf0708a, {roughness: .25, emissive: 0x5a1020, emissiveIntensity: .35}), l = new T.Mesh(cil(.045, .06, 1, 12), m), b = new T.Mesh(esf(.1), m), o = new T.Group(); o.add(l, b); S.add(o); g.boca.visible = true; const u = new T.Vector3(0, 1, 0);
    return {a(p){ const a = mano(g), d = p.clone().sub(a), n = Math.max(.01, d.length()); l.position.copy(a).addScaledVector(d, .5); l.quaternion.setFromUnitVectors(u, d.clone().normalize()); l.scale.set(1 - Math.min(.45, n * .14), n, 1 - Math.min(.45, n * .14)); b.position.copy(p); b.scale.set(1.25, .85, 1.25); g.boca.scale.y = .75; }, fin(){ S.remove(o); g.boca.visible = false; g.boca.scale.y = .01; }}; };
  const ANDA = {
    // Summoner: camina apoyando el bastón, y el pasto brota donde pisa.
    summoner: {async paso(g, a, b, n){ hojas(a.clone().setY(.1), 5, 600); await lleva(g, a, b, 270, t => { g.position.y = ALTO + seno(t) * .16; g.cu.rotation.z = (n % 2 ? .1 : -.1) * seno(t); g.cu.rotation.x = .1; g.arma.position.y = .48 + .16 * seno(t); g.arma.rotation.x = .3 - .6 * t; }); }},
    // Avispón: levanta vuelo y pasa por encima de todo, inclinado hacia adelante.
    avispon: {async antes(g){ await tw(200, t => { g.position.y = ALTO + .95 * su(t); g.cu.rotation.x = .3 * t; }); }, async paso(g, a, b, n){ await lleva(g, a, b, 190, t => { g.position.y = ALTO + .95 + Math.sin((n + t) * PI) * .1; g.cu.rotation.x = .3; g.cu.rotation.z = Math.sin((n + t) * PI * .9) * .28; }); }, async fin(g){ const z = g.cu.rotation.z; await tw(260, t => { g.position.y = ALTO + .95 * (1 - su(t)); g.cu.rotation.x = .3 - .55 * seno(t) - .3 * t; g.cu.rotation.z = z * (1 - t); }); polvo(g.position); }},
    // Lobo: galope estirado, casi pegado al piso.
    lobo: {async paso(g, a, b, n){ await lleva(g, a, b, 175, t => { const w = Math.sin(t * PI * 2); g.position.y = ALTO + seno(t) * .17; g.cu.rotation.x = -.2 * w; g.cu.scale.set(1 - .06 * seno(t), 1 - .08 * seno(t), 1 + .16 * seno(t)); g.patas.forEach((p, i) => { p.rotation.x = (i < 2 ? -1 : 1) * 1.05 * seno(t); }); g.cola.rotation.x = .75 - .7 * seno(t); g.arma.rotation.x = .2 * w; }); polvo(b); }, async fin(g){ g.cola.rotation.x = .75; g.patas.forEach(p => { p.rotation.x = 0; }); await tw(120, t => { g.cu.rotation.x = .16 * seno(t); }); }},
    // Sapo: se agacha, pega un salto altísimo y cae hecho un flan.
    sapo: {async paso(g, a, b, n){ await tw(120, t => { g.cu.scale.set(1 + .16 * t, 1 - .26 * t, 1 + .16 * t); }); await lleva(g, a, b, 300, t => { g.position.y = ALTO + seno(t) * .85; const k = Math.max(0, 1 - t * 2.2); g.cu.scale.set(.9 + .26 * k, 1.16 - .42 * k, .9 + .26 * k); g.cu.rotation.x = -.45 + .8 * t; }); polvo(b); onda(b, 0xa9cf5a, .5, 300); g.cu.rotation.x = 0; await tw(190, t => { const k = Math.cos(t * PI * 1.5) * (1 - t); g.cu.scale.set(1 + .22 * k, 1 - .3 * k, 1 + .22 * k); }); }},
    // Warrior: zancadas pesadas, bamboleándose con el hacha al hombro.
    warrior: {async paso(g, a, b, n){ await lleva(g, a, b, 250, t => { g.position.y = ALTO + seno(t) * .24; g.cu.rotation.z = (n % 2 ? .2 : -.2) * seno(t); g.cu.rotation.x = .12; g.arma.rotation.x = -.5 - .25 * seno(t); }); polvo(b); }},
    // Asalto: corre agachado, casi sin saltar, con las dagas para atrás.
    asalto: {async paso(g, a, b, n){ humo(a.clone().setY(.2), 0x2b2b33, 3, .16, 380, .4); await lleva(g, a, b, 125, t => { g.position.y = ALTO + seno(t) * .06; g.cu.rotation.x = .52; g.cu.rotation.z = (n % 2 ? .22 : -.22) * seno(t); g.arma.rotation.x = 1.1; }); }},
    // Tanque: pisotones; el piso tiembla.
    tanque: {async paso(g, a, b, n){ await lleva(g, a, b, 340, t => { g.position.y = ALTO + seno(t) * .15; g.cu.rotation.z = (n % 2 ? .13 : -.13) * seno(t); }); polvo(b); onda(b, 0xcdb892, .55, 300); await tw(90, t => g.cu.scale.set(1 + .08 * seno(t), 1 - .1 * seno(t), 1 + .08 * seno(t))); }},
    // Shooter: en puntas de pie, mirando para los costados, con el trabuco listo.
    shooter: {async paso(g, a, b, n){ const y = g.gira; await lleva(g, a, b, 230, t => { g.position.y = ALTO + Math.abs(Math.sin(t * PI * 2)) * .1; g.rotation.y = g.gira = y + (n % 2 ? .3 : -.3) * seno(t); g.cu.rotation.x = .1; }); g.gira = y; }},
    // Mago: no camina, flota, y va dejando chispitas.
    mago: {async antes(g){ await tw(130, t => { g.position.y = ALTO + .22 * su(t); }); }, async paso(g, a, b, n){ chispas(a.clone().setY(.25), 0xffb050, 5, 520); await lleva(g, a, b, 230, t => { g.position.y = ALTO + .22 + Math.sin((n + t) * PI) * .05; g.cu.rotation.x = .24; g.arma.rotation.x = -.2; }); }, async fin(g){ await tw(170, t => { g.position.y = ALTO + .22 * (1 - su(t)); g.cu.rotation.x = .24 * (1 - t); }); }},
    // Support: saltitos contentos, con la aureola rebotando.
    support: {async paso(g, a, b, n){ await lleva(g, a, b, 230, t => { g.position.y = ALTO + seno(t) * .4; g.cu.rotation.z = (n % 2 ? .1 : -.1) * seno(t); if(g.orbe) g.orbe.position.y = 1.1 + .17 * seno(t); g.cu.scale.y = 1 + .07 * seno(t); }); if(g.orbe) g.orbe.position.y = 1.1; }},
    // Debuffer: se desliza como un fantasma, y le gotea el caldero.
    debuffer: {async paso(g, a, b, n){ humo(a.clone().setY(.12), 0x7bd13a, 4, .15, 650, .4); await lleva(g, a, b, 250, t => { g.position.y = ALTO + .05; g.cu.rotation.z = Math.sin((n + t) * PI) * .17; g.cu.rotation.x = .16; g.cu.rotation.y = Math.sin((n + t) * PI) * .25; }); }}
  };
  // Le deja lugar al que pasa por su casilla: se corre al costado y vuelve.
  function haceLugar(i, c, a, b){
    if(['avispon'].includes(fichas[i].rol)) return; const o = fichas.find((f, j) => f && j !== i && f.casilla === c && f.visible && !f.muerto); if(!o) return;
    const q = pos(c, ALTO), d = new T.Vector3(b.z - a.z, 0, a.x - b.x).normalize().multiplyScalar(.62); tw(760, t => { const k = t < .3 ? su(t / .3) : t > .65 ? 1 - su((t - .65) / .35) : 1; if(o.casilla === c) o.position.set(q.x + d.x * k, o.position.y, q.z + d.z * k); });
  }
  // La Embestida sin blanco: toma impulso y corre derecho hasta la última casilla.
  async function cargar(i, l, rot){
    const g = fichas[i], c = l[l.length - 1]; if(!g || quieto) return andar(i, l); mirar(g, c); const a = g.position.clone(), z = pos(c, ALTO), n = a.distanceTo(z), f = frente(g), pasa = arrasa(g, rot);
    suena('hojas'); polvo(a.clone().addScaledVector(f, -.25)); await tw(190, t => { g.cu.rotation.x = .3 + .15 * seno(t); g.position.copy(a).addScaledVector(f, -.12 * seno(t)); });
    g.casilla = c; suena('vuela'); let u = 0; await tw(90 + n * 95, t => { g.position.lerpVectors(a, z, t); pasa(); g.position.y = ALTO + Math.abs(Math.sin(t * n * 5)) * .09; g.cu.rotation.x = .62; if(t - u > .22){ u = t; polvo(g.position); } });
    g.position.copy(z); polvo(z); await tw(200, t => { g.cu.rotation.x = .62 * (1 - su(t)); }); reposo(g);
  }
  // `sigue`: hasta dónde va después de juntar una cajita de paso; el que la movió ya la tiene ahí.
  async function andar(i, camino, sigue){
    if(!fichas[i]) return;   // (ya no está: jugadas que llegaron muy pegadas)
    if(sigue != null && fichas[i].casilla === sigue) return; const g = fichas[i], A1 = ANDA[g.rol] || ANDA.warrior, va = camino.indexOf(g.casilla), l = va >= 0 ? camino.slice(va + 1) : camino.slice(-1); let n = 0;   // el que la movió ya la vio caminar: al confirmar no se repite (dueño, 2026-12-27). Si pisó un cepo a mitad de camino, vuelve hasta ahí
    if(!l.length) return;
    mirar(g, l[0]); if(g.rol === 'avispon') suena('bzz', 0, .5); if(A1.antes) await A1.antes(g);
    for(const c of l){ const a = g.position.clone().setY(ALTO), b = pos(c, ALTO); mirar(g, c); haceLugar(i, c, a, b); g.casilla = c; if(g.rol === 'sapo') suena('salta', 110); await A1.paso(g, a, b, n++); if(!['avispon', 'mago', 'debuffer'].includes(g.rol)) suena(['tanque', 'sapo'].includes(g.rol) ? 'pisoton' : 'paso'); }
    if(A1.fin) await A1.fin(g);
    g.position.copy(pos(g.casilla, ALTO)); reposo(g);
  }

  // `b`: la ficha blanco · `dan(color)`: el golpe llega ahora (sacude, baja la vida) · `a0`: de dónde sale.
  const GOLPE = {
    // Sacude el panal y salen tres abejas en espiral.
    async summoner(g, b, dan){ return (CONCETRO[g.bi] || CONCETRO.espinas)(g, b, dan); },
    async abejasDelCetro(g, b, dan){ const i = fichas.indexOf(b); await tw(300, t => { g.arma.rotation.x = -.5 * su(t); g.arma.position.y = .48 + .16 * su(t); g.arma.rotation.z = Math.sin(t * PI * 6) * .12; });
      const a = mano(g).setY(1.3), z = pecho(i), l = [0, 1, 2].map(() => { const o = abeja(); o.scale.setScalar(1.5); return o; }), f = frente(g), c = new T.Vector3(f.z, 0, -f.x); tw(170, t => { g.arma.rotation.x = -.5 + 1.1 * t; }).then(() => tw(200, t => { g.arma.rotation.x = .6 * (1 - t); }));
      await tw(560, t => l.forEach((o, k) => { const u = Math.max(0, Math.min(1, t * 1.25 - k * .1)), q = o.position.clone(), r = seno(u) * .38, w = u * 9 + k * 2.1; o.visible = u > 0; o.position.lerpVectors(a, z, u).addScaledVector(c, Math.cos(w) * r); o.position.y += Math.sin(w) * r * .8; if(u < 1) o.lookAt(o.position.clone().multiplyScalar(2).sub(q)); }));
      const d = dan(0xffc62e); tw(420, t => l.forEach((o, k) => { o.position.y += .035; o.position.addScaledVector(c, (k - 1) * .03); o.scale.setScalar(1.001 - t); })).then(() => l.forEach(o => S.remove(o))); await Promise.all([d, tw(260, t => { g.arma.position.y = .64 - .16 * t; })]); },
    // Toma altura, se tira en picada, curva la panza y clava el aguijón.
    async avispon(g, b, dan){ const a0 = g.position.clone(), f = frente(g), z = a0.clone().lerp(b.position, .5), i = fichas.indexOf(b);
      await tw(330, t => { g.position.copy(a0).addScaledVector(f, -.3 * su(t)).setY(ALTO + .85 * su(t)); g.cu.rotation.x = -.35 * su(t); g.cu.rotation.z = Math.sin(t * PI * 4) * .15; }); const h = g.position.clone();
      await tw(190, t => { g.position.lerpVectors(h, z, t * t).setY(ALTO + .85 - .5 * t * t); g.cu.rotation.x = -.35 + .5 * t; g.arma.rotation.x = -1.9 * t; g.arma.position.z = -.12 + .12 * t; g.arma.position.y = -.02 - .08 * t; });
      await tw(70, t => { g.position.addScaledVector(f, .02); g.cu.rotation.x = .15 - .55 * t; }); chispas(pecho(i), 0xffe060, 10, 380); luzazo(pecho(i), 0xffd040, 16, 200); const d = dan(0xffd040); await espera(170); const q = g.position.clone();
      await Promise.all([d, tw(420, t => { g.position.lerpVectors(q, a0, su(t)).setY(q.y + (ALTO - q.y) * t + seno(t) * .55); g.cu.rotation.x = -.4 * (1 - t); g.cu.rotation.z = Math.sin(t * PI * 2) * .3; g.arma.rotation.x = -1.9 * (1 - t); g.arma.position.z = -.12 * t; g.arma.position.y = -.1 + .08 * t; })]); },
    // Se agazapa gruñendo, salta y muerde; se queda prendido, sacude la cabeza y vuelve de un brinco. Con la manada (`crit`), muerde más fuerte.
    async lobo(g, b, dan, crit){ const a0 = g.position.clone(), z = a0.clone().lerp(b.position, .45), i = fichas.indexOf(b);
      await tw(300, t => { g.cu.rotation.x = .14 * su(t); g.cu.position.y = -.07 * su(t); g.arma.rotation.x = .18 * su(t); g.cola.rotation.x = .75 + .5 * su(t); g.position.x = a0.x + Math.sin(t * 45) * .008; }); if(crit) numero(fichas.indexOf(g), '¡MANADA!', 'crit');
      await tw(170, t => { g.position.lerpVectors(a0, z, t).setY(ALTO + seno(t * .75) * .5); g.cu.rotation.x = -.42 * (1 - t * .7); g.cu.position.y = 0; g.boca.rotation.x = .75 * t; g.arma.rotation.x = -.25; g.patas.forEach((p, k) => { p.rotation.x = k < 2 ? -1.2 : .9; }); }); const y1 = g.position.y;
      await tw(60, t => { g.boca.rotation.x = .75 * (1 - t); g.arma.position.z = .26 + .08 * t; }); [-.09, .09].forEach(l => { const f = frente(g), q = pecho(i).addScaledVector(f, -.22); q.x += f.z * l; q.z -= f.x * l; rayo(q.clone().setY(1), q.clone().setY(.5), 0xffffff, 230, .025); }); chispas(pecho(i), 0xff6a4a, crit ? 16 : 8, 380); luzazo(pecho(i), 0xffb080, 5, 200);
      const d = dan(0xffb0a0); await tw(crit ? 420 : 280, t => { g.arma.rotation.z = Math.sin(t * PI * (crit ? 7 : 5)) * .4; g.cu.rotation.z = Math.sin(t * PI * (crit ? 7 : 5)) * .1; g.position.y = y1 + (ALTO + .1 - y1) * t; }); const q = g.position.clone();
      await Promise.all([d, tw(270, t => { g.position.lerpVectors(q, a0, su(t)).setY(q.y + (ALTO - q.y) * t + seno(t) * .3); g.cu.rotation.x = -.13 * (1 - t); g.arma.rotation.set(-.25 * (1 - t), 0, 0); g.patas.forEach((p, k) => { p.rotation.x = (k < 2 ? -1.2 : .9) * (1 - t); }); })]); g.cola.rotation.x = .75; polvo(a0); },
    // Lengüetazo: infla la papada y pega con la lengua.
    async sapo(g, b, dan){ const i = fichas.indexOf(b), z = pecho(i).setY(.6); await tw(260, t => { g.papada.scale.set(1.3 + .35 * su(t), .75 + .5 * su(t), .8 + .45 * su(t)); g.cu.rotation.x = -.16 * su(t); }); const l = lengua(g), a = mano(g); await tw(80, t => { l.a(a.clone().lerp(z, t)); g.cu.rotation.x = -.16 + .3 * t; g.papada.scale.set(1.3, .75, .8); }); chispas(z, 0xf0a0b0, 8, 340); onda(b.position, 0xf0a0b0, .6, 300); const d = dan(0xf0a0b0); await tw(150, t => { l.a(z.clone().lerp(mano(g), t * t)); }); l.fin(); await d; },
    // Salta con el hacha en alto y la baja de punta.
    async warrior(g, b, dan){ const a0 = g.position.clone(), z = a0.clone().lerp(b.position, .42);
      await tw(230, t => { g.arma.rotation.x = -1.9 * su(t); g.cu.rotation.x = -.25 * su(t); g.cu.scale.y = 1 - .1 * seno(t); });
      await tw(200, t => { g.position.lerpVectors(a0, z, t).setY(ALTO + seno(t * .8 + .1) * .55); g.arma.rotation.x = -1.9; });
      await tw(90, t => { g.position.y = (ALTO + .25) * (1 - t) + ALTO * t; g.arma.rotation.x = -1.9 + 3.1 * t; g.cu.rotation.x = -.25 + .75 * t; });
      polvo(b.position); onda(b.position, 0xffe0a0, .6, 300); const d = dan(0xffd080); await espera(150);
      await Promise.all([d, tw(260, t => { g.position.lerpVectors(z, a0, su(t)).setY(ALTO + seno(t) * .15); g.arma.rotation.x = 1.2 * (1 - t); g.cu.rotation.x = .5 * (1 - t); })]); },
    // Dos puñaladas cruzadas, rapidísimas, y se despega con una voltereta para atrás.
    async asalto(g, b, dan, crit){ const a0 = g.position.clone(), z = a0.clone().lerp(b.position, .5);
      await tw(110, t => { g.cu.rotation.x = .5 * t; g.cu.scale.y = 1 - .14 * t; }); humo(a0.clone().setY(.2), 0x2b2b33, 3, .16, 300, .4);
      await tw(80, t => { g.position.lerpVectors(a0, z, t); }); barrido(g, crit ? 0xffe060 : 0xd8e4ee, 150, -1.2, .8, .55, .5);
      await tw(110, t => { g.cu.rotation.y = -.9 * seno(t); g.arma.rotation.x = -1.3 * seno(t); }); barrido(g, crit ? 0xffe060 : 0xd8e4ee, 150, .8, -1.2, .4, .5); const d = dan(0xffe0a0);
      await tw(110, t => { g.cu.rotation.y = .9 * seno(t); }); g.cu.scale.y = 1;
      await Promise.all([d, tw(290, t => { g.position.lerpVectors(z, a0, t).setY(ALTO + seno(t) * .5); vuelta(g, -2 * PI * su(t)); })]); },
    // Toma envión con el escudo y empuja con todo el cuerpo.
    async tanque(g, b, dan){ const a0 = g.position.clone(), z = a0.clone().lerp(b.position, .38), q = b.position.clone(), h = q.clone().addScaledVector(frente(g), .2);
      await tw(260, t => { g.cu.rotation.y = .75 * su(t); g.cu.rotation.x = -.12 * su(t); }); await tw(110, t => { g.position.lerpVectors(a0, z, t); g.cu.rotation.y = .75 - 1.05 * t; g.arma.position.z = .34 + .3 * t; g.cu.rotation.x = .25 * t; });
      onda(b.position, 0xd8e4ee, .8, 330); luzazo(pecho(fichas.indexOf(b)), 0xfff0d0, 14, 200); const d = dan(0xffffff); tw(320, t => { b.position.x = q.x + (h.x - q.x) * seno(t); b.position.z = q.z + (h.z - q.z) * seno(t); });
      await espera(130); await Promise.all([d, tw(300, t => { g.position.lerpVectors(z, a0, su(t)); g.cu.rotation.y = -.3 * (1 - t); g.arma.position.z = .64 - .3 * t; g.cu.rotation.x = .25 * (1 - t); })]); },
    // Apunta, fogonazo, humo y la patada del trabuco.
    async shooter(g, b, dan){ const a0 = g.position.clone(), f = frente(g), i = fichas.indexOf(b); await tw(260, t => { g.arma.position.y = .5 + .14 * su(t); g.cu.rotation.x = .1 * t; }); await espera(90);
      const boca = mano(g).addScaledVector(f, .6); luzazo(boca, 0xffc060, 26, 180); humo(boca, 0xe8e0d0, 5, .16, 650, .55); chispas(boca, 0xffd060, 6, 220); rayo(boca, pecho(i), 0xfff0a0, 170, .03);
      tw(300, t => { const k = seno(Math.sqrt(t)); g.position.copy(a0).addScaledVector(f, -.16 * k); g.cu.rotation.x = -.28 * k; g.arma.rotation.x = -.45 * k; }); await espera(60); await dan(0xfff0a0); await tw(140, t => { g.arma.position.y = .64 - .14 * t; }); },
    // Revolea el bastón y descarga un rayo quebrado.
    async mago(g, b, dan, _c, x){ const i = fichas.indexOf(b); await tw(330, t => { g.arma.rotation.z = -2 * PI * su(t); g.position.y = ALTO + .16 * su(t); }); g.arma.rotation.z = 0;
      const a = mano(g).setY(1.3), z = pecho(i); let p = a; luzazo(z, 0xff9040, 22, 300); for(let k = 1; k <= 5; k++){ const q = a.clone().lerp(z, k / 5); if(k < 5) q.add(new T.Vector3((k % 2 ? .16 : -.16), (k % 2 ? -.1 : .12), (k % 2 ? -.12 : .1))); rayo(p, q, k % 2 ? 0xffb050 : 0xfff0c0, 280, .035); p = q; }
      (x && x.ob || []).filter(o => o.i !== i && fichas[o.i]).forEach(o => { const w = pecho(o.i), m = z.clone().lerp(w, .5).add(new T.Vector3(.1, .16, -.08)); setTimeout(() => { rayo(z, m, 0xfff0c0, 260, .024); rayo(m, w, 0xffb050, 260, .024); chispas(w, 0xffc060, 8, 320); }, 120); });   // ⚡ la chispa salta al de al lado
      tw(200, t => { g.arma.rotation.x = .5 * seno(t); }); await dan(0xff9040); await tw(200, t => { g.position.y = ALTO + .16 * (1 - t); }); },
    // Levanta el cetro y al rival le cae un haz de luz del cielo.
    async support(g, b, dan){ await tw(280, t => { g.arma.position.y = .46 + .3 * su(t); g.cu.scale.y = 1 + .06 * su(t); if(g.orbe) g.orbe.scale.setScalar(1 + .5 * su(t)); });
      columna(b.position, 0xffe890, 520); luzazo(b.position.clone().setY(1.2), 0xffe890, 24, 420); await espera(130); onda(b.position, 0xffe890, .7, 380); await dan(0xffe890);
      await tw(180, t => { g.arma.position.y = .76 - .3 * t; g.cu.scale.y = 1.06 - .06 * t; if(g.orbe) g.orbe.scale.setScalar(1.5 - .5 * t); }); },
    // Saca un frasco del caldero, lo tira girando y revienta en una nube verde.
    async debuffer(g, b, dan){ const i = fichas.indexOf(b); // La calavera abre la boca y escupe la maldición; al llegar, la cierra de golpe.
      await tw(260, t => { g.arma.position.z = .37 + .07 * su(t); g.arma.position.y = .5 + .1 * su(t); g.cu.rotation.x = -.12 * su(t); g.boca.rotation.x = .75 * su(t); }); luzazo(mano(g), 0x8dff20, 10, 260);
      const o = new T.Group(); add(o, esf(.1), M(0x8dff20, {emissive: 0x6fd010, emissiveIntensity: 1})); [[.1, .06], [.17, .04]].forEach(([z, r]) => add(o, esf(r), M(0xb6ff4a, {emissive: 0x8dff20, emissiveIntensity: .8}), 0, 0, -z)); o.rotation.y = g.gira; S.add(o); const a = mano(g).addScaledVector(frente(g), .2), z = pecho(i); await tw(400, t => { o.position.lerpVectors(a, z, t); o.position.y += seno(t) * .3; }); S.remove(o); tw(110, t => { g.boca.rotation.x = .75 * (1 - t); }).then(() => tw(200, t => { g.arma.position.z = .44 - .07 * t; g.arma.position.y = .6 - .1 * t; g.cu.rotation.x = -.12 * (1 - t); }));
      humo(z.setY(.45), 0x8dff20, 8, .34, 750, .5); await dan(0x8dff20); }
  };
  const HABE = {
    // Aúlla la luna: el Summoner golpea el piso y el lobo sale corriendo de un remolino de hojas, frena y aúlla.
    async invocarLobo(g, x){ const v = fichas[x.n], z = v.position.clone(), f = frente(v), a = z.clone().addScaledVector(f, -.55); v.visible = false; v.et.hidden = true; mirar(g, v.casilla); await espera(150);
      await tw(300, t => { g.arma.position.y = .48 + .4 * su(t); g.cu.rotation.x = -.18 * su(t); }); await tw(90, t => { g.arma.position.y = .88 - .44 * t; g.cu.rotation.x = -.18 + .3 * t; }); onda(g.position, 0x9fc4ff, 1.2, 520); luzazo(z.clone().setY(1), 0x9fc4ff, 10, 700);
      hojas(z.clone().setY(.2), 22, 900); hojas(z.clone().setY(.7), 16, 900); await espera(380); humo(z.clone().setY(.45), 0x9fc4ff, 9, .4, 560, .6); v.visible = true; v.et.hidden = false;
      await tw(260, t => { v.scale.setScalar(.35 + .65 * su(t)); v.position.lerpVectors(a, z, su(t)).setY(ALTO + seno(t) * .55); v.cu.rotation.x = -.35 + .5 * t; v.patas.forEach((p, k) => { p.rotation.x = (k < 2 ? -1 : 1) * (1 - t); }); }); polvo(z); tw(260, t => { g.arma.position.y = .44 + .04 * t; g.cu.rotation.x = .12 * (1 - t); });
      await tw(200, t => { v.cu.rotation.x = .15 * (1 - t); v.arma.rotation.x = -1.05 * su(t); v.arma.position.y = .8 + .06 * su(t); v.boca.rotation.x = .5 * su(t); }); numero(x.n, '¡AUUUU!', 'crit'); for(let k = 0; k < 2; k++){ onda(z, 0x9fc4ff, 1 + k * .5, 520); await tw(260, t => { v.arma.rotation.x = -1.05 - .08 * Math.sin(t * PI * 4); v.cu.rotation.x = -.08 * seno(t); }); } await tw(200, t => { v.arma.rotation.x = -1.05 * (1 - su(t)); v.boca.rotation.x = .5 * (1 - t); }); reposo(v); },
    // Se hace un charquito, salen burbujas y el sapo salta de adentro.
    async invocarSapo(g, x){ const v = fichas[x.n], z = v.position.clone(); v.visible = false; v.et.hidden = true; mirar(g, v.casilla); await espera(150);
      await tw(300, t => { g.arma.position.y = .48 + .4 * su(t); g.cu.rotation.x = -.18 * su(t); }); await tw(90, t => { g.arma.position.y = .88 - .44 * t; g.cu.rotation.x = -.18 + .3 * t; }); onda(g.position, 0x8fd06a, 1.2, 520); tw(300, t => { g.arma.position.y = .44 + .04 * t; g.cu.rotation.x = .12 * (1 - t); });
      const c = new T.Mesh(new T.CircleGeometry(.44, 40), M(0x4fa8a0, {roughness: .08, metalness: .25, transparent: true})); c.rotation.x = -PI / 2; c.position.copy(z).setY(ALTO + .05); S.add(c); const bu = [...Array(9)].map((_, i) => { const o = new T.Mesh(esf(.05 + i % 3 * .02), basic(0xbff0e0, {opacity: .8})); S.add(o); return o; });
      await tw(620, t => { c.scale.setScalar(.01 + su(t * 1.6)); bu.forEach((o, i) => { const u = (t * 2.2 + i * .31) % 1, a = i * 2.4; o.visible = t > .15; o.position.set(z.x + Math.cos(a) * .25, ALTO + u * .34, z.z + Math.sin(a) * .25); o.scale.setScalar(.4 + u); }); }); bu.forEach(o => S.remove(o)); chispas(z.clone().setY(.4), 0x9fe8dc, 24, 620); onda(z, 0x9fe8dc, 1.2, 480); luzazo(z.clone().setY(.8), 0x8fd06a, 10, 420); v.visible = true; v.et.hidden = false; const y0 = v.gira;
      await tw(480, t => { v.scale.setScalar(.4 + .6 * su(t * 2)); v.position.y = ALTO + seno(t) * 1.15; v.rotation.y = v.gira = y0 + (1 - su(t)) * 2 * PI; v.cu.scale.set(.9, 1.15, .9); }); v.gira = y0; polvo(z); numero(x.n, '¡CROAC!', 'crit');
      await Promise.all([tw(360, t => { const k = Math.cos(t * PI * 3) * (1 - t); v.cu.scale.set(1 + .25 * k, 1 - .34 * k, 1 + .25 * k); }), tw(520, t => { v.papada.scale.set(1.3 + .45 * seno(t), .75 + .65 * seno(t), .8 + .6 * seno(t)); c.material.opacity = 1 - t; })]); S.remove(c); reposo(v); },
    // La lengua: agarra y arrastra al rival hasta `x.trae`.
    async lengua(g, x, dan, b){ const a0 = b.position.clone(), fin = pos(x.trae, ALTO); await tw(330, t => { g.papada.scale.set(1.3 + .45 * su(t), .75 + .65 * su(t), .8 + .6 * su(t)); g.cu.rotation.x = -.2 * su(t); g.cu.scale.set(1 + .08 * t, 1 - .1 * t, 1 + .08 * t); });
      const l = lengua(g), a = mano(g), z = pecho(x.b).setY(.6); await tw(130, t => { l.a(a.clone().lerp(z, t)); g.cu.rotation.x = -.2 + .38 * t; g.papada.scale.set(1.3, .75, .8); }); chispas(z, 0xf0a0b0, 12, 380); onda(b.position, 0xf0a0b0, .8, 360); numero(x.b, '¡SLURP!', 'crit'); const d = dan(0xf0a0b0);
      await tw(300, t => { b.cu.rotation.z = Math.sin(t * PI * 5) * .13; b.cu.scale.set(1 - .08 * t, 1 + .1 * t, 1 - .08 * t); l.a(z.clone().addScaledVector(frente(g), Math.sin(t * PI * 5) * .04)); g.cu.rotation.x = .18 - .3 * t; });
      b.casilla = x.trae; let u = 0; await tw(430, t => { const k = t * t; b.position.lerpVectors(a0, fin, k).setY(ALTO + seno(t) * .22); b.cu.rotation.x = .35 * seno(t); l.a(b.position.clone().setY(b.position.y + .45)); g.cu.rotation.x = -.12 - .16 * seno(t); if(t - u > .2){ u = t; polvo(b.position); } }); polvo(fin); const q = b.position.clone().setY(.6);
      await Promise.all([d, tw(150, t => { l.a(q.clone().lerp(mano(g), t)); }), tw(260, t => { const k = Math.cos(t * PI * 2.5) * (1 - t); b.cu.rotation.set(0, 0, .2 * k); b.cu.scale.set(1 + .12 * k, 1 - .15 * k, 1 + .12 * k); g.cu.rotation.x = -.12 * (1 - t); })]); l.fin(); reposo(b); await tw(200, t => { g.papada.scale.set(1.3 + .25 * seno(t), .75 + .3 * seno(t), .8 + .25 * seno(t)); }); },
    // Golpea el piso con el bastón, el enjambre sale del panal, se junta en una bola y nace el avispón. `x.n`: la ficha nueva.
    async invocar(g, x){ const v = fichas[x.n], z = v.position.clone(), y0 = v.gira; v.visible = false; v.et.hidden = true; mirar(g, v.casilla); await espera(150);
      await tw(300, t => { g.arma.position.y = .48 + .4 * su(t); g.cu.rotation.x = -.18 * su(t); g.position.y = ALTO + .12 * su(t); }); await tw(90, t => { g.arma.position.y = .88 - .44 * t; g.cu.rotation.x = -.18 + .3 * t; g.position.y = ALTO + .12 * (1 - t); });
      onda(g.position, 0xffc030, 1.2, 520); hojas(g.position.clone().setY(.15), 12); const a = mano(g).setY(1.25), c = z.clone().setY(.75), l = [...Array(26)].map(() => { const o = abeja(); o.scale.setScalar(1.7); return o; }); luzazo(a, 0xffb030, 34, 500); tw(300, t => { g.arma.rotation.z = Math.sin(t * PI * 5) * .14 * (1 - t); });
      await tw(1150, t => { l.forEach((o, k) => { const u = su(Math.max(0, Math.min(1, t * 1.9 - k * .03))), w = t * 13 + k * 2.4, r = (.12 + .62 * seno(u)) * (1 - .8 * su((t - .55) / .45)) + .05, q = o.position.clone(); o.visible = u > .01; o.position.lerpVectors(a, c, u); o.position.x += Math.cos(w) * r; o.position.z += Math.sin(w) * r; o.position.y += Math.sin(w * .7 + k) * r * .7; o.lookAt(o.position.clone().multiplyScalar(2).sub(q)); }); chispaLuz.color.set(0xffb030); chispaLuz.position.copy(c); chispaLuz.intensity = 22 * t; });
      l.forEach(o => S.remove(o)); luzazo(c, 0xffd060, 60, 420); humo(c, 0xffd060, 9, .42, 520, .7); onda(z, 0xffc030, 1.3, 480); chispas(c, 0xffc030, 22, 700); numero(x.n, '¡BZZZ!', 'crit'); v.visible = true; v.et.hidden = false;
      await Promise.all([tw(620, t => { const k = 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2); v.scale.setScalar(Math.max(.01, k)); v.rotation.y = v.gira = y0 + (1 - su(t)) * 9; v.position.y = ALTO + .5 * seno(t); }), tw(420, t => { g.arma.position.y = .44 + .04 * t; g.cu.rotation.x = .12 * (1 - t); })]); v.gira = y0; v.scale.setScalar(1); reposo(v); },
    // Tira una semilla, brota y la nuez salta de abajo de la tierra. `x.n`: la ficha nueva.
    async wallnut(g, x){ const v = fichas[x.n], z = v.position.clone(); v.visible = false; v.et.hidden = true; mirar(g, v.casilla); await espera(170); await tw(240, t => { g.cu.rotation.y = .7 * su(t); g.cu.rotation.x = -.1 * t; }); tw(140, t => { g.cu.rotation.y = .7 - 1.2 * t; g.cu.rotation.x = -.1 + .3 * t; }).then(() => tw(220, t => { g.cu.rotation.y = -.5 * (1 - t); g.cu.rotation.x = .2 * (1 - t); }));
      const o = new T.Group(); add(o, esf(.09), M(0x9a6530)).scale.y = 1.25; add(o, esf(.06), basic(0x8fc04c), 0, .13, 0).scale.set(1.3, .3, .6); S.add(o); const a = g.position.clone().setY(.8); await tw(460, t => { o.position.lerpVectors(a, z.clone().setY(.12), t); o.position.y += seno(t) * 1.1; o.rotation.set(t * 11, 0, t * 5); }); polvo(z); S.remove(o);
      const b = new T.Group(); S.add(b); b.position.copy(z); add(b, cil(.025, .04, .5, 8), M(0x6f9a3c), 0, .25, 0); [-1, 1].forEach(s => add(b, esf(.13), M(0x8fc04c), s * .14, .5, 0, 0, 0, s * .5).scale.set(1.2, .22, .6)); await tw(330, t => { b.scale.setScalar(.01 + su(t)); b.rotation.y = t * 4; }); await tw(260, t => { b.position.x = z.x + Math.sin(t * 60) * .035 * t; b.scale.set(1 + .2 * t, 1 - .5 * t, 1 + .2 * t); }); S.remove(b);
      onda(z, 0xcdb892, 1, 420); onda(z, 0xff5a3a, 2.4, 700); humo(z.clone().setY(.2), 0xb89868, 8, .42, 650, .6); hojas(z.clone().setY(.2), 12); v.visible = true; v.et.hidden = false; numero(x.n, '¡GRRR!', 'crit'); if(x.pv) x.pv.forEach(i => { numero(i, '😡', 'crit'); mirar(fichas[i], v.casilla); });
      await tw(300, t => { v.position.y = ALTO - .9 * (1 - t) + seno(t) * .75; v.cu.scale.set(.8 + .2 * t, 1.25 - .25 * t, .8 + .2 * t); }); polvo(z); await tw(330, t => { const k = Math.sin(t * PI * 3) * (1 - t); v.cu.scale.set(1 + .17 * k, 1 - .22 * k, 1 + .17 * k); }); },
    // Pegar fuerte: se agacha, junta fuerza, pega un salto y baja el hacha con todo; el piso tiembla.
    async fuerte(g, x, dan, b){ const a0 = g.position.clone(), z = a0.clone().lerp(b.position, .5), f = frente(g);
      await tw(300, t => { g.arma.rotation.x = -2.3 * su(t); g.cu.rotation.x = -.35 * su(t); g.cu.scale.y = 1 - .2 * su(t); }); chispas(mano(g).setY(1.1), 0xffd070, 8, 300);
      await tw(260, t => { g.position.lerpVectors(a0, z, t).setY(ALTO + seno(t * .85 + .1) * .95); g.cu.scale.y = .8 + .3 * t; });
      await tw(100, t => { g.arma.rotation.x = -2.3 + 3.5 * t; g.cu.rotation.x = -.35 + .85 * t; g.position.y = ALTO + .43 * (1 - t); });
      onda(b.position, 0xffb040, 1.5, 520); onda(b.position, 0xfff0c0, .8, 320); luzazo(pecho(x.b), 0xffa030, 50, 320); chispas(pecho(x.b), 0xffc050, 26, 620); polvo(z); polvo(b.position);
      const q = b.position.clone(); tw(300, t => { if(!b.muerto) b.position.copy(q).addScaledVector(f, .16 * seno(t)); }); await Promise.all([dan(), espera(260)]);
      await tw(280, t => { g.position.lerpVectors(z, a0, su(t)); g.arma.rotation.x = 1.2 * (1 - t); g.cu.rotation.x = .5 * (1 - t); g.cu.scale.y = 1.1 - .1 * t; }); },
    // Rasca el piso como un toro, baja los cuernos y sale disparado.
    async embestida(g, x, dan, b, vida){ const pasa = arrasa(g, x.rot), a = g.position.clone(), z = pos(x.fin, ALTO), n = a.distanceTo(z), f = frente(g), q = b.position.clone();
      for(let k = 0; k < 2; k++){ polvo(a.clone().addScaledVector(f, -.25)); await tw(170, t => { g.cu.rotation.x = .3 + .15 * seno(t); g.position.copy(a).addScaledVector(f, -.12 * seno(t)); }); }
      g.casilla = x.fin; let u = 0; await tw(90 + n * 95, t => { g.position.lerpVectors(a, z, t * t); pasa(); g.position.y = ALTO + Math.abs(Math.sin(t * n * 5)) * .09; g.cu.rotation.x = .62; if(t - u > .22){ u = t; polvo(g.position); } });
      onda(b.position, 0xffd080, 1.1, 380); luzazo(pecho(x.b), 0xffd080, 24, 220); chispas(pecho(x.b), 0xffd080, 14, 480); const freno = tw(260, t => { g.cu.rotation.x = .62 * (1 - su(t)); });
      if(x.emp == null && x.cho == null){ const d = dan(); tw(380, t => { b.position.copy(q).addScaledVector(f, .28 * seno(t)).setY(ALTO + .22 * seno(t)); }); return void await Promise.all([d, freno]); }
      // El empujón: sale despedido hacia atrás y, si da contra algo, rebota (dueño, 2026-12-31). El golpe duele en el impacto; el choque, al chocar.
      const e = x.emp != null ? pos(x.emp, ALTO) : q.clone(), l = q.distanceTo(e), da = (k, o) => ({...o, d: k ? o.g || 0 : o.d - (o.g || 0), m: k ? o.m : false}), uno = x.ob.filter(o => o.i === x.b), va = l2 => Promise.all(l2.map(o => recibe(o, vida, undefined))); const pri = va(x.cho == null ? uno : uno.map(o => da(0, o)));
      if(x.emp != null) b.casilla = x.emp; let w = 0; await tw(130 + l * 130, t => { const k = 1 - (1 - t) * (1 - t); b.position.lerpVectors(q, e, k).setY(ALTO + .16 * seno(t)); b.cu.rotation.x = -.38 * seno(Math.min(1, t * 1.1)); if(t - w > .2){ w = t; polvo(b.position); } }); polvo(e);
      if(x.cho == null) return void await Promise.all([pri, freno]);
      const h = x.cho >= 0 ? fichas[x.cho] : null, u2 = e.clone().addScaledVector(f, h ? .5 : .62); await tw(90, t => { b.position.lerpVectors(e, u2, t); }); suena('pum'); onda(u2, 0xffffff, .9, 340); chispas(u2.clone().setY(.6), 0xffe0a0, 14, 420); numero(x.b, '¡PUM!', 'crit');
      if(h){ const h0 = h.position.clone(); tw(340, t => { if(!h.muerto) h.position.copy(h0).addScaledVector(f, .2 * seno(t)); }); }
      await Promise.all([pri, freno, tw(200, t => { b.position.lerpVectors(u2, e, su(t)); }), va(x.ob.filter(o => o.i !== x.b || !o.ojo).map(o => o.i === x.b ? da(1, o) : o))]); },
    // Revienta una bomba de humo a los pies y desaparece adentro.
    async sigilo(g){ await tw(170, t => { g.cu.scale.set(1 + .1 * t, 1 - .22 * t, 1 + .1 * t); g.arma.rotation.x = -1.2 * t; }); humo(g.position.clone().setY(.25), 0x4a4654, 12, .5, 950, .75); await espera(120); await tw(450, t => { g.cu.rotation.y = 2 * PI * su(t); velo(g, 1 - .66 * t); g.cu.scale.set(1.1 - .1 * t, .78 + .22 * t, 1.1 - .1 * t); g.arma.rotation.x = -1.2 * (1 - t); }); },
    // Le salta por encima, lo apuñala por la espalda y vuelve.
    async daga(g, x, dan, b){ const a = g.position.clone(), f = frente(g), z = b.position.clone().addScaledVector(f, .5), y0 = g.gira; await tw(130, t => { g.cu.scale.y = 1 - .18 * t; });
      await tw(330, t => { g.position.lerpVectors(a, z, t).setY(ALTO + seno(t) * 1.25); vuelta(g, 2 * PI * su(t)); }); g.rotation.y = g.gira = y0 + PI; reposo(g);
      await tw(110, t => { g.arma.rotation.x = -1.2 * seno(t); g.cu.rotation.x = .5 * seno(t); }); humo(pecho(x.b), 0x8dff20, 7, .26, 800, .5); numero(x.b, '🐍'); if(!(x.ob[0] || {}).ojo) b.ven.visible = true; const d = dan(0x8dff20); await espera(170);
      await Promise.all([d, tw(310, t => { g.position.lerpVectors(z, a, t).setY(ALTO + seno(t) * 1.05); vuelta(g, 2 * PI * su(t)); })]); g.gira = y0; },
    // Golpea el escudo tres veces, se agranda y los llama.
    async provocar(g, x){ for(let k = 0; k < 3; k++){ await tw(170, t => { g.arma.position.z = .34 + .16 * seno(t); g.cu.rotation.x = -.18 * seno(t); g.cu.scale.setScalar(1 + .05 * k + .05 * seno(t)); g.position.y = ALTO + .06 * seno(t); }); onda(g.position, k % 2 ? 0xff8a4a : 0xff4a3a, 1 + k * .75, 520); }
      numero(x.p, '¡VENGAN!', 'crit'); luzazo(g.position.clone().setY(1), 0xff4a3a, 26, 500); x.ob.forEach(o => { numero(o.i, '😡'); const f = fichas[o.i]; mirar(f, g.casilla); tw(420, t => { f.position.y = ALTO + Math.abs(Math.sin(t * PI * 2)) * .14; }); }); await tw(420, t => { g.cu.scale.setScalar(1.1 - .1 * t); g.cu.rotation.z = Math.sin(t * PI * 6) * .05 * (1 - t); }); },
    // Clava el escudo en el piso y se levanta la burbuja sobre los suyos.
    async escudo(g, x){ await tw(240, t => { g.arma.position.y = .48 + .45 * su(t); g.cu.rotation.x = -.15 * t; }); await tw(90, t => { g.arma.position.y = .93 - .62 * t; g.cu.rotation.x = -.15 + .35 * t; }); polvo(g.position.clone().addScaledVector(frente(g), .35)); onda(g.position, 0x8fd0ff, 1.5, 650); luzazo(g.position.clone().setY(1), 0x8fd0ff, 24, 500);
      x.ob.forEach(o => { const f = fichas[o.i]; f.burbuja.scale.setScalar(1); parpadea(f, true); if(o.i !== x.p) chispas(pecho(o.i), 0x8fd0ff, 8, 500, true); }); await espera(380); await tw(260, t => { g.arma.position.y = .31 + .17 * t; g.cu.rotation.x = .2 * (1 - t); }); },
    // Rodilla en tierra, junta energía en la boca del trabuco y tira.
    async tiro(g, x, dan, b){ const a0 = g.position.clone(), f = frente(g); await tw(220, t => { g.cu.scale.y = 1 - .15 * su(t); g.arma.position.y = .5 + .12 * t; }); const boca = mano(g).addScaledVector(f, .62), o = new T.Mesh(esf(.12), basic(0xffe060)); o.position.copy(boca); S.add(o);
      const l = [...Array(12)].map((_, i) => { const q = new T.Mesh(esf(.035), basic(0xfff0a0)), n = i * 2.4; q.v = new T.Vector3(Math.cos(n) * .7, Math.sin(n * 1.7) * .5, Math.sin(n) * .7); S.add(q); return q; }); chispaLuz.color.set(0xffd060); chispaLuz.position.copy(boca);
      await tw(620, t => { o.scale.setScalar(.2 + t * 1.1 + Math.sin(t * 50) * .08); chispaLuz.intensity = 14 * t; l.forEach((q, i) => { const k = (t * 2 + i / 12) % 1; q.position.copy(boca).addScaledVector(q.v, 1 - k); q.material.opacity = k; }); g.cu.position.x = Math.sin(t * 60) * .008 * t; }); S.remove(o); l.forEach(q => S.remove(q));
      rayo(boca, pecho(x.b), 0xffe060, 380, .12); rayo(boca, pecho(x.b), 0xffffff, 300, .05); luzazo(boca, 0xffe060, 45, 300); humo(boca, 0xe8e0d0, 8, .26, 850, .6); onda(b.position, 0xffe060, .9, 420); chispas(pecho(x.b), 0xffe060, 18, 560);
      const d = dan(0xffe060); await Promise.all([d, tw(480, t => { const k = seno(Math.sqrt(t)); g.position.copy(a0).addScaledVector(f, -.34 * k); g.cu.rotation.x = -.45 * k; g.arma.rotation.x = -.6 * k; g.cu.scale.y = .85 + .15 * t; })]); },
    // El orbe crece sobre el bastón, sale en arco y explota.
    async bola(g, x, dan){ const o = new T.Mesh(esf(.2), basic(0xff9a30)), c = new T.Mesh(esf(.12), basic(0xfff0b0)); o.add(c); S.add(o); chispaLuz.color.set(0xff7a20); const a = g.position.clone().setY(1.75);
      await tw(560, t => { g.arma.position.y = .5 + .22 * su(t); g.position.y = ALTO + .14 * su(t); o.position.copy(a); o.scale.setScalar(.1 + su(t) + Math.sin(t * 40) * .05); chispaLuz.position.copy(o.position); chispaLuz.intensity = 18 * t; });
      tw(180, t => { g.arma.rotation.x = .75 * seno(t); }); const z = pos(x.c, .4), piso = pos(x.c, ALTO); let u = 0; await tw(470, t => { o.position.lerpVectors(a, z, t); o.position.y += seno(t) * .9; chispaLuz.position.copy(o.position); if(t - u > .14){ u = t; humo(o.position.clone(), 0xff8a30, 2, .12, 380, .6); } }); S.remove(o);
      luzazo(z, 0xff7a20, 60, 550); onda(piso, 0xff7a20, 1.5, 560); (x.zona || []).slice(1).forEach(c => humo(pos(c, .25), 0xff8a30, 2, .3, 600, .5)); onda(piso, 0xffd060, 1, 420); humo(z, 0xff6a20, 9, .62, 650, .7); humo(z, 0x3a2a22, 7, .6, 1100, .45); chispas(z, 0xffa030, 26, 800); if(x.br) suelo([...sueloHay(), ...x.br.map(c => ({c, t: 'brasa'}))]); await Promise.all([dan(0xff7a20), quemar(x.rot), quemaCajas(x.cj)]); await tw(180, t => { g.arma.position.y = .72 - .22 * t; g.position.y = ALTO + .14 * (1 - t); }); },
    // Levanta el cetro, la aureola se abre y al aliado le suben cruces.
    async curar(g, x, dan){ await tw(260, t => { g.arma.position.y = .46 + .3 * su(t); g.position.y = ALTO + .16 * su(t); if(g.orbe) g.orbe.scale.setScalar(1 + .9 * su(t)); }); x.ob.forEach(o => { const f = fichas[o.i]; onda(f.position, 0x7dff9a, .9, 800); columna(f.position, 0x7dff9a, 800, .42, 2); cruces(f.position, 0xa8ffb8); luzazo(f.position.clone().setY(1), 0x7dff9a, 20, 800); tw(700, t => { f.cu.scale.setScalar(1 + .08 * seno(t)); }); }); await espera(350); x.ob.forEach(o => { if(o.sana){ const f = fichas[o.i]; f.raices.visible = f.mal.visible = f.ven.visible = f.avi.visible = false; } }); await dan(); await espera(350);
      await tw(220, t => { g.arma.position.y = .76 - .3 * t; g.position.y = ALTO + .16 * (1 - t); if(g.orbe) g.orbe.scale.setScalar(1.9 - .9 * t); }); },
    // Le sopla un impulso: flechas doradas que suben y el aliado salta en el lugar.
    async envion(g, x, dan, b){ await tw(180, t => { g.cu.rotation.x = -.3 * su(t); }); tw(200, t => { g.cu.rotation.x = -.3 + .6 * t; }).then(() => tw(200, t => { g.cu.rotation.x = .3 * (1 - t); })); await vuela(pecho(x.p), pecho(x.b), 0xffe060, {arco: .5, ms: 300, tam: .12, luz: true}); numero(x.b, '¡OTRA VEZ!', 'crit');
      const l = [0, 1, 2].map(() => { const o = new T.Mesh(new T.TorusGeometry(.42, .05, 4, 3), basic(0xffe060)); o.rotation.x = PI / 2; S.add(o); return o; }); await tw(850, t => { l.forEach((o, i) => { const k = Math.max(0, Math.min(1, t * 1.6 - i * .22)); o.position.copy(b.position).setY(.12 + k * 1.3); o.rotation.z = k * 5; o.material.opacity = seno(k); }); b.position.y = ALTO + Math.abs(Math.sin(t * PI * 3)) * .24; b.cu.rotation.y = 2 * PI * su(t); }); l.forEach(o => S.remove(o)); reposo(b); },
    // Vuelca el caldero: las raíces corren por el piso hasta el rival y lo agarran.
    async raices(g, x, dan, b){ await tw(260, t => { g.arma.rotation.x = .7 * su(t); g.cu.rotation.x = .2 * t; g.boca.rotation.x = .75 * su(t); }); const a = g.position.clone(), n = Math.max(4, Math.round(a.distanceTo(b.position) * 4)), l = [];
      for(let k = 1; k < n; k++){ const p = a.clone().lerp(b.position, k / n), o = add(S, cono(.05, .32), M(k % 2 ? 0x4f8f35 : 0x6fae3a), p.x + (k % 2 ? .07 : -.07), 0, p.z, (k % 2 ? .35 : -.35), 0, (k % 3 - 1) * .4); l.push(o); tw(160, t => { o.scale.setScalar(su(t) + .01); o.position.y = .2 * su(t); }); await espera(42); }
      b.raices.visible = true; tw(320, t => { b.raices.scale.set(1.3 - .3 * t, su(t) + .01, 1.3 - .3 * t); }); humo(b.position.clone().setY(.2), 0x6fae3a, 6, .28, 600, .45); await dan(0x6fc04a); await tw(280, t => { l.forEach(o => o.scale.setScalar(1.01 - t)); g.arma.rotation.x = .7 * (1 - t); g.boca.rotation.x = .75 * (1 - t); g.cu.rotation.x = .2 * (1 - t); }); l.forEach(o => S.remove(o)); },
    // La calavera suelta su sombra: una calaverita violeta que vuela, crece encima del rival y se le mete adentro. Después le queda dando vueltas (`g.mal`).
    async maldicion(g, x, dan, b){ await tw(260, t => { g.cu.rotation.y = 2 * PI * su(t); g.position.y = ALTO + .1 * seno(t); g.boca.rotation.x = .75 * su(t); }); const o = new T.Group(), m = basic(0xb080ff); S.add(o); calavera(o, m, 1.5); const a = pecho(x.p).setY(.9), z = b.position.clone().setY(1.75); o.rotation.y = Math.atan2(cam.position.x - z.x, cam.position.z - z.z);
      let h = 0; await tw(520, t => { o.position.lerpVectors(a, z, su(t)); o.position.y += .25 * seno(t); o.scale.setScalar(.35 + 1.25 * t); if(t - h > .12){ h = t; humo(o.position.clone(), 0x7a4fc0, 2, .16, 420, .4); } }); tw(90, t => { g.boca.rotation.x = .75 * (1 - t); }); await tw(220, t => { o.scale.setScalar(1.6 + .35 * seno(t)); });
      await tw(200, t => { o.position.y = 1.75 - .85 * t * t; o.scale.setScalar(1.6 * (1 - .6 * t)); }); S.remove(o); b.mal.visible = true; luzazo(b.position.clone().setY(.8), 0xb080ff, 18, 420); humo(b.position.clone().setY(.5), 0x8a5cd6, 8, .3, 650, .5); await dan(0xb080ff); await espera(200); numero(x.b, '🐈‍⬛', 'aj-gato'); }
  };
  // El ataque del Summoner cuando va con el lobo o con el sapo (con el avispón, las abejas de siempre).
  const CONCETRO = {
    avispon: (g, b, dan) => GOLPE.abejasDelCetro(g, b, dan),
    // Sin bicho: levanta el cetro, brilla la semilla y salen tres espinas derecho al rival.
    async espinas(g, b, dan){ const i = fichas.indexOf(b), z = pecho(i); await tw(260, t => { g.arma.rotation.x = -.45 * su(t); g.arma.position.y = .48 + .14 * su(t); }); const a = mano(g).setY(1.35), f = frente(g), c = new T.Vector3(f.z, 0, -f.x); luzazo(a, 0x8fe060, 14, 300);
      const l = [-1, 0, 1].map(k => { const o = new T.Group(); add(o, cono(.06, .46, 6), new T.MeshStandardMaterial({color: 0x4a7a2a, emissive: 0x6fd040, emissiveIntensity: 1.1}), 0, 0, 0, PI / 2); o.k = k; o.visible = false; S.add(o); return o; }); tw(150, t => { g.arma.rotation.x = -.45 + 1.05 * t; }).then(() => tw(200, t => { g.arma.rotation.x = .6 * (1 - t); }));
      await tw(300, t => l.forEach(o => { const u = Math.max(0, Math.min(1, t * 1.3 - (o.k + 1) * .12)); o.visible = u > 0 && u < 1; o.position.lerpVectors(a, z, u).addScaledVector(c, o.k * .22 * seno(u)); o.position.y += seno(u) * .12; o.lookAt(z); }));
      l.forEach(o => S.remove(o)); chispas(z, 0x9be86a, 14, 380); await Promise.all([dan(0x8fe060), tw(220, t => { g.arma.position.y = .62 - .14 * t; })]); },
    // Aúlla el cetro, y alrededor del rival aparecen unas fauces de espíritu que se cierran.
    async lobo(g, b, dan){ const i = fichas.indexOf(b), z = pecho(i); await tw(320, t => { g.arma.position.y = .48 + .2 * su(t); g.arma.rotation.x = -.35 * su(t); g.cu.rotation.x = -.14 * su(t); }); onda(g.position, 0x9fc4ff, 1.1, 480); luzazo(mano(g).setY(1.4), 0x8fb8ff, 22, 400); await espera(120);
      const esp = basic(0xffffff), enc = basic(0x2f62c8, {opacity: .92}), F = new T.Group(); S.add(F); F.position.copy(b.position).setY(ALTO); F.rotation.y = g.gira; const Q = [1, -1].map(s => { const q = new T.Group(); F.add(q); add(q, tor(.44, .06), enc, 0, 0, 0, PI / 2); for(let n = 0; n < 9; n++){ const a = (n + .5) / 9 * PI * 2, c = n % 3 === 1; add(q, cono(c ? .095 : .065, c ? .42 : .24, 7), esp, Math.cos(a) * .44, -s * (c ? .22 : .13), Math.sin(a) * .44, s > 0 ? PI : 0); } q.s = s; return q; });
      const pon = u => Q.forEach(q => { q.position.y = .55 + q.s * (.2 + .62 * u); }); await tw(280, t => { F.scale.setScalar(.2 + .8 * su(t)); F.rotation.y = g.gira + 1.2 * (1 - su(t)); pon(su(t)); }); await tw(190, t => { F.position.x = b.position.x + .025 * Math.sin(t * 30); }); tw(120, t => { g.arma.rotation.x = -.35 + .9 * t; }); await tw(90, t => pon(1 - t)); chispas(z, 0xd6e6ff, 20, 480); onda(b.position, 0x5f93f0, .8, 340); const d = dan(0x7fa8ff);
      await tw(230, t => { F.rotation.z = .1 * Math.sin(t * 25); }); await Promise.all([d, tw(260, t => { esp.opacity = 1 - t; enc.opacity = .92 * (1 - t); F.scale.setScalar(1 + .3 * t); g.arma.position.y = .68 - .2 * t; g.arma.rotation.x = .55 * (1 - t); g.cu.rotation.x = -.14 * (1 - t); })]); S.remove(F); },
    // Sopla el sapito del cetro: burbujas que van bamboleándose y revientan contra el rival.
    async sapo(g, b, dan){ const i = fichas.indexOf(b), z = pecho(i), f = frente(g), c = new T.Vector3(f.z, 0, -f.x); await tw(260, t => { g.arma.rotation.x = .45 * su(t); g.arma.position.y = .48 + .14 * su(t); g.arma.scale.setScalar(1 + .06 * seno(t)); }); const a = mano(g).addScaledVector(f, .35).setY(1.15);
      const l = [.15, .1, .18, .08, .13].map((r, k) => { const o = new T.Group(); add(o, esf(1), new T.MeshStandardMaterial({color: 0xa8e6ff, transparent: true, opacity: .45, roughness: .05, emissive: 0x4fb8e0, emissiveIntensity: .4, depthWrite: false})).castShadow = false; add(o, esf(.17), basic(0xffffff), .42, .5, .55); o.r = r; o.visible = false; S.add(o); return o; });
      let d = null; await tw(1000, t => l.forEach((o, k) => { if(o.fin) return; const u = Math.max(0, Math.min(1, t * 1.7 - k * .17)); o.visible = u > 0; const w = u * 7 + k * 1.9; o.position.lerpVectors(a, z, u).addScaledVector(c, Math.sin(w) * .2 * seno(u)); o.position.y += seno(u) * .3 + Math.cos(w * 1.3) * .07; const q = o.r * Math.min(1, u * 5); o.scale.set(q * (1 + .1 * Math.sin(w * 2)), q * (1 - .1 * Math.sin(w * 2)), q);
        if(u >= 1){ o.fin = true; o.visible = false; chispas(o.position, 0xbdefff, 8, 340); onda(o.position.clone(), 0x7fd4f4, .3 + o.r, 260); if(!d) d = dan(0x7fd4f4); } })); l.forEach(o => S.remove(o)); await Promise.all([d || dan(0x7fd4f4), tw(240, t => { g.arma.rotation.x = .45 * (1 - t); g.arma.position.y = .62 - .14 * t; })]); g.arma.scale.setScalar(1); }
  };
  // ---- 🎒 Los consumibles ----
  // Tira `o` de la mano de `g` a `z`, dando vueltas; mientras, el cuerpo acompaña.
  async function tira(g, o, z, ms = 520, cada){ const a = g.position.clone().setY(1.05); o.position.copy(a); S.add(o); await tw(200, t => { g.cu.rotation.x = -.32 * su(t); g.cu.rotation.y = .5 * su(t); o.position.set(a.x, a.y + .25 * su(t), a.z); }); tw(260, t => { g.cu.rotation.x = -.32 + .62 * su(t); g.cu.rotation.y = .5 * (1 - t); }).then(() => tw(200, t => { g.cu.rotation.x = .3 * (1 - t); }));
    let u = 0; await tw(ms, t => { o.position.lerpVectors(a.clone().setY(1.3), z, t); o.position.y += seno(t) * 1.2; o.rotation.set(t * 9, 0, t * 6); if(cada && t - u > .1){ u = t; cada(o.position.clone()); } }); S.remove(o); }
  const frasco = (c, tapa = 0xb98a55) => { const o = new T.Group(); add(o, esf(.12), M(c, {roughness: .2, emissive: c, emissiveIntensity: .25})); add(o, cil(.035, .05, .13, 10), M(0xe8f0ea, {roughness: .2}), 0, .14, 0); add(o, cil(.04, .04, .05, 8), M(tapa), 0, .22, 0); return o; };
  const arriba = (g, o, y = 1.5) => { S.add(o); return tw(260, t => { o.position.copy(g.position).setY(1 + (y - 1) * su(t)); o.scale.setScalar(.2 + .8 * su(t)); o.rotation.y = t * 5; }); };
  const ITEM = {
    // Una jarra para cada uno: baja, brinda, y la espuma.
    async potas(g, x, dan){ const l = x.ob.map(o => { const j = new T.Group(); jarra(j, 0, 0, 0); j.scale.setScalar(2.1); S.add(j); return {j, f: fichas[o.i]}; }); await tw(420, t => l.forEach(({j, f}) => { j.position.copy(f.position).setY(1.95 - .45 * su(t)); j.rotation.y = t * 6; })); numero(x.p, '¡SALUD!', 'crit');
      await tw(260, t => l.forEach(({j}) => { j.rotation.z = -1.2 * su(t); })); l.forEach(({f}) => { chispas(f.position.clone().setY(1.2), 0xffd36a, 10, 600); cruces(f.position, 0xffe59a); tw(700, t => { f.cu.scale.setScalar(1 + .09 * seno(t)); }); }); await dan(); await tw(260, t => l.forEach(({j}) => j.scale.setScalar(2.1 * (1.001 - t)))); l.forEach(({j}) => S.remove(j)); },
    async antidoto(g, x, dan, b){ const f = b || g, o = frasco(0x8fd8ff), rompe = (x.ob[0] || {}).saca; await arriba(f, o, 1.75); await tw(280, t => { o.rotation.z = -2.1 * su(t); }); const p = f.position.clone(); [0, 1, 2, 3, 4].forEach(i => dormir(i * 70).then(() => vuela(p.clone().setY(1.6), p.clone().setY(.7), 0xbfeaff, {tam: .05, arco: 0, ms: 230}))); await espera(300); onda(p, 0xbfeaff, .9, 700);
      if(rompe){ numero(x.b, rompe.map(k => ({esc: '🛡️', ojo: '🧿', cue: '📯'})[k]).join('') + '✕'); suena('vidrio'); const bu = f.burbuja; if(rompe.includes('ojo')) f.amu.visible = false; if(rompe.includes('esc')) tw(220, t => bu.scale.setScalar(1 + .45 * t)).then(() => { f.escV = false; f.escN = (f.escN || 0) + 1; bu.visible = false; bu.scale.setScalar(1); }); chispas(p.clone().setY(.8), 0xbfe6ff, 16, 600, true); await espera(420); }
      else { cruces(p, 0xa8ffb8); hojas(p.clone().setY(.4), 8); f.raices.visible = f.mal.visible = f.ven.visible = f.avi.visible = false; await dan(); } await tw(220, t => o.scale.setScalar(1.001 - t)); S.remove(o); },
    // Lo levanta y suena tres veces: las ondas les llegan a los suyos.
    async cuerno(g, x){ const o = new T.Group(); add(o, cono(.17, .5, 14), M(0xf0dfb8), 0, 0, 0, -PI / 2); add(o, tor(.17, .025), M(0xe0a93f, {metalness: .4, roughness: .3}), 0, 0, .25); const f = frente(g); S.add(o); await tw(260, t => { o.position.copy(g.position).addScaledVector(f, .45).setY(.7 + .5 * su(t)); o.rotation.set(-.35 * su(t), g.gira, 0); g.cu.rotation.x = -.25 * su(t); }); numero(x.p, '¡TUUU!', 'crit');
      for(let k = 0; k < 3; k++){ onda(g.position, 0xffd060, 1.6 + k * .7, 620); await tw(210, t => { o.scale.setScalar(1 + .18 * seno(t)); g.cu.scale.setScalar(1 + .05 * seno(t)); }); } x.ob.forEach(q => { const h = fichas[q.i]; numero(q.i, '⚔️ +1', 'cura'); columna(h.position, 0xffc040, 600, .4, 1.8); tw(500, t => { h.position.y = ALTO + seno(t) * .18; }); }); await espera(560); await tw(180, t => o.scale.setScalar(1.001 - t)); S.remove(o); },
    async bomba(g, x, dan){ const z = pos(x.c, .25), o = new T.Group(); add(o, esf(.17), M(0x23252c, {roughness: .3, metalness: .3})); add(o, cil(.05, .05, .06, 10), M(0x555b66), 0, .18, 0); add(o, cil(.012, .012, .12, 6), M(0xd8c79a), .02, .26, 0, 0, 0, -.4); add(o, esf(.045), basic(0xffd060), .05, .32, 0); await tira(g, o, z, 560, p => chispas(p, 0xffc040, 3, 260));
      S.add(o); o.position.copy(z); o.rotation.set(0, 0, 0); await tw(280, t => { o.scale.setScalar(1 + .35 * Math.abs(Math.sin(t * PI * 3))); }); S.remove(o); luzazo(z.clone().setY(.8), 0xffa040, 80, 500); onda(z, 0xffb040, 1.7, 480); onda(z, 0xfff0c0, 1.1, 360); humo(z, 0xffa030, 9, .6, 480, .8); humo(z, 0x40383a, 9, .7, 1100, .5); chispas(z, 0xffc040, 26, 750);
      if(x.rot || x.cj) suena('rompe', 60); (x.rot || []).forEach(c => { const q = pos(c, .35); humo(q, 0x8a7a66, 8, .5, 900, .6); chispas(q, 0x9a8468, 14, 700); }); rotos(x.rot || []); (x.cj || []).forEach(c => { saca('caja' + c); humo(pos(c, .35), 0x6a4a2a, 6, .4, 800, .6); chispas(pos(c, .35), 0xf0b429, 14, 700); });
      await dan(0xffa030); if(x.rot || x.cj) await espera(350); },
    async botella(g, x, golpe){ const o = frasco(0xd8842a); add(o, cono(.05, .16, 6), basic(0xffb040), 0, .3, 0); const z = pos(x.c, .15); await tira(g, o, z, 520, p => humo(p, 0xff8a30, 1, .1, 300, .6)); luzazo(z.clone().setY(.7), 0xff7a20, 45, 600); chispas(z, 0xffb040, 20, 650); humo(z, 0xff6a20, 6, .45, 520, .7); suelo([...x.antes, ...x.zona.map(c => ({c, t: 'botella'}))]); await Promise.all([golpe(0xff7a20), espera(620), quemar(x.rot), quemaCajas(x.cj)]); },
    // Le tira la poción al caído: el frasco revienta, sube un remolino de oro y se levanta.
    async revive(g, x, dan, f){ if(!f) return; const z = pos(x.c, .3), o = frasco(0xffc63a); await tira(g, o, z, 620, p => chispas(p.clone(), 0xffd870, 1, 300)); onda(z, 0xffc040, 1, 520); chispas(z, 0xffe08a, 22, 650); humo(z, 0xffc860, 6, .35, 600, .5); await espera(180);
      const p = pos(x.c, ALTO); columna(p, 0xffb830, 900, .5, 3); chispas(p.clone().setY(.4), 0xffd060, 24, 900, true); luzazo(p.clone().setY(1), 0xffa030, 60, 800); numero(x.b, '¡ARRIBA!', 'crit'); await levanta(f, p, () => x.vida(x.b, -1)); },
    // Un ojo de vidrio le da una vuelta alrededor y se le queda encima.
    async ojo(g, x, dan, b){ const f = b || g, o = amuleto(); S.add(o); const p = f.position.clone(); await tw(900, t => { const w = t * 9; o.position.set(p.x + Math.cos(w) * .55 * (1 - t), .5 + 1.1 * su(t), p.z + Math.sin(w) * .55 * (1 - t)); o.scale.setScalar(.6 + .8 * su(t)); }); onda(p, 0x49b4ee, .9, 600); chispas(p.clone().setY(1.2), 0x8fd4ff, 14, 600); columna(p, 0x3f8cff, 600, .42, 1.9); await tw(320, t => { o.scale.setScalar(1.4 + .5 * seno(t)); }); await tw(260, t => { o.position.y = 1.6 - .7 * t; o.scale.setScalar(1.401 * (1.001 - t)); }); S.remove(o); f.amu.visible = true; },
    // Se agacha y lo tapa con hojas (esto lo ve solo su equipo).
    async cepo(g, x){ mirar(g, x.c); const o = trampera(), z = pos(x.c, .09), a = g.position.clone().setY(.7); S.add(o); await tw(180, t => { g.cu.scale.y = 1 - .18 * t; }); await tw(420, t => { o.position.lerpVectors(a, z, su(t)); o.position.y += seno(t) * .5; o.abre(su(t)); }); g.cu.scale.y = 1; S.remove(o); hojas(z.clone().setY(.3), 12); suelo([...x.antes, ...x.zona.map(c => ({c, t: 'cepo', ...(c === x.c ? {m: 1} : {})}))]); await espera(350); },
    // Revolea el gancho, se clava, y la soga lo lleva volando.
    async gancho(g, x, _dan, otro){ const trae = x.trae !== undefined && otro; if(trae){ x = {...x, c: otro.casilla}; if(!otro.visible || x.cap){ otro.visible = true; velo(otro, 1); } } mirar(g, x.c); const o = new T.Group(), hierro = M(0xaab4c0, {metalness: .4, roughness: .3}); add(o, new T.TorusGeometry(.11, .025, 8, 16, 4), hierro); add(o, cil(.02, .02, .16, 8), hierro, .11, .08, 0); S.add(o); const soga = new T.Mesh(cil(.018, .018, 1, 6), M(0xc9a66b)), z = pos(x.c, .75), a0 = g.position.clone(), arr = new T.Vector3(0, 1, 0); S.add(soga);
      const ata = (p, q) => { const d = q.clone().sub(p); soga.position.copy(p).addScaledVector(d, .5); soga.scale.set(1, Math.max(.01, d.length()), 1); soga.quaternion.setFromUnitVectors(arr, d.normalize()); };
      await tw(420, t => { const w = t * 14; o.position.set(a0.x + Math.cos(w) * .45, 1.45, a0.z + Math.sin(w) * .45); o.rotation.y = w; ata(a0.clone().setY(1), o.position); }); const b = o.position.clone(); await tw(240, t => { o.position.lerpVectors(b, z, t); ata(a0.clone().setY(1), o.position); }); chispas(z, 0xdfe6ee, 8, 320); await espera(90);
      if(trae){ if(x.cap) numero(x.b, '¡Enganchado!', 'crit'); const b0 = otro.position.clone(), mano = a0.clone().setY(1); await tw(200, t => { otro.cu.rotation.z = Math.sin(t * PI * 4) * .14; ata(mano, otro.position.clone().setY(.75)); });
        if(x.trae != null){ const f = pos(x.trae, ALTO); otro.casilla = x.trae; let u = 0; await tw(460, t => { otro.position.lerpVectors(b0, f, t * t).setY(ALTO + seno(t) * .3); otro.cu.rotation.x = .35 * seno(t); ata(mano, otro.position.clone().setY(otro.position.y + .6)); if(t - u > .2){ u = t; polvo(otro.position); } }); polvo(f); }
        reposo(otro); S.remove(o); S.remove(soga); return; }
      const f = pos(x.fin, ALTO); await tw(430, t => { const u = su(t); g.position.lerpVectors(a0, f, u); g.position.y = ALTO + seno(t) * .75; g.cu.rotation.x = .5 * seno(t); ata(g.position.clone().setY(g.position.y + .9), z); }); g.casilla = x.fin; g.cu.rotation.x = 0; polvo(f); S.remove(o); S.remove(soga); }
  };
  async function consumible(x, alVida){
    const g = fichas[x.p]; if(!g) return; const b = x.b >= 0 && x.b !== x.p ? fichas[x.b] : null; x = {...x, vida: alVida, antes: sueloHay()};
    if(b) mirar(g, b.casilla); else if(x.c != null) mirar(g, x.c); if(b || x.c != null) await espera(150); suenan(SON.item[x.k]);
    await ITEM[x.k](g, x, c => Promise.all(x.ob.map(o => recibe(o, alVida, c))), b);
    if(g.visible && !g.muerto){ reposo(g); g.position.copy(pos(g.casilla, ALTO)); }
    x.ob.forEach(o => { const f = fichas[o.i]; if(f && f.visible && !f.muerto) f.position.copy(pos(f.casilla, ALTO)); });
  }
  // Pisa el cepo: salta de la tierra, se cierra, y el que lo pisó pega el brinco.
  async function pisado(x, alVida){
    const g = fichas[x.p]; if(!g) return; const p = pos(g.casilla, .09), o = trampera(); manchas.forEach((q, k) => { if(k.startsWith('cepo') && x.zona.includes(+k.slice(4))){ S.remove(q); manchas.delete(k); } });
    S.add(o); o.position.copy(p); o.scale.setScalar(1.5); hojas(p.clone().setY(.3), 14); polvo(p); suena('clac', 200); await tw(130, t => { o.position.y = -.2 + .29 * t; }); await tw(110, t => o.abre(1 - t)); chispas(p.clone().setY(.4), 0xfff0c0, 14, 380); numero(x.p, '¡CLAC!', 'crit'); onda(p, 0xffc860, .9, 360);
    const y = g.position.y; tw(420, t => { g.position.y = y + seno(t) * .4; g.cu.rotation.z = .25 * Math.sin(t * 18) * (1 - t); }); await espera(520); await Promise.all(x.ob.map(q => recibe(q, alVida, 0xffc860))); if(x.arr) g.raices.visible = true; numero(x.p, x.arr ? '¡Atrapado!' : 'Pierde el turno', 'crit'); await espera(620); if(g.visible && !g.muerto){ reposo(g); g.position.copy(pos(g.casilla, ALTO)); } await tw(240, t => { o.scale.setScalar(1.5 * (1.001 - t)); }); S.remove(o);
  }
  async function levanta(g, p, vida){ reposo(g); velo(g, 1); g.visible = true; g.et.hidden = false; vida(); await tw(640, t => { tumba(g, 1 - su(t)); g.position.y += seno(t) * .5; }); tumba(g, 0); g.muerto = false; polvo(p); }
  // El Ankh: cae el golpe, sube una cruz de oro y vuelve a pararse.
  async function renace(x, alVida){
    const g = fichas[x.p]; if(!g) return; const p = pos(g.casilla, ALTO); humo(p.clone().setY(.2), 0x5a4a44, 7, .35, 700, .5); suena('sube', 100); await espera(260); columna(p, 0xffa030, 900, .5, 3.2); chispas(p.clone().setY(.4), 0xffc040, 24, 900, true); luzazo(p.clone().setY(1), 0xff8a20, 60, 800); numero(x.p, '¡REENCARNA!', 'crit');
    const k = new T.Group(), oro = M(0xf2c14a, {metalness: .45, roughness: .25, emissive: 0xc88a18, emissiveIntensity: .5}); add(k, tor(.17, .045), oro, 0, .3, 0).scale.y = 1.35; add(k, caja(.09, .5, .07), oro, 0, -.18, 0); add(k, caja(.42, .09, .07), oro, 0, .05, 0); S.add(k); tw(950, t => { k.position.copy(p).setY(1 + 1.3 * su(t)); k.rotation.y = t * 6.3; k.scale.setScalar(t < .8 ? 1.3 : 1.3 * (1.001 - (t - .8) / .2)); }).then(() => S.remove(k));
    await levanta(g, p, () => alVida(x.p, -x.d));
  }
  const SALTA = {
    // Se agacha, pega el salto con una vuelta en el aire y cae levantando polvo.
    async shooter(g, c){ const a = g.position.clone(), b = pos(c, ALTO); await tw(150, t => { g.cu.scale.set(1 + .1 * t, 1 - .25 * t, 1 + .1 * t); }); polvo(a); await tw(560, t => { g.cu.scale.set(1, 1, 1); g.position.lerpVectors(a, b, t); g.position.y = ALTO + seno(t) * 1.6; vuelta(g, 2 * PI * su(t)); }); reposo(g); polvo(b); onda(b, 0xcdb892, .7, 320); await tw(150, t => g.cu.scale.set(1 + .13 * seno(t), 1 - .2 * seno(t), 1 + .13 * seno(t))); },
    // Gira cada vez más rápido, se hace una columna de luz y aparece en otro lado.
    async mago(g, c){ const y0 = g.gira; columna(g.position, 0xc090ff, 620, .36); chispas(pecho(fichas.indexOf(g)), 0xc090ff, 18, 700, true); await tw(360, t => { g.rotation.y = g.gira = y0 + t * t * 14; g.scale.set(1.001 - t, 1 + t * .7, 1.001 - t); }); g.position.copy(pos(c, ALTO)); columna(g.position, 0xc090ff, 620, .36); luzazo(g.position.clone().setY(1), 0xc090ff, 26, 500); await tw(360, t => { g.rotation.y = g.gira = y0 - (1 - t) * (1 - t) * 14; g.scale.set(t || .001, 1.7 - t * .7, t || .001); }); chispas(g.position.clone().setY(.4), 0xc090ff, 14, 600); g.scale.set(1, 1, 1); g.gira = y0; }
  };
  async function saltar(i, c){ const g = fichas[i]; if(g.casilla === c) return; if(g.rol !== 'mago') mirar(g, c); g.casilla = c; suenan(SON.salta[g.rol] || SON.salta.shooter); await (SALTA[g.rol] || SALTA.shooter)(g, c); g.position.copy(pos(c, ALTO)); reposo(g); }
  async function habilidad(x, alVida){
    const g = fichas[x.p]; if(!g) return;
    const b = x.b >= 0 ? fichas[x.b] : null, dan = c => Promise.all(x.ob.map(o => recibe(o, alVida, c)));
    if(b && b !== g){ mirar(g, b.casilla); await espera(170); } else if(x.k === 'bola'){ mirar(g, x.c); await espera(170); }
    if(x.crit) numero(x.p, '¡CRÍTICO!', 'crit');
    const k = x.k === 'invocar' ? {lobo: 'invocarLobo', sapo: 'invocarSapo'}[fichas[x.n].rol] || x.k : x.k;
    suenan(HABE[k] ? SON.hab[k] : SON.golpe[g.rol === 'summoner' ? {avispon: 'abejas', lobo: 'colmillos', sapo: 'burbujas'}[g.bi] || 'espinas' : g.rol]);
    if(HABE[k]) await HABE[k](g, x, dan, b, alVida); else await (GOLPE[g.rol] || GOLPE.warrior)(g, b, dan, x.crit || x.manada, x);
    if(g.visible && !g.muerto){ reposo(g); g.position.copy(pos(g.casilla, ALTO)); }
    x.ob.forEach(o => { const f = fichas[o.i]; if(f && f.visible && !f.muerto && f !== g) f.position.copy(pos(f.casilla, ALTO)); });
  }
  // Los eventos de una jugada, uno atrás del otro. `alVida(i, d)`: que baje (o suba) la vida del cartelito en el momento justo.
  async function reproducir(ev, P, {alVida, et, alRonda, alNueva}){
    porReventar = new Set(ev.filter(y => y.t === 'pum').map(y => y.p));
    const quietas = async () => { for(let k = 0; k < 40 && vivas.size; k++) await dormir(50); };
    for(const x of ev){
      if(x.t === 'pone'){ const p = P[x.p], g = fichas[x.p] || ponerFicha(p, x.p); g.rol = p.rol; g.et.innerHTML = et(x.p); g.et.dataset.h = et(x.p); const b = pos(p.p, ALTO);
        suena('pum', 420); await tw(430, t => { g.position.set(b.x, b.y + (1 - t * t) * 3, b.z); }); chispas(b.clone().setY(.15), 0xe8cf9a, 10, 420); await tw(160, t => { g.cu.scale.set(1 + .14 * Math.sin(t * PI), 1 - .2 * Math.sin(t * PI), 1 + .14 * Math.sin(t * PI)); }); }
      else if(x.t === 'mov') { await (x.carga ? cargar(x.p, x.c, x.rot) : andar(x.p, x.c, x.va)); rotos(x.rot || []); }
      else if(x.t === 'corre'){ const g = fichas[x.p]; if(g){ g.casilla = x.c; g.position.copy(pos(x.c, ALTO)); } }
      else if(x.t === 'esconde'){ const g = fichas[x.p]; if(g){ g.et.hidden = true; await tw(260, t => velo(g, .34 * (1 - t))); g.oculto = true; g.visible = false; } }
      else if(x.t === 'sale'){ const g = fichas[x.p]; if(g){ g.oculto = false; g.position.copy(pos(g.casilla, ALTO)); reposo(g); g.visible = true; velo(g, .05); g.et.innerHTML = et(x.p); g.et.dataset.h = ''; g.et.hidden = false; suena('humo'); humo(g.position.clone().setY(.3), 0x4a4654, 12, .5, 850, .7); await tw(300, t => velo(g, .05 + .95 * t)); } }
      else if(x.t === 'choca'){ const g = fichas[x.p]; if(g){ if(g.casilla !== P[x.p].p) await andar(x.p, [P[x.p].p]); mirar(g, x.c); await espera(120); const a = g.position.clone(), b = pos(x.c, ALTO); suena('golpe', 90); numero(x.p, '¡Hay alguien!', 'crit'); await tw(260, t => { g.position.lerpVectors(a, b, .42 * seno(t)); }); g.position.copy(a); } }
      else if(x.t === 'salto') await saltar(x.p, x.c[0]);
      else if(x.t === 'hab'){
        if(x.n != null){ const p = P[x.n], g = fichas[x.n] || ponerFicha(p, x.n); g.rol = p.rol; g.casilla = x.c; g.position.copy(pos(x.c, ALTO)); g.muerto = false; g.scale.setScalar(1); g.rotation.z = 0; g.gira = g.rotation.y = alCentro({...p, p: x.c}); reposo(g); g.visible = false; g.et.hidden = true; g.et.innerHTML = et(x.n); g.et.dataset.h = ''; vestir(g, p, false); }
        await habilidad(x, alVida); rotos(x.rot || []);
      }
      else if(x.t === 'seva'){ const g = fichas[x.p]; if(g && g.visible){ suena('humo'); g.et.hidden = true; hojas(g.position.clone().setY(.3), 10, 600); humo(g.position.clone().setY(.4), 0xcdb892, 6, .3, 500, .45); await tw(340, t => { g.scale.setScalar(1.001 - su(t)); g.rotation.y = g.gira + t * 5; }); g.visible = false; g.scale.setScalar(1); } }
      else if(x.t === 'item') await consumible(x, alVida);
      else if(x.t === 'cepo') await pisado(x, alVida);
      else if(x.t === 'sombra') await anuncia(x.c);
      else if(x.t === 'cae') await aterriza(x.c);
      else if(x.t === 'caja') await abreCaja(x, alVida);
      else if(x.t === 'queda'){ if(x.tira && fichas[x.p] && pos(x.c).distanceTo(fichas[x.p].position.clone().setY(0)) > .5) await vuela(pecho(x.p), pos(x.c, .25), 0xf0b429, {arco: .7, ms: 380, tam: .13}); suena(x.c != null ? 'pum' : 'tic'); if(x.c != null) onda(pos(x.c), 0xffd257, .8, 420); await dormir(120 * vel); }
      else if(x.t === 'ankh') await renace(x, alVida);
      else if(x.t === 'pum') await revienta(x, alVida);
      else if(x.t === 'pasa') { suena('paso'); numero(x.p, 'pasa'); await dormir(500 * vel); }
      // El cierre de la ronda, de a una cosa: el fuego, el veneno y los que se queman; y con todo quieto, el cartel de la ronda nueva, solo (dueño, 2026-12-30).
      else if(x.t === 'ronda'){ await quietas(); (x.quema || []).forEach(c => { if(saca('caja' + c)) humo(pos(c, .4), 0x3a2a20, 8, .4, 800, .6); }); const pren = alRonda(x); await Promise.all([dormir(pren ? 1300 * vel : 0), quemar(x.rot)]); await Promise.all(x.ven.map(o => recibe(o, alVida, 0x8dff20))); await Promise.all(x.borde.map(o => recibe(o, alVida, 0xff4a3a))); await quietas(); if(x.ven.length || x.borde.length) await dormir(500 * vel); const ms = alNueva(x); if(ms) await dormir(ms); }
    }
  }

  // ---------- La cámara: se gira arrastrando y se acerca con la rueda ----------
  // (x, y, h: hacia dónde mira; solo se corre para grabar)
  const orb = {a: 0, inc: .86, d: 0, z: 1, x: 0, y: 0, h: 0}; let inc0 = .86; let base = 0, w = 1, h = 1;
  // (en una pantalla parada, el teléfono, se mira más de arriba: las casillas quedan más altas)
  function medir(){ w = Math.max(50, caja0.clientWidth); h = Math.max(50, caja0.clientHeight); r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); const m = Math.tan(cam.fov * PI / 360); orb.d = Math.max(LADO * .864 / m, LADO * 1.036 / (m * cam.aspect)) * 1.04; const n = cam.aspect < .95 ? 1.16 : .86; if(orb.inc === inc0) orb.inc = n; inc0 = n; }
  function camara(){ const a = base + orb.a, D = orb.d * orb.z, y = Math.sin(orb.inc) * D, k = Math.cos(orb.inc) * D; cam.position.set(orb.x + Math.sin(a) * k, y + orb.h, orb.y + Math.cos(a) * k); cam.lookAt(orb.x, orb.h, orb.y); }
  const ray = new T.Raycaster(), punto = new T.Vector2();
  function donde(ev){ const R = r.domElement.getBoundingClientRect(); punto.set((ev.clientX - R.left) / R.width * 2 - 1, -(ev.clientY - R.top) / R.height * 2 + 1); ray.setFromCamera(punto, cam);
    const l = ray.intersectObjects([...fichas.filter(g => g.visible && !g.muerto), ...capa.children], true).filter(q => q.object.visible && (q.object.userData.f != null || q.object.userData.i != null)); if(!l.length) return null;
    // Una ficha puede tapar a otra: entre las que están bajo el mouse y sirven (`sirve`), la que tiene el cuerpo más cerca; si no sirve ninguna, la de adelante.
    const que = q => { const u = q.object.userData; return u.f != null ? u.f : fichas.findIndex(g => g.visible && !g.muerto && g.casilla === u.i); }, m = [...new Set(l.map(que))].filter(f => f >= 0 && sirve(f));
    if(m.length){ const lejos = f => { v3.copy(fichas[f].position); v3.y += .5; v3.project(cam); return Math.hypot((v3.x - punto.x) * R.width, (v3.y - punto.y) * R.height); }, f = m.sort((a, b) => lejos(a) - lejos(b))[0]; return {f, c: fichas[f].casilla}; }
    const f = que(l[0]), u = l[0].object.userData; return {f, c: u.f != null ? fichas[u.f].casilla : u.i}; }
  let baja = null, pasa = '';
  const L = r.domElement;
  // Con los dedos (el teléfono; dueño, 2026-12-27): dos dedos que se abren o se cierran acercan (y si giran, giran el tablero); los dos juntos para arriba o para abajo cambian el picado, y para los costados giran (dueño, 2026-12-26); con el tablero acercado, un dedo lo corre; dejar el dedo apoyado sobre una ficha muestra qué hace.
  const dedos = new Map(); let pinza = null;
  // Hasta dónde acerca: cuanto más grande el tablero, más (dueño, 2026-12-27: con ocho héroes quedaba lejos).
  const cerca = () => Math.min(.3, 1.5 / A.RAD);
  const centrar = () => { orb.a = 0; orb.inc = inc0; orb.z = 1; orb.x = orb.y = 0; };
  // Los botones de la cámara: cada toque la mueve un poquito, con una transición corta.
  let camT = 0;
  function camaraMueve(q){
    const de = {...orb}, a = {...orb}; if(q === 'todo'){ a.a = 0; a.inc = inc0; a.z = 1; a.x = a.y = 0; } if(q === 'acerca') a.z = Math.max(cerca(), orb.z * .8); if(q === 'aleja') a.z = Math.min(1.25, orb.z * 1.25);
    if(q === 'izq') a.a -= PI / 6; if(q === 'der') a.a += PI / 6; if(q === 'arriba') a.inc = Math.min(1.5, orb.inc + .16); if(q === 'abajo') a.inc = Math.max(.55, orb.inc - .16);
    const t = Math.max(0, 1 - a.z) * LADO * 1.25, r = Math.hypot(a.x, a.y); if(r > t){ a.x *= t / r; a.y *= t / r; } const yo = ++camT; if(manual){ Object.assign(orb, a); return; }
    const t0 = performance.now(), paso1 = () => { if(yo !== camT) return; const k = Math.min(1, (performance.now() - t0) / 220), e = 1 - (1 - k) * (1 - k); ['a', 'inc', 'z', 'x', 'y'].forEach(n => { orb[n] = de[n] + (a[n] - de[n]) * e; }); if(k < 1) requestAnimationFrame(paso1); }; paso1();
  }
  // Cuánto se puede alejar del centro: según lo acercado que esté, o `libre` (con la ruedita). Si quedó más afuera de lo que toca, al acercar o alejar vuelve de a poco, sin saltos.
  // Encuadra esas casillas, con dos más alrededor, sin cambiar el giro ni el ángulo (dueño, 2026-12-27: que al cambiar el turno enfoque al equipo que le toca, «con el zoom necesario para que se vean todos los tokens»).
  // `si`: solo cuando alguna de esas (`si`) quedó fuera de cuadro.
  function enfoca(cs, si){
    if(!cs.length || dedos.size || baja) return; const de = {...orb}, lim = LADO * .95, m = pos(A.CEL[0]).distanceTo(pos(A.CEL[1])) * 2, v = new T.Vector3();
    const borde = (c, k) => { const p = pos(c), l = [[p.x, p.z]]; for(let i = 0; k && i < 6; i++) l.push([p.x + Math.cos(i * PI / 3) * k, p.z + Math.sin(i * PI / 3) * k]); return l.map(([x, z]) => { const q = Math.hypot(x, z), f = q > lim ? lim / q : 1; return [x * f, z * f]; }); };
    const entra = (l, x) => { cam.updateMatrixWorld(); return l.every(([a, b]) => { v.set(a, ALTO, b).project(cam); return Math.abs(v.x) < x && v.y > -x && v.y < x - .04; }); };
    if(si){ camara(); if(entra(si.flatMap(c => borde(c, 0)), .9)) return; }
    const l = cs.flatMap(c => borde(c, m)), xs = l.map(q => q[0]), ys = l.map(q => q[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2; let a = null;
    for(let z = Math.max(.5, cerca()); z < 1 && !a; z += .05){ const t = (1 - z) * LADO * 1.25, r = Math.hypot(cx, cy), f = r > t ? t / r : 1; Object.assign(orb, {z, x: cx * f, y: cy * f}); camara(); if(entra(l, .92)) a = {...orb}; }
    a = a || {...de, z: 1, x: 0, y: 0}; Object.assign(orb, de); const yo = ++camT; if(manual || quieto){ Object.assign(orb, a); return; }
    const t0 = performance.now(), va = () => { if(yo !== camT || baja || dedos.size) return; const k = Math.min(1, (performance.now() - t0) / 850), e = k * k * (3 - 2 * k); ['z', 'x', 'y'].forEach(n => { orb[n] = de[n] + (a[n] - de[n]) * e; }); if(k < 1) requestAnimationFrame(va); }; va();
  }
  // Lo que ya hay en el piso (manchas y fuegos), para sumarle algo sin borrar el resto.
  function sueloHay(){ return [...manchas.keys()].map(k => ({t: k.replace(/\d+$/, ''), c: +k.match(/\d+$/)[0]})).concat(prendidas.map(q => ({t: 'botella', c: q.i}))); }
  function correr(dx, dy, libre){ const antes = Math.hypot(orb.x, orb.y), a = base + orb.a, k = 2 * orb.d * orb.z * Math.tan(cam.fov * PI / 360) / h, v = dy * k / Math.sin(orb.inc); orb.x -= dx * k * Math.cos(a) + Math.sin(a) * v; orb.y += dx * k * Math.sin(a) - Math.cos(a) * v; const t = Math.max(Math.max(0, 1 - orb.z) * LADO * 1.25, libre || antes * .9), q = Math.hypot(orb.x, orb.y); if(q > t){ orb.x *= t / q; orb.y *= t / q; } }
  // Qué gesto es, cuando ya se nota: 'angulo' (los dos dedos van para el mismo lado) o 'pinza'. Queda fijo hasta levantar un dedo, para que acercar no mueva el picado sin querer.
  const gesto = () => { const [p, q] = [...dedos.values()].map(d => [d.x - d.x0, d.y - d.y0]), a = Math.hypot(...p), b = Math.hypot(...q); if(Math.min(a, b) > 6) return (p[0] * q[0] + p[1] * q[1]) / (a * b) > .5 ? 'angulo' : 'pinza'; return Math.max(a, b) > 26 ? 'pinza' : ''; };
  const juntos = () => { const [p, q] = [...dedos.values()]; return {d: Math.hypot(p.x - q.x, p.y - q.y) || 1, g: Math.atan2(q.y - p.y, q.x - p.x), x: (p.x + q.x) / 2, y: (p.y + q.y) / 2}; };
  L.addEventListener('contextmenu', ev => ev.preventDefault());
  L.addEventListener('pointerdown', ev => {
    if(ev.pointerType !== 'touch') return; dedos.set(ev.pointerId, {x: ev.clientX, y: ev.clientY});
    if(dedos.size === 2){ camT++; dedos.forEach(d => { d.x0 = d.x; d.y0 = d.y; }); pinza = {tipo: ''}; } else if(dedos.size === 1){ const b = {x: ev.clientX, y: ev.clientY}; clearTimeout(dedos.t); dedos.t = setTimeout(() => { if(baja && !baja.mueve && dedos.size === 1){ const q = donde({clientX: b.x, clientY: b.y}); if(q && q.f >= 0){ baja.mueve = baja.largo = true; alPasar(q, true); } } }, 380); }
  }, true);
  L.addEventListener('pointermove', ev => {
    const d = dedos.get(ev.pointerId); if(!d) return; const dx = ev.clientX - d.x, dy = ev.clientY - d.y; d.x = ev.clientX; d.y = ev.clientY;
    if(pinza && dedos.size === 2){ const j = juntos(); if(baja) baja.mueve = baja.quieta = true;
      if(!pinza.tipo){ const t = gesto(); if(t) pinza = {...j, z: orb.z, tipo: t}; }
      else if(pinza.tipo === 'angulo'){ orb.inc = Math.max(.55, Math.min(1.5, orb.inc + (j.y - pinza.y) * .005)); orb.a -= (j.x - pinza.x) * .006; }
      else { orb.z = Math.max(cerca(), Math.min(1.25, pinza.z * pinza.d / j.d)); orb.a += Math.atan2(Math.sin(j.g - pinza.g), Math.cos(j.g - pinza.g)); pinza.g = j.g; correr(j.x - pinza.x, j.y - pinza.y); }
      pinza.x = j.x; pinza.y = j.y; }
    else if(baja && orb.z < .97 && !baja.largo){ if(Math.hypot(ev.clientX - baja.x, ev.clientY - baja.y) > 9) baja.mueve = true; baja.quieta = true; if(baja.mueve) correr(dx, dy); }
    if(baja && baja.quieta) ev.stopImmediatePropagation();
  }, true);
  const suelta = ev => { dedos.delete(ev.pointerId); clearTimeout(dedos.t); if(dedos.size < 2) pinza = null; if(dedos.size && baja) baja.mueve = baja.quieta = true; };
  L.addEventListener('pointerup', ev => { if(ev.pointerType === 'touch' && dedos.size > 1){ suelta(ev); ev.stopImmediatePropagation(); return; } suelta(ev); }, true); L.addEventListener('pointercancel', suelta, true);
  L.addEventListener('pointerdown', ev => { if(dedos.size > 1){ if(baja) baja.mueve = baja.quieta = true; return; } baja = {x: ev.clientX, y: ev.clientY, a: orb.a, i: orb.inc, mueve: false, medio: ev.button === 1 && {x: ev.clientX, y: ev.clientY}}; if(baja.medio) L.style.cursor = 'grabbing'; try{ L.setPointerCapture(ev.pointerId); }catch(_){} });
  L.addEventListener('pointermove', ev => {
    if(baja && baja.largo) return;
    if(baja && baja.medio){ const m = baja.medio; correr(ev.clientX - m.x, ev.clientY - m.y, LADO * .9); m.x = ev.clientX; m.y = ev.clientY; return; }   // apretando la ruedita: corre el mapa (dueño, 2026-12-27)
    if(baja){ const dx = ev.clientX - baja.x, dy = ev.clientY - baja.y; if(baja.mueve || Math.hypot(dx, dy) > 7){ baja.mueve = true; orb.a = baja.a - dx * .006; orb.inc = Math.max(.55, Math.min(1.5, baja.i + dy * .005)); } return; }
    const q = donde(ev), k = q ? q.c + '|' + q.f : ''; if(k !== pasa){ pasa = k; alPasar(q); }
  });
  L.addEventListener('pointerup', ev => { const b = baja; baja = null; if(b && b.medio){ L.style.cursor = ''; return; } if(b && !b.mueve && ev.button !== 2){ const q = donde(ev); alTocar(q, ev.pointerType === 'touch'); } });
  L.addEventListener('pointercancel', () => { baja = null; L.style.cursor = ''; });
  L.addEventListener('mousedown', ev => { if(ev.button === 1) ev.preventDefault(); });   // (que no salga el desplazamiento del navegador)
  L.addEventListener('pointerleave', () => { if(!baja && pasa){ pasa = ''; alPasar(null); } });
  L.addEventListener('wheel', ev => { ev.preventDefault(); camT++; const z = orb.z, R = L.getBoundingClientRect(); orb.z = Math.max(cerca(), Math.min(1.25, z * (ev.deltaY > 0 ? 1.08 : .925))); const k = 1 - z / orb.z; correr((ev.clientX - R.left - R.width / 2) * k, (ev.clientY - R.top - R.height / 2) * k); }, {passive: false});
  L.addEventListener('dblclick', ev => { if(ev.pointerType !== 'touch' && !dedos.t) centrar(); });
  const v3 = new T.Vector3();
  const proyecta = (e, p) => { v3.copy(p).project(cam); e.style.transform = `translate(-50%,-100%) translate(${((v3.x + 1) / 2 * w).toFixed(1)}px,${((1 - v3.y) / 2 * h).toFixed(1)}px)`; };

  // ---------- Cada cuadro ----------
  let sigue = true, lentos = 0, ultimo = 0, visto = 0;
  let ocio = 30;
  function cuadro(t){
    if(!sigue) return; if(!manual) requestAnimationFrame(cuadro);
    if(!manual && (caja0.hidden || !caja0.clientWidth)) return;
    if(!manual && !vivas.size && !baja && t - ultimo < ocio) return;   // quieto, con 30 por segundo sobra
    const dt = t - visto; visto = t;
    // Si la compu no da abasto, menos nitidez, después sin sombras y, al final, menos cuadros mientras no pasa nada.
    if(!manual && dt < 400 && dt > 55){ if(++lentos > 40){ lentos = 0; if(dpr > .8){ dpr = Math.max(.75, dpr - .35); r.setPixelRatio(dpr); r.setSize(w, h, false); } else if(sol.castShadow) sol.castShadow = false; else ocio = 110; } } else if(lentos) lentos -= .5;
    ultimo = t;
    if(caja0.clientWidth !== w || caja0.clientHeight !== h) medir();
    vivas.forEach(a => a.fn(Math.min(1, (t - a.t0) / a.ms) || 0));
    const s = t / 1000;
    if(lateLuz) luces.forEach(o => { const k = quieto ? .6 : .5 + .5 * Math.sin(s * 3.4 - (o.position.x + o.position.z) * .85); o.material.emissiveIntensity = .12 + .75 * k; o.material.opacity = .62 + .34 * k; o.position.y = .092 + .035 * k; });
    fichas.forEach((g, i) => { if(!g.visible || g.muerto) return; const b = quieto ? 0 : Math.sin(s * 2.4 + g.fase); if(!vivas.size) g.cu.scale.set(1 - b * .012, 1 + b * .02, 1 - b * .012); if(g.orbe) g.orbe.rotation.y = s * 2; if(g.cola && !vivas.size) g.cola.rotation.y = Math.sin(s * 5 + g.fase) * .35; if(g.papada && !vivas.size){ const u = Math.pow(Math.max(0, Math.sin(s * 1.7 + g.fase)), 3); g.papada.scale.set(1.3 + .3 * u, .75 + .4 * u, .8 + .35 * u); } if(g.vuela) g.vuela.position.y = .62 + Math.sin(s * 3 + g.fase) * .04; if(g.alas) g.alas.forEach(w => { w.rotation.z = w.lado * (.35 + Math.sin(s * 40) * .45); });
      let d = g.gira - g.rotation.y; while(d > PI) d -= 2 * PI; while(d < -PI) d += 2 * PI; g.rotation.y += d * Math.min(1, dt / 90); });
    fichas.forEach(g => { if(g.tit && !g.muerto) velo(g, quieto ? .55 : Math.sin(s * 9) > 0 ? .95 : .3); });   // ✨ recién levantado: titila (dueño, 2026-12-27)
    flotan.forEach(o => { o.rotation.y = s; o.position.y = .58 + Math.sin(s * 1.6) * .05; });
    elegida.visible = sel >= 0 && !!fichas[sel] && fichas[sel].visible; if(elegida.visible){ elegida.position.set(fichas[sel].position.x, .12, fichas[sel].position.z); elegida.scale.setScalar(1 + Math.sin(s * 5) * .04); }
    enlaza(s); if(arde.length || prendidas.length || llama[0].count) llamear(t, s);
    manchas.forEach(g => { if(g.late) g.late(s); }); latir(s); brillar(s); luces.forEach(o => { o.material.opacity = .66 + Math.sin(s * 3) * .1; });
    camara(); r.render(S, cam);
    fichas.forEach(g => { if(!g.et.hidden) proyecta(g.et, g.muerto ? pos(g.casilla, g.tapado ? -.25 : .8) : v3.copy(g.position).setY(g.position.y + 1.32).clone()); });
    if(ticEn >= 0){ if(fichas[ticEn]) proyecta(tic, v3.copy(fichas[ticEn].position).setY(ALTO).clone()); else confirma(-1); } else if(ticC >= 0 && !ticGira) proyecta(tic, pos(ticC, ALTO));
    flota.forEach(e => proyecta(e, e.p)); marcas.forEach(m => proyecta(m.e, m.e.p));
  }
  medir(); if(!manual) requestAnimationFrame(cuadro);
  // Un retrato de cada rol, para elegirlos.
  const retratos = {};
  function retrato(rol, e, bi){
    const k = rol + e + (bi || ''); if(retratos[k]) return retratos[k];
    const s = new T.Scene(), c = new T.PerspectiveCamera(30, 1, .1, 20); s.add(new T.HemisphereLight(0xffe6c0, 0x50382a, 1.6)); const l = new T.DirectionalLight(0xffe2b0, 2.6); l.position.set(-3, 5, 4); s.add(l);
    const g = figura(rol, e, bi); g.rotation.y = .45; s.add(g); c.position.set(0, 1.9, 2.9); if(rol === 'summoner') c.position.multiplyScalar(1.07); c.lookAt(0, rol === 'summoner' ? .64 : .58, 0);
    const tam = new T.Vector2(); r.getSize(tam); const pr = r.getPixelRatio();
    r.setPixelRatio(1); r.setSize(220, 220, false); r.setClearColor(0, 0); r.render(s, c); retratos[k] = r.domElement.toDataURL('image/webp', .9); r.setPixelRatio(pr); r.setSize(tam.x, tam.y, false);
    return retratos[k];
  }
  return {apura: k => { vel = vel0 * k; }, calma: async () => { for(let k = 0; k < 40 && vivas.size; k++) await dormir(50); }, confirma, camaraMueve, enfoca, centrar, corrido: () => orb.z < .97 || Math.hypot(orb.x, orb.y) > .3 || Math.abs(orb.a) > .12 || Math.abs(orb.inc - inc0) > .12, mapa, rotos, zonas, fuego, suelo, lleva: seLleva, duda, pintarLuces, blancos, sincronizar, reproducir, andar, limpiar, retrato, medir, saltar, elegir: i => { sel = i; }, une: (a, b) => { une = [a, b]; }, paso: cuadro, camara: o => Object.assign(orb, o), mirada: () => ({a: orb.a, inc: orb.inc, z: orb.z, x: orb.x / LADO, y: orb.y / LADO}), figuras: fichas, lado: (e, n = 2) => { if(n === 2) base = e ? PI : 0; else { const g = x => { const q = pos(A.rincon(x, n)); return Math.atan2(q.x, q.z); }; base = Math.round((g(e) - g(0)) / (PI / 3)) * PI / 3; } }, donde: i => { const f = fichas[i]; return f ? f.casilla : -1; },
    pantalla: i => { v3.copy(pos(i, .1)).project(cam); const R = r.domElement.getBoundingClientRect(); return {x: R.left + (v3.x + 1) / 2 * w, y: R.top + (1 - v3.y) / 2 * h}; }, info: () => ({dpr, sombras: sol.castShadow, vivas: vivas.size})};
}
