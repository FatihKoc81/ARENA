#!/bin/bash
# uret.sh <dil> <ses.wav> <zaman.json> <cikti.mp4>: müzik+efekt+ses karışımı, 4 kolda kare çizimi, birleştirme
set -e; D=$1; SES=$2; Z=$3; C=$4; V=/home/user/is/v; S=/home/user/is/s; G=/home/user/is/g-$D; mkdir -p $G
T=$(python3 -c "import json;print(json.load(open('$Z'))['T'])"); K=$(python3 -c "import json;print(int(round(json.load(open('$Z'))['T']*30)))"); KAY=$(python3 -c "import json;print(int(json.load(open('$Z'))['kayma']*1000))")
(cd $S && python3 muzik.py $Z $G/m.wav $G/e.wav)
# ses: temiz alt kesim, hafif parlaklık, sıkıştırma; müzik sesin altında kendiliğinden kısılır
python3 $S/karis.py $SES $G/m.wav $G/e.wav $Z $G/karisim.wav
N=$(( (K+3)/4 )); for i in ${KOL:-0 1 2 3}; do a=$((i*N)); b=$(( (i+1)*N<K ? (i+1)*N : K )); (cd $V && node kare.cjs $D $Z $a $b | ffmpeg -v error -y -f rawvideo -pix_fmt rgba -s 1080x1920 -r 30 -i - -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset veryfast -crf 8 -threads 1 -color_primaries bt709 -color_trc bt709 -colorspace bt709 $G/p$i.mkv) & done; wait
for i in 0 1 2 3; do echo "file '$G/p$i.mkv'"; done > $G/l.txt
ffmpeg -v error -y -f concat -safe 0 -i $G/l.txt -i $G/karisim.wav -map 0:v -map 1:a -vf "noise=c0s=3:c0f=t+u" -c:v libx264 -preset medium -crf 18 -maxrate 16M -bufsize 32M -profile:v high -level 4.2 -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -b:a 256k -movflags +faststart -t $T "$C"
ffprobe -v error -show_entries format=duration,size:stream=codec_name,width,height,r_frame_rate,nb_frames -of compact "$C"
