"""Los temas de cada mapa (dueño, 2026-12-28): la pelea, en tres capas que duran lo mismo y se suman, y tres propuestas de fuego. Con los instrumentos de musica_ajedrez.py y unos nuevos.
Uso: python3 herramientas/musica_mapas.py <carpeta> <tema> [escuchar]   (temas: taberna, bosque, templo, fuego-taberna, fuego-bosque, fuego-templo; hacen falta numpy y ffmpeg)
Sin «escuchar» deja los mp3 del juego (<mapa>1, 2 y 3, que van en taberna/musica/); con «escuchar», uno solo, como sonaría en la partida."""
import sys, subprocess, numpy as np
from musica_ajedrez import *
def vib(m, d, prof=.006, vel=5.4, tarda=.25): x = ej(d); return 2 * np.pi * np.cumsum(hz(m) * (1 + prof * np.sin(2 * np.pi * vel * x) * np.clip((x - tarda * .4) / tarda, 0, 1))) / R
def bordes(d, a, b): x = ej(d); return np.minimum(1, x / a) * np.minimum(1, (d - x) / b).clip(0)
def norm(s): return s / (np.abs(s).max() + 1e-9)
def violin(m, d):      # violín de baile: el arco muerde al empezar
    x = ej(d); w = vib(m, d, .005); s = sum(np.sin(k * w) * (1 / k ** 1.15) * (1.5 if k in (2, 3, 5) else 1) for k in range(1, 12)); return norm(s) * bordes(d, .018, .045) * (.72 + .28 * np.exp(-x * 7)) + .05 * ruido(d, 2000, 6000) * np.exp(-x * 45)
def fuelle(ms, d):     # concertina: dos lengüetas apenas desafinadas
    x = ej(d); s = sum(np.sin(2 * np.pi * hz(m) * k * x * dt + k) / k ** 1.1 for m in ms for k in (1, 2, 3, 4, 5, 7) for dt in (.9975, 1.0025)); return norm(s) * bordes(d, .025, .05)
def flauta(m, d):      # madera y aire
    x = ej(d); w = vib(m, d, .007, 5, .35); s = np.sin(w) + .22 * np.sin(2 * w) + .1 * np.sin(3 * w); return (norm(s) * (.85 + .15 * np.sin(2 * np.pi * 5 * x)) + .09 * ruido(d, hz(m) * .9, hz(m) * 3.2) + .12 * ruido(d, 1500, 6000) * np.exp(-x * 40)) * bordes(d, .045, .09)
def duduk(m, d):       # caña grave y nasal, entra desde abajo
    x = ej(d); w = 2 * np.pi * np.cumsum(hz(m) * (1 - .028 * np.exp(-x * 16)) * (1 + .009 * np.sin(2 * np.pi * 4.6 * x) * np.clip((x - .2) / .4, 0, 1))) / R; s = sum(np.sin(k * w) * a for k, a in ((1, 1), (2, .35), (3, .62), (4, .16), (5, .3), (7, .12))); return norm(s) * bordes(d, .07, .1) + .03 * ruido(d, 800, 3000) * bordes(d, .05, .1)
def tronco(f): x = ej(.22); return (np.sin(2 * np.pi * f * x) + .5 * np.sin(2 * np.pi * f * 2.7 * x) * np.exp(-x * 40)) * env(.22, .0015, 24)
def arpa(m, d=1.6): x = ej(d); return sum(np.sin(2 * np.pi * hz(m) * k * x) * a * np.exp(-x * c) for k, a, c in ((1, 1, 2.6), (2, .45, 4), (3, .22, 6), (4, .1, 9))) / 1.7 * np.minimum(1, x / .002) * np.minimum(1, (d - x) / .1)
def palma(): return norm(ruido(.09, 700, 3400)) * env(.09, .001, 55) + np.pad(ruido(.07, 900, 3000) * env(.07, .001, 60), (int(.09 * R) - int(.07 * R), 0)) * .5
def gong(d=5.): x = ej(d); return sum(np.sin(2 * np.pi * f * x + f) * a * np.exp(-x * c) * np.minimum(1, x / s) for f, a, c, s in ((73, 1, .7, .004), (109, .6, .9, .01), (151, .5, 1.1, .05), (207, .45, 1.3, .1), (296, .35, 1.7, .15), (433, .22, 2.2, .2))) / 2.6 * np.minimum(1, (d - x) / .4)
def yunque(): x = ej(.7); return sum(np.sin(2 * np.pi * f * x) * a * np.exp(-x * c) for f, a, c in ((523, 1, 9), (1190, .7, 12), (2240, .5, 18), (3310, .3, 26))) / 2.2 * np.minimum(1, x / .001)
def monjes(m, d):      # voces graves en «o»
    x = ej(d); s = 0
    for dt in (-.004, 0, .0045): w = 2 * np.pi * hz(m) * (1 + dt) * x + 3 * np.sin(2 * np.pi * .7 * x + dt * 900) * .1; s = s + sum(np.sin(k * w + dt * 500 * k) * (np.exp(-((hz(m) * k - 420) / 170) ** 2) + .5 * np.exp(-((hz(m) * k - 760) / 160) ** 2) + .25 / k) for k in range(1, 14))
    return norm(s) * bordes(d, .16, .22)
def toca(p, t, s, l, v, f, pan=0, oct=0, largo=.94):
    for m, d in l:
        if m: p.pon(f(m + oct, d * s * largo), t, v, pan)
        t += d * s
    return t

# ---------- 🍺 La taberna: un baile de seis por ocho ----------
def taberna():
    s = .163; B = 6 * s; P = [Pista(48 * B) for _ in range(3)]; a, b, c = P
    A = {'D': (38, [62, 66, 69]), 'G': (43, [59, 62, 67]), 'C': (36, [60, 64, 67]), 'A': (45, [61, 64, 69]), 'Em': (40, [59, 64, 67]), 'Bm': (47, [59, 62, 66])}
    u = lambda l: [(m, 1) for m in l]
    TA = u([62, 66, 69, 74, 69, 66, 71, 67, 71, 74, 71, 67, 69, 66, 69, 71, 69, 66, 64, 67, 72, 71, 69, 67, 62, 66, 69, 74, 69, 66, 72, 67, 72, 76, 72, 67, 74, 71, 67, 69, 66, 64]) + [(62, 3), (0, 1), (69, 1), (66, 1)]
    TB = [(78, 2), (79, 1), (78, 1), (76, 1), (74, 1), (76, 2), (78, 1), (76, 1), (74, 1), (71, 1), (74, 2), (76, 1), (74, 1), (71, 1), (67, 1), (69, 1), (71, 1), (69, 1), (66, 3), (78, 2), (79, 1), (78, 1), (76, 1), (74, 1), (79, 1), (78, 1), (76, 1), (74, 1), (76, 1), (78, 1), (76, 1), (74, 1), (72, 1), (71, 1), (69, 1), (67, 1), (69, 2), (66, 1), (62, 3)]
    TC = [(71, 2), (74, 1), (78, 3), (76, 2), (74, 1), (71, 3), (69, 2), (74, 1), (76, 3), (74, 2), (72, 1), (67, 3), (71, 2), (74, 1), (79, 3), (78, 2), (76, 1), (74, 3), (72, 1), (74, 1), (76, 1), (79, 2), (76, 1), (76, 3), (73, 3)]
    CA, CB, CC = ['D', 'G', 'D', 'C', 'D', 'C', 'G', 'D'], ['D', 'Em', 'G', 'D', 'D', 'G', 'C', 'D'], ['Bm', 'Em', 'D', 'C', 'G', 'D', 'C', 'A']
    for q, (m, l, n) in enumerate(((TA, CA, 'A'), (TA, CA, 'A'), (TB, CB, 'B'), (TB, CB, 'B'), (TC, CC, 'C'), (TC, CC, 'C'))):
        t = q * 8 * B
        for i, ac in enumerate(l):
            y = t + i * B; g, no = A[ac]
            a.pon(cuerda(g, .9, 3), y, .34); a.pon(cuerda(g + 7, .6, 4), y + 3 * s, .22)
            for k, v in ((2, .1), (3, .15), (5, .11)): [a.pon(cuerda(z, .4, 7), y + k * s + j * .007, v, -.35) for j, z in enumerate(no)]
            for k, v, f in ((0, .42, 66), (2, .15, 105), (3, .3, 80), (5, .17, 105)): a.pon(tambor(f, .4, .35), y + k * s, v, .15)
            if n != 'B': [a.pon(cuerda(z, .5, 5), y + k * s, .1, .3) for k, z in ((1, no[0] + 12), (4, no[2]))]
            for k in (1, 3, 4): c.pon(fuelle(no, s * .8), y + k * s, .12 if k != 3 else .15, -.25)
            for k in range(6): c.pon(pandero(.07), y + k * s, .12 if k in (0, 3) else .05, .35)
            c.pon(tambor(52, .5, .6), y, .4); c.pon(tambor(92, .3, .7), y + 4 * s, .2, -.3); c.pon(tambor(92, .3, .7), y + 5 * s, .26, .3)
            if i % 2: b.pon(palma(), y + 3 * s, .17, .3); b.pon(palma(), y + 3 * s + .012, .12, -.4)
            if i == 7: [c.pon(palma(), y + k * s, .16, .2) for k in (3, 4, 5)]
        toca(b, t, s, m, .2 if n != 'C' else .18, violin, .15); [b.pon(cuerda(z, max(.3, d * s), 3), t + e * s, .13, -.3) for z, d, e in zip([x[0] for x in m], [x[1] for x in m], np.cumsum([0] + [x[1] for x in m])) if z]
        if q % 2: toca(c, t, s, m, .1, flauta, -.35, 12)
        if n == 'C': [c.pon(fuelle([A[ac][1][0] - 12, A[ac][1][2]], B * .95), t + i * B, .1, .3) for i, ac in enumerate(l)]
    return P, [.085, .08, .075]
# ---------- 🌲 El bosque: flauta, arpa y troncos ----------
def bosque():
    s = .192; C = 32 * s; P = [Pista(8 * C) for _ in range(3)]; a, b, c = P
    A = {'Am': (45, [57, 60, 64]), 'G': (43, [55, 59, 62]), 'F': (41, [53, 57, 60]), 'Em': (40, [52, 55, 59]), 'D': (38, [54, 57, 62])}
    f1 = [(76, 6), (74, 1), (72, 1), (74, 4), (69, 4), (71, 6), (69, 1), (67, 1), (64, 8)]; f2 = [(69, 3), (71, 1), (72, 4), (74, 3), (76, 1), (78, 4), (79, 6), (78, 1), (74, 1), (76, 8)]
    f3 = [(72, 4), (69, 2), (72, 2), (74, 4), (71, 2), (74, 2), (76, 6), (79, 1), (76, 1), (81, 8)]; f4 = [(72, 4), (77, 4), (76, 2), (74, 2), (71, 4), (79, 3), (76, 1), (71, 4), (76, 8)]
    H1, H2, H3 = ['Am', 'D', 'G', 'Em'], ['F', 'G', 'Am', 'Am'], ['F', 'G', 'Em', 'Em']
    for q, (l, m) in enumerate(((H1, None), (H1, f1), (H1, f2), (H2, f3), (H3, f4), (H1, None), (H1, f1), (H2, f3))):
        t = q * C; aire = m is None
        for i, ac in enumerate(l):
            g, n = A[ac]; y = t + i * 8 * s; k3 = [n[0], n[1], n[2], n[0] + 12, n[1] + 12, n[0] + 12, n[2], n[1]]
            for k, z in enumerate(k3): a.pon(arpa(z + 12, 1.3), y + k * s, .17 if k % 4 == 0 else .115, -.4 if k % 2 else .4)
            for k in (0, 3, 6): a.pon(cuerda(g, 1., 2.4), y + k * s, .3 if k == 0 else .2)
            for k, f in ((0, 210), (3, 280), (4, 330), (6, 250), (7, 380)): a.pon(tronco(f), y + k * s, .2 if k in (0, 3, 6) else .12, (k - 3.5) / 8)
            a.pon(tambor(58, .9, .25), y, .38)
            b.pon(coro(n, 8 * s + .2, .3, .35), y, .1 if not aire else .16)
            for k in range(8): b.pon(ruido(.09, 3500, 9000) * bordes(.09, .03, .05), y + k * s, .055 if k % 2 == 0 else .1, .35 if k % 2 else -.35)
            for k in (2, 5): b.pon(tambor(88, .6, .25), y + k * s, .2, .3)
            f = [n[0], n[2], n[1], n[2]]
            for k in range(16): c.pon(arco(f[k % 4], s * .48), y + k * s / 2, .15 if k % 4 == 0 else .085, -.35 if k % 2 else .35)
            for k in (0, 1.5, 3, 4, 6, 7): c.pon(tambor(64 if k in (0, 4) else 96, .5, .5), y + k * s, .4 if k in (0, 4) else .22, -.3 if k % 2 else .3)
            if i in (0, 2): c.pon(bronce([g, g + 12], 7 * s), y, .22)
        if m: toca(b, t, s, m, .25, flauta, .1); toca(b, t + .19, s, m, .05, flauta, -.6)
        if q in (2, 4, 7): toca(c, t, s, m, .09, violin, -.3, -12)
        if aire: [b.pon(flauta(z, d), t + e * s, .12, w) for z, d, e, w in ((88, .16, 5, .6), (91, .12, 6, .6), (88, .3, 7, .6), (83, .16, 13, -.6), (86, .3, 14, -.6), (88, .12, 21, .5), (91, .12, 22, .5), (93, .4, 23, .5))]
    return P, [.08, .075, .08]
# ---------- 🏛️ El templo: tambores hondos, monjes y una caña ----------
def templo():
    s = .218; C = 32 * s; P = [Pista(7 * C) for _ in range(3)]; a, b, c = P
    A = {'D': (38, [50, 57, 62]), 'Eb': (39, [51, 58, 63]), 'Cm': (36, [48, 55, 63]), 'Gm': (43, [50, 55, 58]), 'A': (45, [49, 52, 57])}
    m1 = [(62, 3), (63, 1), (62, 4), (67, 3), (66, 1), (63, 4), (60, 2), (62, 2), (63, 2), (60, 2), (62, 8)]; m2 = [(69, 4), (70, 2), (69, 2), (67, 3), (66, 1), (67, 4), (63, 2), (67, 2), (70, 2), (67, 2), (69, 4), (66, 4)]
    m3 = [(74, 6), (72, 1), (70, 1), (70, 4), (67, 4), (67, 2), (69, 2), (70, 2), (67, 2), (69, 3), (67, 1), (66, 2), (63, 2)]
    H1, H2, H3 = ['D', 'Eb', 'Cm', 'D'], ['D', 'Gm', 'Eb', 'D'], ['Gm', 'Eb', 'Cm', 'A']
    for q, (l, m) in enumerate(((H1, None), (H1, m1), (H2, m2), (H1, m1), (H2, m3), (H3, None), (H2, m2))):
        t = q * C; a.pon(gong(), t, .34)
        for i, ac in enumerate(l):
            g, n = A[ac]; y = t + i * 8 * s
            for k, v in ((0, .55), (3, .36), (6, .42)): a.pon(tambor(48 if k == 0 else 58, 1.3, .3), y + k * s, v, 0 if k == 0 else .2)
            for k in (4, 5, 7): a.pon(tambor(130, .25, .5), y + k * s, .11, -.4)
            a.pon(cuerda(g, 1.6, 1.4), y, .28); a.pon(cuerda(g + 12, .9, 2.4), y + 3 * s, .13, -.2); a.pon(cuerda(g + 12, .9, 2.4), y + 6 * s, .15, .2)
            a.pon(monjes(g, 8 * s + .25), y, .17)
            b.pon(monjes(n[1], 8 * s + .2), y, .1, .4); b.pon(monjes(n[2], 8 * s + .2), y, .09, -.4)
            if i % 2 == 0: b.pon(campana(n[2] + 12, 2.6), y + 4 * s, .09, .5)
            for k in (2, 6): b.pon(palo(), y + k * s, .1, .3)
            f = [n[0] + 12, n[0] + 12, n[1] + 12, n[0] + 12, n[0] + 13 if ac == 'D' else n[1] + 12, n[0] + 12, n[2] + 12, n[1] + 12]
            for k in range(16): c.pon(arco(f[k % 8], s * .48), y + k * s / 2, .14 if k % 6 == 0 else .085, -.3 if k % 2 else .3)
            for k in (0, 1.5, 3, 4.5, 6, 7): c.pon(tambor(60 if k in (0, 3, 6) else 90, .6, .7), y + k * s, .42 if k == 0 else .26, -.25 if k % 3 else .25)
            for k in (3, 6): c.pon(yunque(), y + k * s, .1, .3)
            if i in (0, 2): c.pon(bronce([g, g + 7, g + 12], 7.6 * s), y, .3)
        if m: toca(b, t, s, m, .23, duduk, .1); toca(b, t + .28, s, m, .05, duduk, -.6)
        else: toca(b, t, s, [(0, 8), (74, 3), (75, 1), (74, 4), (0, 4), (72, 2), (70, 2), (69, 4), (0, 4)], .13, duduk, .3)
        if q in (3, 4, 6): toca(c, t, s, m, .1, violin, -.2, 12)
        c.pon(sube(8 * s, 200, 3000), t + 24 * s, .1)
    return P, [.09, .075, .085]


# ---------- 🔥 Los fuegos (propuestas) ----------
def fuego_taberna():   # el baile se desboca: el mismo violín, en menor y al galope
    s = .128; C = 32 * s; p = Pista(11 * C)
    A = {'Dm': (38, [62, 65, 69]), 'Gm': (43, [58, 62, 67]), 'C': (36, [60, 64, 67]), 'A': (45, [61, 64, 69]), 'Bb': (46, [58, 62, 65]), 'F': (41, [60, 65, 69])}
    u = lambda l: [(m, 1) for m in l]
    RA = u([62, 65, 69, 74, 69, 65, 70, 74, 70, 67, 69, 65, 67, 64, 65, 62, 60, 64, 67, 72, 67, 64, 69, 72, 73, 69, 76, 73, 74, 69, 64, 61]); RB = u([77, 76, 74, 69, 77, 76, 74, 69, 79, 77, 76, 74, 72, 70, 69, 67, 70, 74, 77, 82, 77, 74, 70, 74, 73, 76, 79, 76, 81, 79, 76, 73])
    RC = [(81, 4), (79, 2), (77, 2), (76, 4), (72, 4), (74, 4), (77, 2), (79, 2), (76, 6), (73, 2)]
    HA, HB, HC = ['Dm', 'Gm', 'C', 'A'], ['Dm', 'Gm', 'Bb', 'A'], ['F', 'C', 'Bb', 'A']
    for q, (l, m) in enumerate(((HA, RA), (HA, RA), (HB, RB), (HB, RB), (HC, RC), (HC, RC), (HA, None), (HA, RA), (HB, RB), (HC, RC), (HB, RB))):
        t = q * C; aire = m is None
        for i, ac in enumerate(l):
            g, n = A[ac]; y = t + i * 8 * s
            for k in range(8):
                p.pon(pandero(.06), y + k * s, .1 if k % 2 == 0 else .05, .35)
                if aire: continue
                p.pon(cuerda(g if k % 4 != 2 else g + 7, .5, 4.5), y + k * s, .28 if k % 4 == 0 else .13)
                if k % 2: [p.pon(cuerda(z, .3, 8), y + k * s + j * .005, .11, -.35) for j, z in enumerate(n)]; p.pon(fuelle(n, s * .7), y + k * s, .11, -.25)
            for k, f, v in ((0, 54, .5), (4, 54, .4), (2, 95, .24), (6, 95, .3), (7, 120, .16)):
                if not aire or k == 0: p.pon(tambor(f, .45, .7), y + k * s, v, .15 if k % 4 else 0)
            if not aire: p.pon(palma(), y + 2 * s, .12, .35); p.pon(palma(), y + 6 * s + .01, .15, -.35)
            p.pon(coro([z - 12 for z in n], 8 * s + .1, .08, .12), y, .07 if not aire else .15)
            if i % 2 == 0 and m is RC: p.pon(bronce([g, g + 12], 15 * s), y, .2)
        for k in (0, 16): p.pon(campana(74, 1.6), t + k * s, .12 if not aire else .22, .2)
        if m: toca(p, t, s, m, .2, violin, .15); toca(p, t, s, m, .07 if m is not RC else .1, flauta, -.35, 12 if m is not RC else 0)
        if m is RC: arpegio(p, t, s, [A[l[i // 8]][1][(0, 2, 1, 2)[i % 4]] for i in range(32)], .12, 6)
        if aire: [p.pon(violin(z, s * .8), t + k * s, .07 + .0045 * k, .15) for k, z in enumerate([62, 62, 65, 62] * 2 + [62, 62, 67, 62] * 2 + [64, 64, 67, 64] * 2 + [64, 69, 73, 76, 69, 73, 76, 81])]; [p.pon(palma(), t + k * s, .1 + .003 * k, .2) for k in range(2, 32, 4)]
        if q in (1, 3, 6, 8): p.pon(sube(8 * s), t + 24 * s, .14)
    return p
def fuego_bosque():    # todo corre: la flauta sin aire, los troncos y los arcos
    s = .137; C = 32 * s; p = Pista(10 * C)
    A = {'Am': (45, [57, 60, 64]), 'F': (41, [53, 57, 60]), 'G': (43, [55, 59, 62]), 'E': (40, [56, 59, 64]), 'Dm': (38, [53, 57, 62]), 'C': (36, [55, 60, 64])}
    m1 = [(81, 3), (79, 1), (76, 2), (72, 2), (77, 3), (76, 1), (72, 2), (69, 2), (74, 3), (76, 1), (79, 2), (83, 2), (80, 4), (76, 2), (71, 2)]; m2 = [(m, 1) for m in (69, 71, 72, 76, 72, 71, 69, 64, 65, 69, 72, 77, 76, 72, 69, 72, 67, 71, 74, 79, 77, 74, 71, 74, 68, 71, 76, 80, 83, 80, 76, 71)]
    m3 = [(77, 4), (81, 4), (79, 4), (76, 4), (77, 2), (76, 2), (74, 2), (72, 2), (71, 4), (80, 4)]
    H, K = ['Am', 'F', 'G', 'E'], ['Dm', 'C', 'Dm', 'E']
    for q, (l, m) in enumerate(((H, None), (H, m1), (H, m2), (K, m3), (K, m3), (H, m1), (H, None), (H, m2), (K, m3), (H, m1))):
        t = q * C; aire = q == 6
        for i, ac in enumerate(l):
            g, n = A[ac]; y = t + i * 8 * s; f = [n[0] + 12, n[1] + 12, n[2] + 12, n[1] + 12]
            for k in range(8):
                p.pon(arco(f[k % 4], s * .9), y + k * s, .15 if k % 4 == 0 else .1, -.35 if k % 2 else .35)
                if not aire: p.pon(tronco((210, 330, 280, 380, 250, 330, 300, 420)[k]), y + k * s, .24 if k in (0, 3, 6) else .13, (k - 3.5) / 7); p.pon(ruido(.06, 3500, 9000) * bordes(.06, .01, .04), y + k * s, .1 if k % 2 else .05, .3)
                if not aire: p.pon(arpa(n[(0, 1, 2, 1)[k % 4]] + (24 if k % 4 == 3 else 12), .7), y + k * s, .09, .4 if k % 2 else -.4)
            for k in (0, 3, 6): p.pon(cuerda(g, .7, 3.6), y + k * s, .32 if k == 0 else .22)
            for k, v, h in ((0, .5, 54), (3, .3, 70), (6, .4, 54), (7, .2, 96)):
                if not aire or k in (0, 3): p.pon(tambor(h, .6, .55), y + k * s, v, .2 if k == 3 else 0)
            p.pon(coro(n, 8 * s + .1, .08, .14), y, .08 if not aire else .16)
            if i % 2 == 0 and not aire: p.pon(bronce([g, g + 7, g + 12], 7.6 * s), y, .24)
        for k in (0, 16): p.pon(campana(76 if q % 2 else 69), t + k * s, .1 if not aire else .18, .2)
        if m: toca(p, t, s, m, .24, flauta, .1); toca(p, t + .14, s, m, .05, flauta, -.6)
        if m is m3 or q in (5, 9): toca(p, t, s, m, .1, violin, -.25, -12)
        if q in (0, 4, 6): p.pon(sube(12 * s), t + 20 * s, .16)
    return p
def fuego_templo():    # el templo se viene abajo: tambores al doble, los monjes marcan el paso
    s = .152; C = 32 * s; p = Pista(9 * C)
    A = {'D': (38, [50, 57, 62]), 'Eb': (39, [51, 58, 63]), 'Cm': (36, [48, 55, 63]), 'Gm': (43, [50, 55, 58]), 'A': (45, [49, 52, 57])}
    m1 = [(74, 3), (75, 1), (74, 2), (70, 2), (79, 3), (78, 1), (75, 4), (72, 2), (75, 2), (74, 2), (72, 2), (74, 6), (69, 2)]; m2 = [(81, 3), (82, 1), (81, 2), (78, 2), (79, 3), (78, 1), (75, 2), (74, 2), (75, 2), (79, 2), (82, 2), (79, 2), (81, 4), (78, 4)]; m3 = [(70, 2), (74, 2), (79, 4), (75, 2), (79, 2), (82, 4), (72, 2), (75, 2), (79, 4), (76, 2), (73, 2), (81, 4)]
    H1, H2, H3 = ['D', 'Eb', 'Cm', 'D'], ['D', 'Gm', 'Eb', 'D'], ['Gm', 'Eb', 'Cm', 'A']
    for q, (l, m) in enumerate(((H1, None), (H1, m1), (H2, m2), (H3, m3), (H1, m1), (H1, None), (H2, m2), (H3, m3), (H2, m2))):
        t = q * C; aire = q == 5; p.pon(gong(4.), t, .4)
        for i, ac in enumerate(l):
            g, n = A[ac]; y = t + i * 8 * s; f = [n[0] + 12, n[0] + 12, n[1] + 12, n[0] + 12, n[0] + 13 if ac == 'D' else n[1] + 12, n[0] + 12, n[2] + 12, n[1] + 12]
            for k in range(8):
                if not aire: p.pon(arco(f[k], s * .9), y + k * s, .15 if k % 3 == 0 else .1, -.3 if k % 2 else .3)
                p.pon(cuerda(g, .6, 4), y + k * s, .28 if k in (0, 3, 6) else .1)
            for k, h, v in ((0, 46, .6), (1.5, 92, .22), (3, 52, .46), (4, 110, .2), (4.5, 92, .22), (6, 50, .5), (7, 92, .26), (7.5, 110, .22)):
                if not aire or k in (0, 3, 6): p.pon(tambor(h, .8, .7), y + k * s, v, .3 if k % 3 else 0)
            for k in (0, 2, 4, 6): p.pon(monjes(g if k != 6 else g + (1 if ac == 'D' else 0), 1.7 * s), y + k * s, .2 if not aire else .28, -.2)
            p.pon(monjes(n[1], 8 * s + .15), y, .08, .4)
            for k in (3, 6): p.pon(yunque(), y + k * s, .11, .3)
            if i % 2 == 0: p.pon(bronce([g, g + 7, g + 12], 7.6 * s), y, .28)
        for k in (0, 16): p.pon(campana(62, 2.4), t + k * s, .14 if not aire else .22, .2)
        if m: toca(p, t, s, m, .22, duduk, .1); toca(p, t, s, m, .1, violin, -.25); toca(p, t + .2, s, m, .04, duduk, -.6)
        if q in (0, 3, 5, 7): p.pon(sube(10 * s, 200, 4000), t + 22 * s, .16)
    return p

PELEAS = {'taberna': (taberna, (1 / 6, 1 / 2)), 'bosque': (bosque, (1 / 8, 1 / 2)), 'templo': (templo, (1 / 7, 3 / 7))}; FUEGOS = {'fuego-taberna': fuego_taberna, 'fuego-bosque': fuego_bosque, 'fuego-templo': fuego_templo}
if __name__ == '__main__':
    q, oir = sys.argv[2], sys.argv[-1] == 'escuchar'
    if q in PELEAS: f, e = PELEAS[q]; P, k = f(); L = [p.cierra(v) for p, v in zip(P, k)]
    else: e = (); L = [FUEGOS[q]().cierra(.17)]
    n = len(L[0]); print(q, 'dura', n / R, 'pico', [round(float(np.abs(x).max()), 2) for x in L], 'fuerza', [round(float(np.sqrt((sum(L)[i:i + R * 4] ** 2).mean())), 3) for i in range(0, n, R * 4)])
    if not oir: [mp3(f'{q}{i + 1}' if e else q, x, True) for i, x in enumerate(L)]
    else:   # entra una capa por vez, como en la partida
        x = L[0].copy()
        for y, de in zip(L[1:], e): r = np.zeros(n); i = int(de * n); r[i:] = 1; j = int(.6 * R); r[i:i + j] = np.linspace(0, 1, j); x += y * r[:, None]
        z = int(1.8 * R); x[-z:] *= np.linspace(1, 0, z)[:, None]; mp3(q + '-escuchar', x * min(1.6, .93 / np.abs(x).max()), False)
