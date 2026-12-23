#!/bin/bash
cd /tmp/out; AD="$1"
for ad in $(ls *_00000.jpg 2>/dev/null | sed 's/_00000.jpg//'); do
  n=$(ls ${ad}_*.jpg | wc -l); [ $n -lt 2 ] && continue
  if [ "${STRIDE:-1}" = 1 ]; then ffmpeg -v error -y -framerate 30 -i ${ad}_%05d.jpg -c:v libx264 -crf 13 -preset medium -pix_fmt yuv420p $ad.mp4; fi
  a=$(( n/24 )); [ $a -lt 1 ] && a=1
  ffmpeg -v error -y -framerate 30 -i ${ad}_%05d.jpg -vf "select='not(mod(n,$a))',scale=270:-2,tile=8x4" -fps_mode vfr -frames:v 1 -q:v 4 tablo_$ad.jpg
  mkdir -p tam; cp ${ad}_00000.jpg tam/; cp $(ls ${ad}_*.jpg | sed -n "$((n/2))p") tam/; rm ${ad}_*.jpg
done
zip -qr /tmp/$AD.zip .; ls -la /tmp/$AD.zip
