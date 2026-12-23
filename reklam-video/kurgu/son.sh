cd /home/user/work; D=/mnt/project-files/reklam-videolari; mkdir -p v2/cikis v2/cikis/h
for v in F-SPEED RESET-NIGHT World-of-Empires DERBI; do
ffmpeg -v error -y -i cikti2/$v-reklam.mp4 -c copy -movflags +faststart v2/cikis/$v-reklam.mp4
ffmpeg -v error -y -i cikti2_h/$v-hikaye.mp4 -map 0:v -map 0:a -c:v copy -af adelay=67:all=1 -c:a aac -ar 48000 -b:a 128k -shortest -use_editlist 0 -movflags +faststart v2/cikis/h/$v-hikaye.mp4
done; bash denetle.sh v2/cikis/*.mp4 v2/cikis/h/*.mp4; for f in v2/cikis/h/*.mp4; do ffprobe -v error -show_entries stream=codec_type,start_time -of csv=p=0 $f | tr '\n' ' '; ffmpeg -v error -i $f -f null - ; done
