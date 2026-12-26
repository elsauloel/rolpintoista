"""Los efectos de sonido del ajedrez, hechos con cuentas (sin muestras de nadie). Quedan todos en un solo mp3, uno atrás del otro, y efectos.json dice dónde está cada uno: {nombre: [desde, dura]}.
Los toca taberna/musica-ajedrez.js; cuándo suena cada uno lo dice taberna/ajedrez-3d.js (SON). El número al final de cada uno es qué tan fuerte va.
Uso: python3 herramientas/efectos_ajedrez.py taberna/musica"""
import sys, json, subprocess, pathlib, numpy as np
SALIDA = sys.argv[1]; src = pathlib.Path(__file__).with_name('musica_ajedrez.py').read_text(); exec(src[:src.index('# ---------- 1. El menú')])   # (los mismos instrumentos que la música)
def barre(f0, f1, d, c=6): x = ej(d); f = f0 * (f1 / f0) ** (x / d); return np.sin(2 * np.pi * np.cumsum(f) / R) * env(d, .004, c)
def viento(d, a, b, pico=.45): s = ruido(d, a, b); x = np.linspace(0, 1, len(s)); return s * np.exp(-((x - pico) / .2) ** 2)
def suma(*l):
    n = max(int(t * R) + len(s) for t, s in l); o = np.zeros(n)
    for t, s in l: i = int(t * R); o[i:i + len(s)] += s
    return o
def metal(d=.9, m=74): x = ej(d); return sum(np.sin(2 * np.pi * hz(m) * k * x) * np.exp(-x * (5 + k)) / (i + 1) ** .5 for i, k in enumerate((1, 1.51, 2.63, 3.87, 5.21))) / 3 + ruido(d, 3000, 9000) * env(d, .001, 40) * .5
def zumba(d=.8, f=190): x = ej(d); w = f * (1 + .07 * np.sin(2 * np.pi * 7 * x)); return np.sign(np.sin(2 * np.pi * np.cumsum(w) / R)) * .3 * np.sin(np.pi * x / d) ** .6 * (.7 + .3 * np.sin(2 * np.pi * 31 * x))
def aullido(): x = ej(1.5); f = 260 + 260 * np.minimum(1, x / .35) - 120 * np.maximum(0, (x - .9) / .6); p = np.cumsum(f) / R; return (np.sin(2 * np.pi * p) + .35 * np.sin(4 * np.pi * p) + .12 * np.sin(6 * np.pi * p)) * np.minimum(1, x / .12) * np.minimum(1, (1.5 - x) / .5) * .5
def fuego_(d=2.2): s = ruido(d, 90, 900) * .7; x = ej(d)[:len(s)]; c = np.zeros(len(s)); [c.__setitem__(slice(i, i + 300), c[i:i + 300] + rng.uniform(-1, 1, len(c[i:i + 300])) * np.exp(-np.arange(len(c[i:i + 300])) / 60)) for i in rng.integers(0, len(s) - 400, 60)]; return (s * (1 + .3 * np.sin(x * 23)) + c * .5) * np.minimum(1, x / .05) * np.exp(-x * 1.4)
S = {
 'golpe': (lambda: suma((0, tambor(70, .4, 1.2)), (0, ruido(.12, 400, 3500) * env(.12, .001, 30))), .8),
 'pum': (lambda: suma((0, tambor(52, .6, .8)), (0, palo(.9))), .8),
 'cura': (lambda: suma(*[(i * .07, campana(m, .9) * .5) for i, m in enumerate((74, 78, 81, 86))]), .5),
 'nada': (lambda: suma((0, metal(1.1, 86) * .8), (.03, campana(93, 1.2) * .6)), .6),
 'brillo': (lambda: suma(*[(i * .055, campana(m, .8) * .4) for i, m in enumerate((81, 86, 88, 93, 98))]), .45),
 'glu': (lambda: suma(*[(i * .13, barre(260 + i * 40, 520 + i * 60, .1, 9) * .7) for i in range(4)]), .6),
 'tira': (lambda: viento(.4, 500, 3500), .7), 'vuela': (lambda: viento(.55, 300, 2600), .8),
 'mecha': (lambda: ruido(.65, 4000, 11000) * np.linspace(.3, 1, int(.65 * R)), .28),
 'boom': (lambda: suma((0, tambor(38, 1.6, 1.8) * 1.2), (0, ruido(1.4, 60, 1800) * env(1.4, .003, 4)), (.02, ruido(.5, 1500, 7000) * env(.5, .001, 11) * .5)), 1.),
 'vidrio': (lambda: suma((0, ruido(.25, 3500, 14000) * env(.25, .001, 22)), *[(i * .035, metal(.4, m) * .35) for i, m in enumerate((98, 103, 95, 107))]), .55),
 'fuego': (fuego_, .75), 'soga': (lambda: suma(*[(i * .17, viento(.22, 500, 2600) * .7) for i in range(4)]), .6), 'metal': (lambda: metal(.9, 74), .55),
 'hojas': (lambda: suma(*[(i * .06, ruido(.09, 2500, 9000) * env(.09, .005, 30) * .7) for i in range(6)]), .5),
 'clac': (lambda: suma((0, metal(.5, 66)), (0, palo(1.3)), (.04, tambor(85, .3, 1))), .85), 'filo': (lambda: suma((0, viento(.2, 2500, 10000, .3)), (.06, metal(.6, 91) * .4)), .6),
 'tiro': (lambda: suma((0, ruido(.3, 200, 7000) * env(.3, .001, 16) * 1.3), (0, tambor(60, .4, 1.4))), .8), 'sube': (lambda: suma((0, sube(.5) * .6), *[(.35 + i * .06, campana(m, 1.2) * .5) for i, m in enumerate((69, 74, 78, 81, 86))]), .7),
 'cuerno': (lambda: suma((0, bronce([50, 57], .5)), (.45, bronce([57, 62], 1.2) * 1.15)), .8), 'bzz': (zumba, .6), 'enjambre': (lambda: suma(*[(i * .13, zumba(1., 150 + 23 * (i * 5 % 7)) * .45) for i in range(6)]), .5),
 'aullido': (aullido, .55), 'lengua': (lambda: suma((0, barre(180, 900, .16, 3) * .7), (.16, ruido(.08, 500, 4000) * env(.08, .001, 40))), .7),
 'paso': (lambda: suma((0, ruido(.07, 300, 2200) * env(.07, .001, 55) * .8), (0, tambor(150, .1, .3) * .5)), .22), 'pisoton': (lambda: suma((0, tambor(64, .3, .9)), (0, ruido(.1, 200, 1500) * env(.1, .001, 40) * .6)), .4),
 'salta': (lambda: barre(170, 430, .22, 6), .35), 'aparece': (lambda: suma((0, viento(.5, 1500, 8000)), (.05, barre(400, 1500, .4, 5) * .4), (.32, campana(93, .8) * .4)), .5),
 'chispa': (lambda: suma((0, barre(1500, 320, .22, 9) * .6), (0, ruido(.25, 2500, 11000) * env(.25, .002, 16) * .8)), .5),
 'maldice': (lambda: suma((0, barre(520, 130, .5, 4) * .7), (.03, barre(551, 122, .5, 4) * .7), (.1, viento(.4, 300, 1800) * .5)), .5),
 'calla': (lambda: suma((0, barre(420, 90, .18, 12)), (.02, palo(.8))), .55), 'humo': (lambda: viento(.7, 150, 1600, .3), .55),
 'rama': (lambda: suma(*[(i * .05, ruido(.05, 700, 3500) * env(.05, .001, 60) * (.5 + .1 * i)) for i in range(5)]), .5),
 'escudo': (lambda: suma((0, metal(1.1, 62)), (0, tambor(70, .4, .8))), .6), 'envion': (lambda: suma(*[(i * .06, campana(m, .7) * .45) for i, m in enumerate((69, 74, 76, 81))]), .45),
 'grr': (lambda: ruido(.45, 90, 700) * (.55 + .45 * np.sign(np.sin(2 * np.pi * 34 * ej(.45)))) * np.sin(np.pi * ej(.45) / .45), .5), 'muerde': (lambda: suma((0, palo(1.2)), (.05, palo(1)), (.05, tambor(110, .2, .8) * .6)), .7),
 'croac': (lambda: np.concatenate([barre(210, 150, .13, 2) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 45 * ej(.13)))), np.zeros(1800), barre(230, 140, .22, 3) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 45 * ej(.22))))]), .5),
 'brota': (lambda: suma((0, ruido(.25, 150, 1500) * env(.25, .01, 10) * .8), (.08, barre(150, 520, .25, 6))), .5), 'rompe': (lambda: suma((0, palo(1.4)), (0, ruido(.3, 600, 5000) * env(.3, .001, 18)), (.07, palo(.8)), (.13, palo(.6))), .7),
 'cae': (lambda: suma((0, barre(330, 110, .4, 4) * .4), (.42, tambor(58, .5, 1.1)), (.55, palo(.5))), .65), 'fueguito': (lambda: suma((0, viento(.6, 200, 2200, .25)), (.05, ruido(.5, 80, 700) * env(.5, .02, 6) * .8)), .6),
 'turno': (lambda: suma((0, campana(76, .9) * .6), (.12, campana(81, 1.1) * .6)), .3), 'tic': (lambda: palo(.8), .35), 'tarde': (lambda: suma((0, campana(57, 1.6)), (.22, campana(56, 1.8)), (0, tambor(50, .8, .8) * .7)), .6),
 'gana': (lambda: suma(*[(t, bronce([m - 12, m], d) * .7) for t, m, d in ((0, 62, .3), (.2, 65, .3), (.4, 69, .3), (.62, 74, 1.5))], *[(t, campana(m, 1.6) * .4) for t, m in ((.62, 86), (.75, 90), (.88, 93))], (.62, tambor(46, 1.2, .8))), .7),
 'pierde': (lambda: suma(*[(t, bronce([m - 12, m], d) * .7) for t, m, d in ((0, 69, .4), (.35, 65, .4), (.7, 62, .4), (1.05, 57, 1.6))], (1.05, tambor(40, 1.4, .6))), .6)}

t, D, l = .1, {}, [np.zeros(int(.1 * R))]
for q, (f, g) in S.items():
    x = f(); x = x / np.abs(x).max() * g; k = np.abs(x) > .002; x = x[:len(x) - int(np.argmax(k[::-1]))]; x[-200:] *= np.linspace(1, 0, 200)
    D[q] = [round(t, 3), round(len(x) / R, 3)]; l += [x, np.zeros(int(.12 * R))]; t += len(x) / R + int(.12 * R) / R
s = np.concatenate(l); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(R), '-ac', '1', '-i', '-', '-b:a', '80k', f'{SALIDA}/efectos.mp3'], input=(np.clip(s, -1, 1) * 32767).astype('<i2').tobytes(), check=True)
json.dump(D, open(f'{SALIDA}/efectos.json', 'w')); print(len(D), 'sonidos', round(t, 1), 's')
