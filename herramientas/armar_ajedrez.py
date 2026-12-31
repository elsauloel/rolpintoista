"""♟️ Arma el sitio propio del ajedrez (dueño, 2026-12-30). El juego no se copia: es el de taberna/ y comun/, con otra entrada.
Uso, desde la raíz del repo:
  python3 herramientas/armar_ajedrez.py            → rehace ajedrez/jugar.html a partir de taberna/taberna.html (hay que correrlo cada vez que cambia esa página o las marcas ?v=)
  python3 herramientas/armar_ajedrez.py --suelto D dominio.com → además deja en D el sitio completo, listo para subir a su propio dominio (la portada queda en la raíz)"""
import re, shutil, subprocess, sys
from pathlib import Path
R = Path(__file__).resolve().parent.parent
h = (R / 'taberna/taberna.html').read_text(encoding='utf-8')

def cambia(a, b, n=1):
    global h
    assert h.count(a) == n, (h.count(a), a); h = h.replace(a, b)
def saca(patron, n=1):
    global h
    h, k = re.subn(patron, '', h, flags=re.S); assert k == n, (k, patron)

ver = re.search(r'taberna\.js\?v=([\w.-]+)', h)[1]
saca(r'<!-- 🍺 La taberna \(2026-12-18.*?-->\n')
saca(r'[ \t]*<li data-campana>.*?</li>\n', 4)
saca(r'<script src="\.\./comun/menu-sitio\.js[^\n]*\n')
# Las reglas de los otros dos juegos: queda solo el lugar, que la pantalla usa.
h, k = re.subn(r'<div id="reglas-sanata" hidden>.*?</div>\n    <div id="reglas-aj" hidden>', '<div id="reglas-sanata" hidden></div>\n    <div id="reglas-aj">', h, flags=re.S); assert k == 1
h, k = re.subn(r'<div id="reglas-tc">.*?(?=<div class="botones reglas-pie">)', '<div id="reglas-tc" hidden><ul id="reglas-pers"></ul><div id="reglas-pers-gm" hidden><ul></ul></div></div>\n    ', h, flags=re.S); assert k == 1
cambia('<html lang="es">\n<head>', '<!-- ⚠ No editar a mano: lo arma herramientas/armar_ajedrez.py desde taberna/taberna.html -->\n<html lang="es">\n<head>')
cambia('Cómo se juega al Ajedrez Pintoísta', 'Cómo se juega a Batallitas')
cambia('<title>Taberna — Rol Pintoísta</title>', '<title>Batallitas</title>\n<meta name="robots" content="noindex">\n<script>if(!/[?&](practica=1|sala=\\w)/.test(location.search)) location.replace("./");</script>')
cambia('<link rel="icon" type="image/svg+xml" href="../comun/icono.svg">', '<link rel="icon" type="image/svg+xml" href="icono.svg">')
cambia('<h1>🍺 La taberna</h1>', '<h1>♟️ Batallitas</h1>')
cambia('<header class="band cabecera">', '<a class="sitio-inicio" href="./" title="Volver al inicio" aria-label="Volver al inicio"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 9.5V20h4.5v-6h4v6h4.5V9.5"/></svg></a>\n<header class="band cabecera">')
cambia('Entrando a la taberna…', 'Preparando el tablero…')
cambia('<script src="../comun/sesion.js"></script>', f'<script src="sesion.js?v={ver}"></script>')
cambia('</head>', f'<link rel="stylesheet" href="jugar.css?v={ver}">\n</head>')
for f in ('taberna.css', 'ajedrez-celular.css'): cambia(f'href="{f}', f'href="../taberna/{f}')
for f in ('sanata.js', 'musica-ajedrez.js', 'ajedrez.js', 'ajedrez-tutorial.js', 'taberna.js'): cambia(f'src="{f}', f'src="../taberna/{f}')
(R / 'ajedrez/jugar.html').write_text(h, encoding='utf-8')
p = R / 'ajedrez/index.html'
if p.exists(): p.write_text(re.sub(r'\?v=[\w.-]+', '?v=' + ver, p.read_text(encoding='utf-8')), encoding='utf-8')
print('ajedrez/jugar.html', ver)

# En Batallitas va todo en español (dueño, 2026-12-30: «no estaría mal dejar todo en español»). En la taberna quedan los nombres de las clases del rol. Las frases primero (cambian de género); después, palabra por palabra.
# Quedan a propósito: zoom, mouse, clic, las teclas, Ankh, Pota y «link» (el tráiler).
ESPANOL = [
    (r'un ataque o un skill\b', 'un ataque o una habilidad'), (r'usar un skill (.*?)repetirlo', r'usar una habilidad \1repetirla'), (r'sus skills: ✔ si está listo', 'sus habilidades: ✔ si está lista'),
    (r'Cada skill (.*?)volver a usarlo', r'Cada habilidad \1volver a usarla'), (r'\blos skills\b', 'las habilidades'), (r'\bdos skills\b', 'dos habilidades'), (r'Primer skill\b', 'Primera habilidad'), (r'Segundo skill\b', 'Segunda habilidad'),
    (r'\bSkills\b', 'Habilidades'), (r'\bSkill\b', 'Habilidad'), (r'\bCooldowns\b', 'Esperas'), (r'\bCooldown\b', 'Espera'),
    (r'\bWarrior\b', 'Guerrero'), (r'\bShooter\b', 'Tirador'), (r'\bSupport\b', 'Sanador'), (r'\bDebuffer\b', 'Brujo'), (r'\bSummoner\b', 'Invocador'), (r'\bSummoners\b', 'Invocadores'), (r'\bWallnut\b', 'Nuez')]
INGLES = re.compile(r'\b(?:[Ss]kills?|[Cc]ooldowns?|Warriors?|Shooters?|Supports?|Debuffers?|Summoners?|Wallnuts?)\b')

if '--suelto' in sys.argv:
    D = Path(sys.argv[sys.argv.index('--suelto') + 1]); assert not D.exists() or not any(D.iterdir()), f'{D} no está vacía'
    # La portada va en la raíz; «../taberna/…» desde la raíz de un dominio es «/taberna/…», así que no hace falta cambiar ningún enlace.
    shutil.copytree(R / 'ajedrez', D, dirs_exist_ok=True, ignore=shutil.ignore_patterns('*.md', '*.rules'))
    for f in re.findall(r'(?:src|href)="\.\./([^"?]+)', h + p.read_text(encoding='utf-8')):
        (D / f).parent.mkdir(parents=True, exist_ok=True); shutil.copy(R / f, D / f)
    for f in ('ajedrez-3d.js', 'summoner.svg', 'nebulosa.jpg'): shutil.copy(R / 'taberna' / f, D / 'taberna' / f)
    # Con su dominio: los buscadores pueden entrar, y la foto del enlace va con la dirección completa (WhatsApp la pide así).
    dom = sys.argv[sys.argv.index('--suelto') + 2]; i = D / 'index.html'
    i.write_text(i.read_text(encoding='utf-8').replace('<meta name="robots" content="noindex">\n', '').replace('content="img/compartir.jpg"', f'content="https://{dom}/img/compartir.jpg"'), encoding='utf-8')
    for c in ('lib', 'musica'): shutil.copytree(R / 'taberna' / c, D / 'taberna' / c)
    # Que no quede rastro de la campaña (dueño, 2026-12-30: «compartir este jueguito sin que la gente llegue al proyecto de rol»): el código va sin comentarios (esbuild; no toca los nombres) y al final se revisa.
    fs = [x for x in D.rglob('*') if x.suffix in ('.js', '.css') and '.min.' not in x.name]
    for x in fs: subprocess.run(['npx', '--yes', 'esbuild@0.25.0', str(x), '--minify-whitespace', '--charset=utf8', '--legal-comments=none', '--allow-overwrite', f'--outfile={x}', '--log-level=error'], check=True)
    for x in fs: x.write_text(x.read_text(encoding='utf-8').replace('Ajedrez Pintoísta', 'Batallitas'), encoding='utf-8')   # (lo que queda es de las pantallas de la campaña, que acá no se ven)
    for x in D.glob('*.html'): x.write_text(re.sub(r'<!--.*?-->\n?', '', x.read_text(encoding='utf-8'), flags=re.S), encoding='utf-8')
    for x in [*fs, *D.glob('*.html')]:
        t = x.read_text(encoding='utf-8')
        for a, b in ESPANOL: t = re.sub(a, b, t)
        x.write_text(t, encoding='utf-8')
        for m in INGLES.finditer(t): print('⚠ quedó en inglés en', x.relative_to(D), '→', t[max(0, m.start() - 50):m.end() + 40].replace('\n', ' '))
    # 🌐 El inglés: los textos quedan en los dos idiomas y se arma en/ (ver batallitas_ingles.js). Si falta traducir algo, lo dice con «⚠».
    r = subprocess.run(['node', str(R / 'herramientas/batallitas_ingles.js'), str(D), *[a for a in sys.argv if a in ('--anota', '--sobran')]], capture_output=True, text=True); print(r.stdout, end=''); assert not r.returncode, r.stderr
    malo = re.compile(r'(?<!ajedrez-)pinto[ií]sta|github|elsaulo|firebase/firestore', re.I)
    for x in D.rglob('*'):
        if x.suffix in ('.html', '.js', '.css', '.json', '.svg'):
            for m in malo.finditer(x.read_text(encoding='utf-8')): print('⚠ rastro en', x.relative_to(D), '→', x.read_text(encoding='utf-8')[max(0, m.start() - 50):m.end() + 40].replace('\n', ' '))
    print(D, round(sum(x.stat().st_size for x in D.rglob('*') if x.is_file()) / 1e6, 1), 'MB')
