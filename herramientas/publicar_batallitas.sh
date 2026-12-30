#!/bin/bash
# Arma Batallitas (el Ajedrez Pintoísta con su sitio propio) y lo copia en su repositorio, que es otro y va al lado de este. Subirlo (commit y push) es aparte.
# Uso: bash herramientas/publicar_batallitas.sh [carpeta del otro repositorio]
set -e
cd "$(dirname "$0")/.."; R="${1:-../batallitas}"; [ -d "$R/.git" ] || { echo "No está el repositorio de Batallitas en $R"; exit 1; }
T="$(mktemp -d)"; sal="$(python3 herramientas/armar_ajedrez.py --suelto "$T/sitio" jugarbatallitas.pages.dev)"; echo "$sal"
case "$sal" in *"⚠"*) echo "No se copió: hay rastros de la campaña o algo en inglés en el castellano, o falta traducir algo (batallitas-en.tsv)."; exit 1;; esac
mkdir -p "$R/sitio"; [ ! -e "$R/sitio/index.html" ] || git -C "$R" ls-files -z sitio | (cd "$R" && xargs -0 -r rm -f)   # (solo lo que está guardado en git)
cp -r "$T/sitio/." "$R/sitio/"; git -C "$R" status -s | head
