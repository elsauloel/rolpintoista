"""El sonido de ambiente del ajedrez, uno por escenario (dueño, 2026-12-26), hecho con cuentas (sin muestras de nadie). Lo toca taberna/musica-ajedrez.js (`ambiente`).
Cada mp3 trae un FONDO de 24 s que se repite sin que se note el empalme (con un pedacito de más, como los temas) y, atrás, los sonidos SUELTOS, que el juego tira de a uno, cada tanto y al azar:
así no se repite siempre igual. ambiente.json: {mapa: {nombre: [desde, dura]}}.
Uso: python3 herramientas/ambiente_ajedrez.py taberna/musica   (con otra carpeta y `muestra` al final deja además un wav por escenario, como sonaría 24 s)"""
import sys, json, subprocess, pathlib, wave, numpy as np
SALIDA = sys.argv[1]; src = pathlib.Path(__file__).with_name('efectos_ajedrez.py').read_text(); exec(src[src.index('import sys'):src.index('S = {')].replace('SALIDA = sys.argv[1]; ', ''))   # (los mismos instrumentos)
LARGO, AIRE = 24., .15; N = int(LARGO * R); T = np.arange(N) / R; rng = np.random.default_rng(29)
def vuelta(a, b, cae=0.):   # ruido que cierra en círculo; `cae` lo hace más grave
    q = np.fft.rfftfreq(N, 1 / R); f = np.fft.rfft(rng.standard_normal(N)); w = np.clip((q - a * .7) / (a * .3 + 1), 0, 1) * np.clip((b * 1.3 - q) / (b * .3), 0, 1); s = np.fft.irfft(f * w / np.maximum(q, 50) ** cae, N); return s / s.std()
def ola(k, piso=.3, fase=None):   # sube y baja despacio, también en círculo: k vueltas en los 24 s, con otra encima para que no sea pareja
    f = rng.uniform(0, 6.28) if fase is None else fase; m = .5 + .3 * np.sin(2 * np.pi * k * T / LARGO + f) + .2 * np.sin(2 * np.pi * (k * 2 + 1) * T / LARGO + 2 * f); return piso + (1 - piso) * np.clip(m, 0, 1)
def pone(o, s, t, v=1., pan=0.): i = (int(t * R) + np.arange(len(s))) % N; np.add.at(o, i, np.stack([s * v * (1 - max(0, pan)), s * v * (1 + min(0, pan))], 1))
def filtra(s, a, b): q = np.fft.rfftfreq(len(s), 1 / R); f = np.fft.rfft(s); return np.fft.irfft(f * np.clip(q / a, 0, 1) ** 2 / (1 + (q / b) ** 4), len(s))
def lejos(s, sala, d=1.6):   # la cola de un lugar grande
    n = int(d * R); c = ruido(d, 250, 3200) * np.exp(-ej(d) * 4.6 / d); m = len(s) + n; k = 1 << (m - 1).bit_length(); w = np.fft.irfft(np.fft.rfft(s, k) * np.fft.rfft(c, k), k)[:m]; o = np.zeros(m); o[:len(s)] = s; return o / (np.abs(s).max() + 1e-9) + w / (np.abs(w).max() + 1e-9) * sala
def silaba(f, d, voc):   # un pedacito de voz sin palabras: la garganta y dos resonancias
    x = ej(d); p = np.cumsum(f * (1 + .05 * np.sin(2 * np.pi * rng.uniform(1, 3) * x + rng.uniform(0, 6)) - .12 * x / d)) / R; s = sum(np.sin(2 * np.pi * k * p) * (np.exp(-((k * f - voc[0]) / 130) ** 2) + .45 * np.exp(-((k * f - voc[1]) / 190) ** 2) + .12 / k) for k in range(1, 18)); return s * np.sin(np.pi * x / d) ** .7
VOC = [(700, 1150), (480, 1750), (320, 2100), (500, 950), (350, 800)]
def charla(o, v):   # varias mesas hablando a la vez, sin que se entienda nada
    for q in range(9):
        f = rng.choice([98, 112, 126, 140, 178, 205]); pan = rng.uniform(-.8, .8); t = rng.uniform(0, 3); fin = t + LARGO - 1.5; g = v * rng.uniform(.5, 1)
        while t < fin:
            for _ in range(rng.integers(3, 11)):
                d = rng.uniform(.09, .24); pone(o, silaba(f * rng.uniform(.88, 1.2), d, VOC[rng.integers(5)]), t, g * rng.uniform(.5, 1), pan); t += d * rng.uniform(.8, 1.15)
            t += rng.uniform(.5, 2.6)
def risa(f, n): return suma(*[(i * .17 + .01 * i * i / n, silaba(f * (1.25 - .05 * i), .13, (700, 1150)) * (1 - i / n * .6) + ruido(.13, 500, 2500) * np.sin(np.pi * ej(.13) / .13) * .12) for i in range(n)])
def cruje(d, f0, f1): x = ej(d); w = f0 + (f1 - f0) * x / d + 9 * np.sin(2 * np.pi * 3 * x); s = np.zeros(len(x)); p = np.cumsum(w) / R; g = np.flatnonzero(np.diff(np.floor(p))); s[g] = rng.uniform(.4, 1, len(g)); r = ej(.02); s = np.convolve(s, np.sin(2 * np.pi * 620 * r) * np.exp(-r * 260) + .6 * np.sin(2 * np.pi * 1130 * r) * np.exp(-r * 330))[:len(x)]; return s * np.sin(np.pi * x / d) ** .5
def pio(l):   # un canto: [(de, a, dura, silencio)]
    o = []
    for a, b, d, z in l: x = ej(d); f = a + (b - a) * (x / d); s = np.sin(2 * np.pi * np.cumsum(f) / R); o += [(s + .12 * np.sin(4 * np.pi * np.cumsum(f) / R)) * np.sin(np.pi * x / d) ** .8, np.zeros(int(z * R))]
    return np.concatenate(o)
def gota(f): x = ej(.12); return np.sin(2 * np.pi * np.cumsum(f * (1 + .55 * x / .12)) / R) * env(.12, .002, 30)

def taberna():
    o = np.zeros((N, 2)); br = vuelta(70, 420, .6)
    for c, f in ((0, .3), (1, 2.1)): o[:, c] += br * ola(3, .6, f) * .3   # el hogar
    for t in np.sort(rng.uniform(0, LARGO, 120)): pone(o, ruido(.03, 900, 6500) * env(.03, .0004, rng.uniform(110, 260)), t, rng.uniform(.15, 1.) ** 2 * 1.3, rng.uniform(.1, .7))
    v = np.zeros((N, 2)); charla(v, .5); v = np.stack([filtra(v[:, c], 160, 1100) for c in (0, 1)], 1); k = int(.043 * R); o += v + np.roll(v[:, ::-1], k, 0) * .5 + np.roll(v, 2 * k, 0) * .3
    return o, {'brindis': (lambda: lejos(suma((0, metal(.5, 93)), (.03, metal(.45, 97) * .8), (.05, palo(.7))), .25, .7), .5), 'jarra': (lambda: lejos(suma((0, tambor(120, .25, .9)), (.01, palo(1.))), .3, .6), .55), 'risa': (lambda: lejos(filtra(risa(150, 6), 150, 1500), .6, .8), .42),
        'risota': (lambda: lejos(filtra(risa(112, 8), 120, 1300), .6, .8), .45), 'silla': (lambda: lejos(cruje(.7, 46, 85), .3, .6), .4), 'puerta': (lambda: lejos(suma((0, cruje(1.2, 28, 60)), (1.25, tambor(75, .4, .8))), .3, .8), .42),
        'monedas': (lambda: lejos(suma(*[(i * .07 + rng.uniform(0, .03), metal(.25, 100 + int(rng.integers(0, 9))) * rng.uniform(.4, 1)) for i in range(5)]), .25, .5), .3), 'lena': (lambda: lejos(suma((0, palo(1.2)), (.06, ruido(.4, 200, 2500) * env(.4, .004, 9) * .6), *[(.1 + i * .05, palo(.5)) for i in range(5)]), .25, .6), .5)}
def bosque():
    o = np.zeros((N, 2)); g = vuelta(130, 1500, .8)
    for c, f in ((0, .4), (1, 1.5)): o[:, c] += g * ola(2, .25, f) * .5 + vuelta(1300, 7000, .6) * ola(3, .12, f + .4) ** 1.5 * .5   # el viento y las hojas
    for t in np.sort(rng.uniform(0, LARGO, 26)): pone(o, ruido(.08, 2500, 8000) * env(.08, .01, 45), t, rng.uniform(.1, .5), rng.uniform(-.8, .8))
    for t, k in ((2.3, 5), (9.1, 4), (15.6, 6), (20.4, 4)): pone(o, pio([(5200, 4700, .05, .07)] * k), t, .22, rng.uniform(-.9, .9))   # un pajarito, muy lejos
    return o, {'zorzal': (lambda: lejos(pio([(2300, 2700, .14, .05), (2900, 2400, .18, .06), (2500, 3100, .12, .04), (3200, 2700, .22, 0)]), .45, .9), .42), 'chingolo': (lambda: lejos(pio([(3900, 3900, .2, .06), (4500, 3500, .16, .05)] + [(4100, 3700, .035, .025)] * 6), .4, .8), .34),
        'benteveo': (lambda: lejos(pio([(2100, 2900, .13, .09), (2900, 2500, .11, .06), (3000, 2100, .34, 0)]), .45, .9), .42), 'carpintero': (lambda: lejos(suma(*[(i * .055, palo(1 - .05 * i)) for i in range(11)]), .7, .9), .4), 'cucu': (lambda: lejos(pio([(690, 670, .2, .16), (560, 540, .32, .7), (690, 670, .2, .16), (560, 540, .32, 0)]), .55, 1.1), .26),
        'ramita': (lambda: lejos(suma((0, palo(1.2)), (.05, palo(.6)), (.1, ruido(.3, 2500, 8000) * env(.3, .02, 14) * .3)), .35, .6), .42), 'rafaga': (lambda: viento(3.2, 1200, 6500, .45), .3)}
def templo():
    o = np.zeros((N, 2)); a = vuelta(110, 420, .3)
    for c, f in ((0, .2), (1, 1.9)): o[:, c] += a * ola(2, .45, f) * .55 + vuelta(480, 560) * ola(3, .0, f) ** 2 * .3 + vuelta(760, 830) * ola(4, .0, f + 2) ** 3 * .22   # el aire de abajo y el viento que silba por las grietas
    for t, f in ((1.7, 1150), (5.9, 980), (8.2, 1150), (12.8, 1240), (16.1, 980), (19.7, 1150), (22.6, 1080)): pone(o, lejos(gota(f), .5, 1.8), t, .34, rng.uniform(-.8, .8))
    return o, {'gotas': (lambda: lejos(suma((0, gota(900)), (.34, gota(1100) * .7), (.55, gota(760) * .5)), .6, 2.2), .45), 'piedritas': (lambda: lejos(suma(*[(.07 * i + rng.uniform(0, .06), ruido(.05, 500, 3200) * env(.05, .0008, 70) * rng.uniform(.3, 1)) for i in range(9)]), .6, 1.8), .42),
        'losa': (lambda: lejos(suma((0, ruido(1.3, 60, 480) * np.sin(np.pi * ej(1.3) / 1.3) * (.6 + .4 * np.sin(2 * np.pi * 17 * ej(1.3)))), (1.25, tambor(55, .5, 1.))), .6, 2.), .45), 'alas': (lambda: lejos(suma(*[(i * .075 + .002 * i, ruido(.05, 350, 2600) * np.sin(np.pi * ej(.05) / .05) * np.sin(np.pi * (i + 1) / 15)) for i in range(14)]), .5, 1.5), .36),
        'silbido': (lambda: lejos(ruido(3., 560, 640) * np.sin(np.pi * ej(3.) / 3.) ** 2, .7, 2.), .26), 'campanita': (lambda: lejos(suma((0, campana(74, 2.2)), (.9, campana(74, 2.) * .4)), .7, 2.4), .26), 'eco': (lambda: lejos(tambor(48, .8, .3), .9, 2.6), .42), 'susurro': (lambda: lejos(filtra(suma(*[(i * .16, ruido(.14, 1200, 5200) * np.sin(np.pi * ej(.14) / .14) * rng.uniform(.4, 1)) for i in range(7)]), 800, 4200), .8, 2.), .2)}

D = {}
for q, f in (('taberna', taberna), ('bosque', bosque), ('templo', templo)):
    o, S = f(); o *= .05 / np.sqrt((o ** 2).mean()); o = np.tanh(o * 1.5) / 1.5   # (el fondo va bajito: la música y las jugadas, siempre por arriba)
    m = int(AIRE * R); e = np.concatenate([o[-m:], o, o[:int(.5 * R)]]); l = [e, np.zeros((int(.2 * R), 2))]; t = sum(map(len, l)) / R; D[q] = {}; M = o.copy(); cuando = 1.5
    for n, (g, v) in S.items():
        x = g(); x = x / np.abs(x).max() * v; k = np.abs(x) > .0015; x = x[:len(x) - int(np.argmax(k[::-1]))]; z = min(2000, len(x) // 4); x[-z:] *= np.linspace(1, 0, z); D[q][n] = [round(t, 3), round(len(x) / R, 3)]
        l += [np.stack([x, x], 1), np.zeros((int(.15 * R), 2))]; t += len(x) / R + int(.15 * R) / R; pone(M, x, cuando, .4, rng.uniform(-.7, .7)); cuando += 2.8
    s = np.concatenate(l); print(q, round(t, 1), 's · pico del fondo', round(np.abs(o).max(), 2), '· empalme', round(float(np.abs(o[0] - o[-1]).max()), 4))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(R), '-ac', '2', '-i', '-', '-b:a', '80k', f'{SALIDA}/ambiente-{q}.mp3'], input=(np.clip(s, -1, 1) * 32767).astype('<i2').tobytes(), check=True)
    if sys.argv[-1] == 'muestra': w = wave.open(f'{SALIDA}/muestra-{q}.wav', 'wb'); w.setparams((2, 2, R, 0, 'NONE', '')); w.writeframes((np.clip(M * 2.2, -1, 1) * 32767).astype('<i2').tobytes()); w.close()
json.dump(D, open(f'{SALIDA}/ambiente.json', 'w'))
