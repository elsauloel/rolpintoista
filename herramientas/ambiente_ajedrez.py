"""El sonido de ambiente del ajedrez, uno por escenario (dueño, 2026-12-26), todo hecho con cuentas (sin muestras de nadie). Lo toca taberna/musica-ajedrez.js (`ambiente`).
Cada mp3 trae un FONDO de 24 s que se repite sin que se note el empalme (con un pedacito de más, como los temas) y, atrás, los sonidos SUELTOS, que el juego tira de a uno, cada tanto y al azar:
así no se repite siempre igual. ambiente.json: {mapa: {nombre: [desde, dura]}}.
Uso: python3 herramientas/ambiente_ajedrez.py taberna/musica [mapa]   (con un mapa, rehace solo ese; con otra carpeta y `muestra` al final deja además un wav por escenario, como sonaría 24 s)"""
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
def cruje(d, f0, f1): x = ej(d); w = f0 + (f1 - f0) * x / d + 9 * np.sin(2 * np.pi * 3 * x); s = np.zeros(len(x)); p = np.cumsum(w) / R; g = np.flatnonzero(np.diff(np.floor(p))); s[g] = rng.uniform(.4, 1, len(g)); r = ej(.02); s = np.convolve(s, np.sin(2 * np.pi * 620 * r) * np.exp(-r * 260) + .6 * np.sin(2 * np.pi * 1130 * r) * np.exp(-r * 330))[:len(x)]; return s * np.sin(np.pi * x / d) ** .5
def pio(l):   # un canto: [(de, a, dura, silencio)]
    o = []
    for a, b, d, z in l: x = ej(d); f = a + (b - a) * (x / d); s = np.sin(2 * np.pi * np.cumsum(f) / R); o += [(s + .12 * np.sin(4 * np.pi * np.cumsum(f) / R)) * np.sin(np.pi * x / d) ** .8, np.zeros(int(z * R))]
    return np.concatenate(o)
def gota(f): x = ej(.12); return np.sin(2 * np.pi * np.cumsum(f * (1 + .55 * x / .12)) / R) * env(.12, .002, 30)

def bordes(d, a, b): x = ej(d); return np.minimum(1, x / a) * np.minimum(1, (d - x) / b).clip(0)
def mmm(m, d, m2=None):   # una sílaba redonda, como de flauta tapada
    x = ej(d); p = np.cumsum(hz(np.linspace(m, m if m2 is None else m2, len(x)))) / R; return (np.sin(2 * np.pi * p) + .28 * np.sin(4 * np.pi * p) + .12 * np.sin(6 * np.pi * p)) / 1.3 * bordes(d, .02, .05)
def tararea(o, voces, esc, v):   # la gente conversa sin palabras: frases cortas, algunas en pregunta
    for b, pan in voces:
        t = rng.uniform(0, 3); fin = t + LARGO - 1.2; g = v * rng.uniform(.6, 1)
        while t < fin:
            n = int(rng.integers(4, 10)); sube = rng.random() < .4; k = int(rng.integers(0, 3))
            for i in range(n):
                k = int(np.clip(k + rng.integers(-2, 3), 0, len(esc) - 1)); m = b + esc[k] + (3 if sube and i == n - 1 else 0); d = rng.uniform(.12, .26); pone(o, mmm(m, d, m + rng.uniform(-1.2, .6)), t, g * rng.uniform(.6, 1), pan); t += d * rng.uniform(.95, 1.4)
            t += rng.uniform(.7, 2.8)
def taberna():   # un murmullo suave, claramente digital (dueño, 2026-12-28: eligió la 2 de tres; el pub grabado le hacía «mucho ruido» y las voces de antes eran «creepy»)
    o = np.zeros((N, 2)); br = vuelta(70, 380, .6)
    for c, f in ((0, .3), (1, 2.1)): o[:, c] += br * ola(3, .6, f) * .0096   # el hogar: casi sin soplido (tapaba todo), con chispas
    for t in np.sort(rng.uniform(0, LARGO, 90)): pone(o, np.sin(2 * np.pi * rng.uniform(900, 2600) * ej(.02)) * env(.02, .0004, rng.uniform(150, 300)), t, rng.uniform(.15, 1) ** 2 * .24, rng.uniform(.1, .7))
    v = np.zeros((N, 2)); tararea(v, [(45, -.8), (50, .6), (53, -.3), (57, .3), (48, .8), (60, -.6), (43, 0)], [0, 2, 3, 5, 7], .32); v = np.stack([filtra(v[:, c], 140, 900) for c in (0, 1)], 1); o += (v + sum(np.roll(v[:, ::-1], int(d * R), 0) * g for d, g in ((.05, .5), (.11, .35), (.23, .2)))) * .8
    ja = lambda b, n, paso: lambda: lejos(suma(*[(i * paso, mmm(b + 5 - i * .8, .1, b + 3 - i * .8) * (1 - i / n * .5)) for i in range(n)]), .4, .8)
    return o, {'brindis': (lambda: lejos(suma((0, metal(.5, 93)), (.03, metal(.45, 97) * .8), (.05, palo(.7))), .25, .7), .5), 'jarra': (lambda: lejos(suma((0, tambor(120, .25, .9)), (.01, palo(1.))), .3, .6), .55), 'risa': (ja(58, 5, .15), .32), 'risota': (ja(51, 4, .18), .32),
        'laud': (lambda: lejos(suma(*[(i * .18, cuerda(m, .5, 5)) for i, m in enumerate((62, 66, 69, 67))]), .4, .9), .32), 'puerta': (lambda: lejos(suma((0, cruje(1.2, 28, 60)), (1.25, tambor(75, .4, .8))), .3, .8), .42),
        'monedas': (lambda: lejos(suma(*[(i * .07 + rng.uniform(0, .03), metal(.25, 100 + int(rng.integers(0, 9))) * rng.uniform(.4, 1)) for i in range(5)]), .25, .5), .3), 'lena': (lambda: lejos(suma((0, palo(1.2)), *[(.08 + i * .05, palo(.5)) for i in range(5)]), .25, .6), .45)}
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

J = pathlib.Path(SALIDA) / 'ambiente.json'; D = json.loads(J.read_text()) if J.exists() else {}; solo = [q for q in ('taberna', 'bosque', 'templo') if q in sys.argv]
for q, f in (('taberna', taberna), ('bosque', bosque), ('templo', templo)):
    if solo and q not in solo: continue
    rng = np.random.default_rng(8 if q == 'taberna' else 29)   # (cada uno con su azar: rehacer uno no cambia a los otros)
    o, S = f(); o *= .05 / np.sqrt((o ** 2).mean()); o = np.tanh(o * 1.5) / 1.5   # (el fondo va bajito: la música y las jugadas, siempre por arriba)
    m = int(AIRE * R); e = np.concatenate([o[-m:], o, o[:int(.5 * R)]]); l = [e, np.zeros((int(.2 * R), 2))]; t = sum(map(len, l)) / R; D[q] = {}; M = o.copy(); cuando = 1.5
    for n, (g, v) in S.items():
        x = g(); x = x / np.abs(x).max() * v; k = np.abs(x) > .0015; x = x[:len(x) - int(np.argmax(k[::-1]))]; z = min(2000, len(x) // 4); x[-z:] *= np.linspace(1, 0, z); D[q][n] = [round(t, 3), round(len(x) / R, 3)]
        l += [np.stack([x, x], 1), np.zeros((int(.15 * R), 2))]; t += len(x) / R + int(.15 * R) / R; pone(M, x, cuando, .4, rng.uniform(-.7, .7)); cuando += 2.8
    s = np.concatenate(l); print(q, round(t, 1), 's · pico del fondo', round(np.abs(o).max(), 2), '· empalme', round(float(np.abs(o[0] - o[-1]).max()), 4))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(R), '-ac', '2', '-i', '-', '-b:a', '80k', f'{SALIDA}/ambiente-{q}.mp3'], input=(np.clip(s, -1, 1) * 32767).astype('<i2').tobytes(), check=True)
    if sys.argv[-1] == 'muestra': w = wave.open(f'{SALIDA}/muestra-{q}.wav', 'wb'); w.setparams((2, 2, R, 0, 'NONE', '')); w.writeframes((np.clip(M * 2.2, -1, 1) * 32767).astype('<i2').tobytes()); w.close()
J.write_text(json.dumps(D))
