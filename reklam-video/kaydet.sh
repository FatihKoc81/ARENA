#!/bin/bash
set -e
K="$PWD/r/reklam-video"
if [ "$OYUN" = woe ]; then
  cd oyun; sed -i 's/kalite=Math.min(2,window.devicePixelRatio||1)/kalite=Math.min(3,window.devicePixelRatio||1)/' www/js/3d/sahne.js
  npm install --no-audit --no-fund >/dev/null && npm install --no-save --no-audit --no-fund --ignore-scripts playwright-core@1 >/dev/null
  python3 -m http.server 8080 >/dev/null 2>&1 & sleep 1
  export YAZI="$K/yazilar.json"; cp "$K/woe.js" ./_reklam.js; time timeout ${DK:-6}m node _reklam.js; exit
fi
V=4.3; P=oyun/godot; R="--rendering-driver vulkan --rendering-method mobile"
[ "$OYUN" = derbi ] && V=4.5.1 && P=oyun/native
[ "$OYUN" = fspeed ] && V=4.5.1   # 4.3 yazılım çiziminde çöküyor
[ "$OYUN" = reset ] && R="--rendering-driver opengl3 --rendering-method gl_compatibility"
curl -fsSL https://github.com/godotengine/godot/releases/download/$V-stable/Godot_v$V-stable_linux.x86_64.zip -o /tmp/g.zip && unzip -oq /tmp/g.zip -d /tmp/g && sudo ln -sf /tmp/g/Godot_v$V-stable_linux.x86_64 /usr/local/bin/godot
cp "$K/$OYUN.gd" $P/_reklam.gd
if [ "$OYUN" = derbi ]; then sed -i 's/^\trng.randomize()/\trng.seed = int(OS.get_environment("SEED"))/' $P/scripts/match.gd
  sed -i 's/step(vec3(1e-4), fw)/step(vec3(3e-3), fw)/; s/(1.0 - smoothstep(0.5 - w, vec3(0.5), f))/smoothstep(0.5 - w, vec3(0.5), f)/' $P/shaders/net.gdshader; grep -n 'vec3 l =' $P/shaders/net.gdshader; fi   # oyunda ağ ters hesaplanıp düz beyaz çıkıyor; ilmek görünsün
if [ "$OYUN" = fspeed ]; then sed -i 's/^\tin_nitro = is_ai and nitro > nitro_need.*/&\n\tif not is_ai:\n\t\tin_nitro = Engine.get_meta("rk_nitro", false)   # kayıtta oyuncunun nitro tuşu/' $P/scripts/car.gd; grep -n -A2 'nitro_need and' $P/scripts/car.gd; fi
if [ "$OYUN" = fspeed ]; then # gerçek otomobile çok benzeyen dört araç videoya girmesin
  python3 - $P/scripts/cars.gd <<'PY'
import sys; f=sys.argv[1]; s=open(f).read()
a='''	for c in CARS:
		var q := perf(c["stats"])
'''; assert a in s
s=s.replace(a,'''	var _g := CARS.filter(func(c): return not (c["id"] in ["meridian", "vanguard", "stormline", "aerion"]))
	for c in _g:
		var q := perf(c["stats"])
''').replace("var sorted := CARS.duplicate()","var sorted := _g.duplicate()"); open(f,"w").write(s)
PY
fi
if [ "$OYUN" = reset ] && [ "$HUD" = 1 ]; then sed -i 's/OS.has_feature("mobile")/true/g' $P/scripts/hud.gd $P/scripts/mobile_controls.gd; fi
timeout 900 godot --headless --editor --path $P --quit >/tmp/imp.txt 2>&1 || tail -5 /tmp/imp.txt
if [ "$JOB" = tara ]; then
  seq ${S0:-1} ${S1:-16} | xargs -P4 -I{} sh -c "SEED={} timeout ${DK:-6}m godot --headless --fixed-fps 30 --path $P --script res://_reklam.gd 2>/dev/null | grep --line-buffered GOL"
  exit
fi
if [ "$ATL" = kafasiz ]; then timeout -k 5 ${DK:-6}m godot --headless --fixed-fps 30 --path $P --script res://_reklam.gd 2>&1 | grep -v "Parameter \"m\"" | head -300; exit; fi
time xvfb-run -a -s "-screen 0 1920x1920x24" timeout -k 10 ${DK:-6}m godot $R --audio-driver Dummy --disable-vsync --fixed-fps 30 --resolution $BOYUT --path $P --script res://_reklam.gd 2>&1 | grep --line-buffered -v 'mesh_get_surface_count\|Parameter "m" is null'
