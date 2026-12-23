import sys,glob,os
from PIL import Image,ImageDraw
d,out,t=sys.argv[1:4]
fs=[f for n in ["yayin","yakin","cok_yakin","kale_arkasi","yan","gol","gol_yan"] for f in [f"{d}/{n}_{t}.png"] if os.path.exists(f)]
W=960;H=540
im=Image.new("RGB",(W*2,H*((len(fs)+1)//2)))
for i,f in enumerate(fs):
    a=Image.open(f).convert("RGB").resize((W,H),3); ImageDraw.Draw(a).text((8,8),os.path.basename(f),fill=(255,0,0)); im.paste(a,(W*(i%2),H*(i//2)))
im.save(out,quality=90)
