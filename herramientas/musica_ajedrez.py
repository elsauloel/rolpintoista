"""Los temas del ajedrez, con los mismos instrumentos y acordes del tráiler (todo hecho con cuentas). Los loops cierran en círculo: lo que suena al final sigue en el principio.
Uso: python3 herramientas/musica_ajedrez.py <carpeta> (hace falta numpy). Con ffmpeg deja además los mp3 que usa el juego (van en taberna/musica/, los toca taberna/musica-ajedrez.js)."""
import sys, wave, json, numpy as np
R = 44100; rng = np.random.default_rng(11); SAL = (sys.argv + ['temas'])[1]
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
ej = lambda d: np.arange(int(d * R)) / R

class Pista:
    def __init__(s, dur, loop=True): s.n = int(round(dur * R)); s.loop = loop; s.b = np.zeros((s.n, 2))
    def pon(s, x, t, v=1., pan=0.):
        i = int(t * R); e = np.stack([x * v * (1 - max(0, pan)), x * v * (1 + min(0, pan))], 1)
        if s.loop: np.add.at(s.b, (i + np.arange(len(e))) % s.n, e)
        else: e = e[:max(0, s.n - i)]; s.b[i:i + len(e)] += e
    def cierra(s, rms, sala=1.):
        o = s.b.copy()
        for d, g in ((.041, .22), (.083, .16), (.137, .1), (.211, .06)):
            k = int(d * R); c = np.roll(s.b, k, 0)
            if not s.loop: c[:k] = 0
            o += c[:, ::-1] * g * sala
        o *= rms / np.sqrt((o ** 2).mean()); return np.tanh(o * 1.15) / 1.15

def env(d, sube, cae): x = ej(d); return np.minimum(1, x / sube) * np.exp(-x * cae)
def ruido(d, a, b):
    m = int(d * R); f = np.fft.rfft(rng.standard_normal(m)); q = np.fft.rfftfreq(m, 1 / R); f[(q < a) | (q > b)] = 0; s = np.fft.irfft(f, m); return s / np.abs(s).max()
def tambor(f=62, d=1., g=.5):
    x = ej(d); return np.sin(2 * np.pi * (f * x + f * 1.1 * (1 - np.exp(-x * 26)) / 26)) * env(d, .002, 5.2) + g * ruido(d, 90, 1400) * env(d, .001, 42)
def palo(v=1): return ruido(.05, 900, 5200) * env(.05, .0005, 75) * v
def pandero(d=.12): return ruido(d, 4500, 11000) * env(d, .001, 34)
_c = {}
def cuerda(m, d, cae=2.4):
    k = (m, round(d, 3), cae)
    if k not in _c:
        f = hz(m); p = int(R / f); r = (p + .5) * f / R; N = int(d * R * r) + p + 2; b = np.convolve(rng.uniform(-1, 1, p), np.ones(3) / 3, 'same'); b -= b.mean(); o = np.empty(N)
        for i in range(0, N, p): o[i:i + p] = b[:min(p, N - i)]; b = .5 * (b + np.roll(b, 1)) * .998
        x = ej(d); s = np.interp(np.arange(len(x)) * r, np.arange(N), o); _c[k] = s / np.abs(s).max() * np.exp(-x * cae) * np.minimum(1, (d - x) / .03)
    return _c[k]
def coro(ms, d, sube=.1, baja=.2, brillo=1.5):
    x = ej(d); s = sum(np.sin(2 * np.pi * hz(m) * k * x * (1 + dt)) / k ** brillo for m in ms for k in range(1, 6) for dt in (-.0025, 0, .0025)); return s / np.abs(s).max() * np.minimum(1, x / sube) * np.minimum(1, (d - x) / baja)
def bronce(ms, d):                    # un cuerno grave, que se abre
    x = ej(d); a = np.minimum(1, x / .06) * np.minimum(1, (d - x) / .15) * np.exp(-x * .9); s = sum(np.sin(2 * np.pi * hz(m) * k * x + .3 * k) * np.exp(-k * .33 * (1 + 1.6 * np.exp(-x * 9))) for m in ms for k in range(1, 12)); return s / np.abs(s).max() * a
def arco(m, d):                       # violín corto, para el ostinato
    x = ej(d); s = sum(np.sin(2 * np.pi * hz(m) * k * x * (1 + dt)) / k for k in range(1, 9) for dt in (-.002, .002)); return s / np.abs(s).max() * np.minimum(1, x / .012) * np.minimum(1, (d - x) / .04) * np.exp(-x * 4)
def campana(m, d=1.6): x = ej(d); return sum(np.sin(2 * np.pi * hz(m) * k * x) * a * np.exp(-x * c) for k, a, c in ((1, 1, 2.6), (2.01, .5, 4), (2.76, .3, 6), (5.4, .15, 11))) / 1.9 * np.minimum(1, x / .001)
def sube(d, a=300, b=5200): s = ruido(d, a, b); return s * np.linspace(0, 1, len(s)) ** 3

# Acordes: (bajo, [notas])
AC = {'Dm': (38, [50, 57, 62]), 'Bb': (34, [46, 53, 58]), 'F': (41, [53, 57, 60]), 'C': (36, [48, 55, 60]), 'Gm': (43, [50, 55, 58]), 'Am': (45, [52, 57, 60]), 'A': (45, [49, 57, 64]), 'Eb': (39, [51, 55, 58])}
# Los dibujos del tráiler: 32 pasos, 8 por acorde.
M2 = [74, 69, 65, 69, 74, 77, 74, 69, 70, 65, 62, 65, 70, 74, 70, 65, 72, 69, 65, 69, 72, 77, 72, 69, 72, 67, 64, 67, 72, 76, 79, 81]
MEL = [62, 65, 69, 65, 67, 65, 64, 62, 64, 65, 69, 72, 69]

def acordes(p, t, s, l, vb=.24, vc=.1, cad=4, coros=True):
    """l: 4 acordes, 8 pasos cada uno."""
    for i, a in enumerate(l):
        b, n = AC[a]
        for k in range(0, 8, cad): p.pon(cuerda(b, 1.3, 2.0), t + (i * 8 + k) * s, vb * (1 if k == 0 else .75))
        if coros: p.pon(coro(n, 8 * s + .15, .15, .2), t + i * 8 * s, vc)
def suave(p, t, s, v=1.):             # el tambor del bosque
    for i in range(32):
        if i % 8 in (0, 4): p.pon(tambor(62, .9), t + i * s, .4 * v, -.15)
        elif i % 8 in (3, 7): p.pon(tambor(84, .7), t + i * s, .22 * v, .2)
def marcha(p, t, s, v=1.):            # el del repaso de las fichas
    for i in range(32): k = i % 4; p.pon(tambor(60, .7) if k == 0 else tambor(92 if k == 2 else 120, .3), t + i * s, (.5 if k == 0 else .28 if k == 2 else .14) * v, .3 if i % 2 else -.3)
def notas(p, t, s, l, v, pan=0, oct=0, cae=2.4, f=cuerda, larga=1.):
    for m, d in l:
        if m: p.pon(f(m + oct, max(.35, d * s * larga), cae) if f is cuerda else f(m + oct, d * s * larga), t, v, pan)
        t += d * s
def arpegio(p, t, s, l, v, cae=4, oct=0):
    for i, m in enumerate(l):
        if m: p.pon(cuerda(m + oct, .7, cae), t + i * s, v * (1.15 if i % 8 == 0 else 1), -.4 if i % 2 else .4)

# ---------- 1. El menú ----------
def menu():
    s = .2156; C = 32 * s; p = Pista(11 * C); t = 0
    T4 = ['Dm', 'Bb', 'F', 'C']; U = ['Gm', 'Dm', 'Bb', 'Am']
    bosque = [(62, 1), (65, 1), (69, 1), (65, 1), (67, 1), (65, 1), (64, 1), (62, 1), (64, 1), (65, 1), (69, 1), (72, 1), (69, 4), (0, 4), (69, 1), (67, 1), (65, 1), (64, 1), (65, 2), (62, 2), (64, 1), (60, 1), (64, 1), (67, 1)]
    canto = [(69, 6), (67, 2), (65, 4), (62, 4), (69, 3), (70, 1), (72, 4), (67, 6), (64, 2)]
    canto2 = [(70, 6), (69, 2), (65, 4), (69, 4), (74, 6), (70, 2), (69, 4), (64, 4)]
    # (la vuelta: una idea, otra, un respiro, y crece de nuevo)
    suave(p, t, s, .8); p.pon(coro([38, 45, 50], C + .4, .9, .6), t, .12); notas(p, t + s, s, bosque[:-1], .22); t += C                      # el bosque
    suave(p, t, s); acordes(p, t, s, T4, .16, .08, 8); notas(p, t, s, bosque, .22); t += C
    marcha(p, t, s, .75); acordes(p, t, s, T4); arpegio(p, t, s, M2, .13); t += C                                                             # el repaso
    marcha(p, t, s, .9); acordes(p, t, s, T4); arpegio(p, t, s, M2, .11); notas(p, t, s, canto, .24, .1, 0, 1.2); t += C
    suave(p, t, s, .9); acordes(p, t, s, U, .22, .13, 8); notas(p, t, s, canto2, .26, -.1, 0, 1.2); t += C                                    # otra idea
    suave(p, t, s, .9); acordes(p, t, s, U, .22, .13, 8); notas(p, t, s, canto2, .2, -.1, 0, 1.2); arpegio(p, t, s, [m if i % 2 == 0 else 0 for i, m in enumerate([62, 0, 67, 0, 70, 0, 67, 0, 62, 0, 65, 0, 69, 0, 65, 0, 58, 0, 62, 0, 65, 0, 62, 0, 60, 0, 64, 0, 69, 0, 64, 0])], .12, 3, 12); t += C
    p.pon(coro([38, 45, 53], C + .4, .8, .8), t, .13); notas(p, t, s, [(62, 4), (65, 4), (69, 8), (67, 4), (64, 4), (62, 8)], .24, 0, 0, 1.); [p.pon(tambor(56, 1.2, .2), t + q * s, .32) for q in (0, 16)]; t += C   # respiro
    suave(p, t, s, .7); acordes(p, t, s, T4, .18, .08, 8); arpegio(p, t, s, [m if i % 2 == 0 else 0 for i, m in enumerate(M2)], .15, 3); t += C
    marcha(p, t, s); acordes(p, t, s, T4); arpegio(p, t, s, M2, .13); t += C
    marcha(p, t, s); acordes(p, t, s, T4, .26, .12); arpegio(p, t, s, M2, .12); notas(p, t, s, canto, .26, .1, 12, 1.4); [p.pon(pandero(), t + i * s, .05, .3) for i in range(2, 32, 4)]; t += C
    suave(p, t, s, .8); p.pon(coro([38, 45, 50], C + .3, .5, .9), t, .12); notas(p, t, s, bosque[:13] + [(0, 4), (62, 6), (0, 6)], .2, 0, 0, 1.8); t += C   # se va calmando y vuelve a empezar
    return p.cierra(.12), p.n / R
# ---------- 2. ¡Empieza la partida! (el final del tráiler) ----------
def empieza():
    p = Pista(5.6, False); T = 1.72
    for t in (0, .25, .5, .75, 1., 1.25, 1.5, 1.61): p.pon(tambor(62 + t * 12, .7), t, .5)
    p.pon(sube(1.6), .1, .12); p.pon(tambor(36, 2.6, 1), T, 1.); p.pon(ruido(2.4, 2500, 9000) * env(2.4, .004, 2.2), T, .1); p.pon(coro([38, 45, 50, 57, 62], 3.7, .03, 1.6), T, .3)
    for i, m in enumerate((50, 57, 62, 69)): p.pon(cuerda(m, 2.7, 1.2), T + .02 + i * .03, .3, i * .2 - .3)
    for i, m in enumerate((69, 65, 64, 62)): p.pon(cuerda(m, 1.9, 1.6), T + .75 + i * .25, .26, .2 - i * .15)
    return p.cierra(.15), p.n / R
# ---------- 3. La pelea: tres capas que duran lo mismo y se van sumando ----------
def pelea():
    s = .188; C = 32 * s; P = [Pista(8 * C) for _ in range(3)]; a, b, c = P
    G1 = ['Dm', 'Dm', 'Bb', 'C']; G2 = ['F', 'C', 'Gm', 'Am']; pl = [G1, G1, G2, G2, G1, ['Bb', 'C', 'Dm', 'Dm'], G2, ['Bb', 'C', 'A', 'A']]
    riff = [62, 0, 62, 65, 0, 64, 62, 0, 62, 0, 62, 67, 0, 65, 64, 0, 62, 0, 62, 65, 0, 69, 67, 0, 64, 0, 64, 67, 0, 65, 64, 60]
    tema = [(74, 3), (72, 1), (69, 4), (0, 2), (69, 2), (72, 2), (74, 2), (77, 3), (76, 1), (74, 4), (72, 3), (74, 1), (76, 4)]
    tema2 = [(81, 3), (79, 1), (77, 4), (76, 3), (77, 1), (79, 4), (74, 3), (77, 1), (82, 4), (81, 4), (76, 4)]
    fin = [(74, 4), (77, 4), (76, 4), (79, 4), (81, 6), (79, 1), (77, 1), (76, 4), (73, 4)]
    for q, l in enumerate(pl):
        t = q * C; aire = q in (2, 6)
        # a: el pulso. Bajo, tambor grave y una guitarra apagada.
        for i, ac in enumerate(l):
            for k in (0, 3, 6): a.pon(cuerda(AC[ac][0], .9, 3.2), t + (i * 8 + k) * s, .3 if k == 0 else .22)
        for i in range(0, 32, 8): a.pon(tambor(56, .9), t + i * s, .5); a.pon(tambor(78, .5), t + (i + 6) * s, .24, .2)
        for i in range(4, 32, 8): a.pon(palo(), t + i * s, .16, .3)
        if q % 2 == 0 or q > 4: arpegio(a, t, s, [m if q < 2 or q == 4 else 0 for m in riff], .13, 6)
        # b: la melodía y los tambores de marcha. En los compases de aire, descansa.
        if not aire: marcha(b, t, s, .75)
        if q in (1, 4): notas(b, t, s, tema, .26, .1, 0, 1.6); notas(b, t, s, tema, .1, -.3, -12, 1.6)
        if q == 3: notas(b, t, s, tema2, .26, .1, 0, 1.6)
        if q == 5: arpegio(b, t, s, M2[8:16] + M2[24:] + M2[:16], .15)
        if q == 7: notas(b, t, s, fin, .27, .1, 0, 1.6)
        for i, ac in enumerate(l): b.pon(coro(AC[ac][1], 8 * s + .15, .12, .2), t + i * 8 * s, .1 if not aire else .16)
        # c: la tensión. Violines cortos, cuerno grave y tambores apretados.
        for i, ac in enumerate(l):
            n = AC[ac][1]; f = [n[0] + 12, n[1] + 12, n[2] + 12, n[1] + 12]
            for k in range(8): c.pon(arco(f[k % 4], s * .9), t + (i * 8 + k) * s, .15 if k % 4 == 0 else .1, -.35 if k % 2 else .35)
            if i in (0, 2): c.pon(bronce([AC[ac][0], AC[ac][0] + 12], 7 * s), t + i * 8 * s, .3)
        for i in range(32):
            if i % 8 in (0, 2, 3, 6): c.pon(tambor(66 if i % 8 == 0 else 100, .45, .8), t + i * s, .4 if i % 8 == 0 else .22, .35 if i % 2 else -.35)
            if i % 2: c.pon(pandero(.08), t + i * s, .06, .2)
        if q % 4 == 3: c.pon(sube(8 * s), t + 24 * s, .14)
    # (mismo volumen relativo entre las tres: se miden juntas)
    k = [.085, .075, .085]; return [x.cierra(v) for x, v in zip(P, k)], P[0].n / R
# ---------- 4. ¡Fuego! ----------
def fuego():
    s = .148; C = 32 * s; p = Pista(10 * C)
    H1 = ['Dm', 'Dm', 'Eb', 'Dm']; H2 = ['Bb', 'C', 'Dm', 'A']; H3 = ['Gm', 'Dm', 'Eb', 'A']; pl = [H1, H1, H2, H2, H3, H3, H1, H1, H2, H3]
    grito = [(74, 6), (75, 2), (74, 6), (69, 2), (75, 4), (79, 4), (77, 2), (75, 2), (74, 4)]
    sube1 = [(74, 3), (77, 3), (82, 2), (79, 3), (76, 3), (84, 2), (81, 3), (77, 3), (74, 2), (76, 4), (73, 4)]
    corre = [(79, 2), (77, 1), (75, 1), (74, 4), (77, 2), (74, 1), (72, 1), (69, 4), (75, 2), (74, 1), (72, 1), (70, 4), (73, 2), (76, 2), (79, 2), (81, 2)]
    for q, l in enumerate(pl):
        t = q * C; respira = q == 6
        for i, ac in enumerate(l):
            b, n = AC[ac]; f = [n[0] + 12, n[2] + 12, n[1] + 12, n[2] + 12]
            for k in range(8):
                p.pon(arco(f[k % 4], s * .92), t + (i * 8 + k) * s, .15 if k % 4 == 0 else .11, -.35 if k % 2 else .35)
                if not respira: p.pon(cuerda(b if k % 4 else b, .5, 5), t + (i * 8 + k) * s, .26 if k in (0, 3, 6) else .13)
            if not respira and i in (0, 2): p.pon(bronce([b, b + 7, b + 12], 7.5 * s), t + i * 8 * s, .3)
            p.pon(coro(n, 8 * s + .1, .06, .12), t + i * 8 * s, .09)
        for i in range(32):
            k = i % 16
            if respira:
                if i % 8 in (0, 1): p.pon(tambor(50, .8, .3), t + i * s, .5 if i % 8 == 0 else .32)
                continue
            if k in (0, 6, 10): p.pon(tambor(54, .7, .8), t + i * s, .55)
            if k in (4, 12): p.pon(tambor(88, .4, 1.), t + i * s, .42); p.pon(palo(), t + i * s, .16)
            if k in (2, 3, 7, 11, 14, 15): p.pon(tambor(112 + 6 * (k % 4), .26, .7), t + i * s, .2, .45 if i % 2 else -.45)
            if i % 2 == 0: p.pon(pandero(.07), t + i * s, .07, .25)
        for i in (0, 16): p.pon(campana(74 if q % 2 == 0 else 69), t + i * s, .13 if not respira else .2, .15)         # la campana de incendio
        if q in (1, 7): notas(p, t, s, grito, .22, 0, 0, 1.4); notas(p, t, s, grito, .12, 0, 0, f=arco, larga=1.)
        if q in (2, 3, 8): notas(p, t, s, sube1, .23, 0, 0 if q != 3 else 0, 1.4)
        if q == 3: notas(p, t, s, sube1, .12, .3, 12, 2.)
        if q in (4, 5, 9): notas(p, t, s, corre, .23, 0, 0, 2.)
        if q in (1, 3, 5, 6, 9): p.pon(sube(10 * s), t + 22 * s, .16)
    return p.cierra(.17), p.n / R

# ---------- 5. El golpe con el que se prende ----------
def prende():
    p = Pista(2.6, False); p.pon(sube(1.1), 0, .4); p.pon(tambor(40, 1.4, 1), 1.1, 1.); p.pon(campana(74, 1.4), 1.1, .5); p.pon(ruido(1.1, 500, 7000) * env(1.1, .002, 5), 1.1, .4); return p.cierra(.15), p.n / R

def mp3(n, s, loop):
    import subprocess
    x = np.concatenate([s, s[:int(.4 * R)]]) if loop else s
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(R), '-ac', '2', '-i', '-', '-b:a', '96k', f'{SAL}/{n}.mp3'], input=(np.clip(x, -1, 1) * 32767).astype('<i2').tobytes(), check=True)
def guarda(n, s):
    if n != 'pelea-toda': mp3(n, s, n not in ('empieza', 'prende'))
    w = wave.open(f'{SAL}/{n}.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((np.clip(s, -1, 1) * 32767).astype('<i2').tobytes()); w.close()
    v = [round(float(np.sqrt((s[i:i + R * 4] ** 2).mean())), 3) for i in range(0, len(s), R * 4)]; salto = float(np.abs(s[0] - s[-1]).max()); print(n, 'dura', round(len(s) / R, 1), 'pico', round(float(np.abs(s).max()), 2), 'empalme', round(salto, 3), 'fuerza', v)
if __name__ == '__main__':
    D = {}; m, D['menu'] = menu(); guarda('menu', m); e, D['empieza'] = empieza(); guarda('empieza', e)
    (a, b, c), D['pelea'] = pelea(); [guarda(f'pelea{i + 1}', x) for i, x in enumerate((a, b, c))]; guarda('pelea-toda', a + b + c); f, D['fuego'] = fuego(); guarda('fuego', f); g, D['prende'] = prende(); guarda('prende', g); json.dump(D, open(f'{SAL}/dur.json', 'w'))
