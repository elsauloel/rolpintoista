# Arma el tráiler de Batallitas (dueño, 2026-12-30). Desde esta carpeta: un servidor en la raíz del repo (python3 -m http.server 8795, u otro con PUERTO=) y después esto. Sale en out/. En inglés: IDIOMA=en bash armar.sh (textos en ingles.json).
set -e; cd "$(dirname "$0")"; V="${IDIOMA:+-$IDIOMA}"
ORDEN=$(python3 son.py orden)
echo $ORDEN | tr ' ' '\n' | xargs -P4 -I{} sh -c 'node film.js {} 1 1.5 out/full'$V' </dev/null'
python3 son.py
for i in $ORDEN; do ls $PWD/out/full$V/t$(printf %02d $i)-*.jpg; done | sed "s/.*/file '&'\nduration 0.0333333/" > lista$V.txt
ffmpeg -y -v error -f f32le -ar 44100 -ac 2 -i mezcla.raw -af loudnorm=I=-14:TP=-1.2:LRA=11 -ar 44100 mezcla.wav
ffmpeg -y -v error -r 30 -f concat -safe 0 -i lista$V.txt -i mezcla.wav -vf "fps=30,scale=1080:1920:in_range=full:out_range=tv,format=yuv420p" -c:v libx264 -preset medium -crf 20 -maxrate 9M -bufsize 14M -profile:v high -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -movflags +faststart batallitas-trailer$V.mp4
ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames,duration -of csv=p=0 batallitas-trailer$V.mp4; ls -la batallitas-trailer$V.mp4
