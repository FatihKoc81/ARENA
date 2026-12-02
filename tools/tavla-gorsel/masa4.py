# Tavla masası simetri düzeltmesi (sahip 2 Aralık: "kartların etrafındaki sarı patlamasın, net olsun; kartlar kenara
# ve tahtaya eşit uzaklıkta; tahtanın merkezi ekranın merkezinde"). assets/tavla/masa.webp (2×, 3740×1682) üzerinde:
#  1) tahta (+ Geri Al / Otomatik Zar satırları) 6 tasarım pikseli sağa kaydırılır: altın dış kenar 252 … 1618.5,
#     yani iki yanda 252 / 251.5 px boşluk;
#  2) görseldeki bulanık parlayan kart çerçeveleri lacivert desenle örtülür (kartlar artık CSS ile çizilir).
# Kullanım: python3 tools/tavla-gorsel/masa4.py   (bir kez çalıştırılır; yeniden çalıştırmayın)
import os
import numpy as np
from PIL import Image

P = os.path.join(os.path.dirname(__file__), "..", "..", "assets", "tavla", "masa.webp")
im = np.array(Image.open(P).convert("RGB"))
assert im.shape[:2] == (1682, 3740)
K = 2          # ölçek
D = 6 * K      # kaydırma
src = im.copy()

# 1) kaydırma: satır 86.. altı, x 245..1622 (düğme satırlarında 1864'e kadar)
for y0, y1, x1 in ((86, 495, 1622), (495, 725, 1864), (725, 841, 1622)):
    a, b, xa, xb = y0 * K, y1 * K, 245 * K, x1 * K
    im[a:b, xa + D:xb + D] = src[a:b, xa:xb]
    im[a:b, xa:xa + D] = src[a:b, xa - D:xa]

# 2) kart bölgelerini lacivert desenle ört
def doku(px0, py0, w, h, W, H, ayna=False):
    p = src[py0 * K:(py0 + h) * K, px0 * K:(px0 + w) * K]
    if ayna:
        p = p[:, ::-1]
    sat = np.concatenate([p, p[:, ::-1]], axis=1)
    blok = np.concatenate([sat, sat[::-1]], axis=0)
    ty = -(-H // blok.shape[0]); tx = -(-W // blok.shape[1])
    return np.tile(blok, (ty, tx, 1))[:H, :W]

yy, xx = np.mgrid[0:im.shape[0], 0:im.shape[1]] / K

def ort(x0, x1, y0, y1, maske, kaynak_x):
    W, H = (x1 - x0) * K, (y1 - y0) * K
    t = doku(kaynak_x, 95, 100, 130, W, H).astype(np.float32)
    m = maske[y0 * K:y1 * K, x0 * K:x1 * K].astype(np.uint8) * 255
    from PIL import ImageFilter
    m = np.array(Image.fromarray(m).filter(ImageFilter.GaussianBlur(5)), np.float32)[:, :, None] / 255
    d = im[y0 * K:y1 * K, x0 * K:x1 * K].astype(np.float32)
    im[y0 * K:y1 * K, x0 * K:x1 * K] = (d * (1 - m) + t * m).astype(np.uint8)

# sol: kilim köşesi (y < 262 - 1.27x) ve şekerlik (x<128, y>436) korunur
sol = (xx >= 4) & (xx < 249) & (yy >= 212) & (yy < 468) & (yy > 262 - 1.27 * xx) & ~((xx < 128) & (yy > 436))
ort(0, 252, 205, 470, sol, 140)
sag = (xx > 1622) & (xx < 1866) & (yy >= 212) & (yy < 468) & (yy > 262 - 1.27 * (1870 - xx))
ort(1620, 1870, 205, 470, sag, 1630)

Image.fromarray(im).save(P, "WEBP", quality=88, method=6)
print("tamam")
