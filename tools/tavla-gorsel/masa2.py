# Canlı Salon tavla masası (sahibinin 27 Kasım 2026'da gönderdiği 1870×841 görsel):
# zemin görselini ve sprite'ları üretir. Canlı yazılan alanlar (başlık, altın, elmas, adlar, pip, Aktif),
# taşlar ve zarlar temizlenir; "Atılan Zarlar" paneli ayrı sprite olur (sıra rakipteyken sol tarafa taşınır).
# Kullanım:  python3 tools/tavla-gorsel/masa2.py <masa.png>
# Gerekenler: pillow, numpy, opencv-python-headless.
import sys, os
import numpy as np
import cv2
from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), "..", "..", "assets", "tavla")
os.makedirs(OUT, exist_ok=True)


def yukle(p):
    return cv2.cvtColor(np.array(Image.open(p).convert("RGB")), cv2.COLOR_RGB2BGR)


def kaydet(img, ad, q=88, alfa=None):
    im = Image.fromarray(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))
    if alfa is not None:
        im = im.convert("RGBA"); im.putalpha(Image.fromarray(alfa))
    im.save(os.path.join(OUT, ad), "WEBP", quality=q, method=6)


def yazi_sil(img, x0, y0, x1, y1, esik=150, genis=3, r=6):
    """Kutudaki açık renkli yazı piksellerini maskeleyip çevresinden doldurur."""
    hsv = cv2.cvtColor(img[y0:y1, x0:x1], cv2.COLOR_BGR2HSV)
    m = (hsv[:, :, 2] > esik).astype(np.uint8) * 255
    m = cv2.dilate(m, np.ones((genis * 2 + 1, genis * 2 + 1), np.uint8))
    maske = np.zeros(img.shape[:2], np.uint8); maske[y0:y1, x0:x1] = m
    return cv2.inpaint(img, maske, r, cv2.INPAINT_TELEA)


def kutu_sil(img, x0, y0, x1, y1, r=8):
    maske = np.zeros(img.shape[:2], np.uint8); maske[y0:y1, x0:x1] = 255
    return cv2.inpaint(img, maske, r, cv2.INPAINT_TELEA)


def yumusak_kopya(hedef, kaynak, hx, hy, kx, ky, w, h, kenar=6, ton=False):
    """kaynak[ky:ky+h, kx:kx+w] -> hedef[hy:..., hx:...], kenarlarda yumuşak geçişle.
    ton=True: kaynağın üst/alt 3 satırının rengi hedefinkine çekilir (ışık farkı dikiş bırakmasın)."""
    a = np.ones((h, w), np.float32)
    if kenar:
        r = np.linspace(0, 1, kenar)
        a[:, :kenar] *= r; a[:, -kenar:] *= r[::-1]
        a[:kenar, :] *= r[:, None]; a[-kenar:, :] *= r[::-1][:, None]
    a = a[:, :, None]
    s = kaynak[ky:ky + h, kx:kx + w].astype(np.float32)
    d = hedef[hy:hy + h, hx:hx + w].astype(np.float32)
    if ton:
        fu = (d[:3].mean(axis=(0, 1)) - s[:3].mean(axis=(0, 1)))
        fa = (d[-3:].mean(axis=(0, 1)) - s[-3:].mean(axis=(0, 1)))
        t = np.linspace(0, 1, h)[:, None, None]
        s = np.clip(s + fu * (1 - t) + fa * t, 0, 255)
    hedef[hy:hy + h, hx:hx + w] = (d * (1 - a) + s * a).astype(np.uint8)


m = yukle(sys.argv[1])
assert m.shape[:2] == (841, 1870), "görsel 1870×841 olmalı"
ham = m.copy()

# ---------------------------------------------------------------- sprite'lar (temizlikten önce)
def tas_kes(cx, cy, r, ad):
    s = ham[cy - r:cy + r, cx - r:cx + r].copy()
    a = np.zeros((2 * r, 2 * r), np.uint8)
    cv2.circle(a, (r, r), r - 1, 255, -1, lineType=cv2.LINE_AA)
    kaydet(s, ad, q=92, alfa=cv2.GaussianBlur(a, (3, 3), 0))

# yığının ortaya en yakın (son) taşı üstte çizilmiş, tamamı görünür
tas_kes(474, 384, 31, "tas-beyaz.webp")
tas_kes(1030, 382, 31, "tas-kirmizi.webp")

# boş zar yüzü: 4 gelen zarın noktaları silinir
zx0, zy0, zx1, zy1 = 1669, 435, 1742, 505
zar = ham[zy0:zy1, zx0:zx1].copy()
hsv = cv2.cvtColor(zar, cv2.COLOR_BGR2HSV)
mz = (hsv[:, :, 2] < 110).astype(np.uint8) * 255
ic = np.zeros_like(mz); cv2.rectangle(ic, (9, 9), (zar.shape[1] - 10, zar.shape[0] - 10), 255, -1)
mz = cv2.dilate(mz & ic, np.ones((5, 5), np.uint8))
zar = cv2.inpaint(zar, mz, 5, cv2.INPAINT_TELEA)
za = (cv2.cvtColor(zar, cv2.COLOR_BGR2HSV)[:, :, 2] > 120).astype(np.uint8) * 255
za = cv2.morphologyEx(za, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
kaydet(zar, "zar.webp", q=92, alfa=cv2.GaussianBlur(za, (3, 3), 0))

# "Atılan Zarlar" paneli: zarlar silinir, yumuşak kenarlı sprite
PX0, PY0, PX1, PY1 = 1512, 372, 1806, 542
panel = ham[PY0:PY1, PX0:PX1].copy()
for x0 in (1574, 1667):
    pm = np.zeros(panel.shape[:2], np.uint8)
    cv2.rectangle(pm, (x0 - PX0, 433 - PY0), (x0 + 78 - PX0, 508 - PY0), 255, -1)
    panel = cv2.inpaint(panel, pm, 9, cv2.INPAINT_TELEA)
pa = np.zeros(panel.shape[:2], np.uint8)
cv2.rectangle(pa, (6, 6), (panel.shape[1] - 7, panel.shape[0] - 7), 255, -1)
pa = cv2.GaussianBlur(pa, (0, 0), 4)
kaydet(panel, "zar-panel.webp", q=90, alfa=pa)

# Sen avatarı: genel siluet (eski görselden kesilmiş av-sen.webp) fotoğrafın yerine
av = np.array(Image.open(os.path.join(OUT, "av-sen.webp")).convert("RGBA"))
avb = cv2.cvtColor(av[:, :, :3], cv2.COLOR_RGB2BGR).astype(np.float32); ava = (av[:, :, 3:4].astype(np.float32) / 255)
ax, ay = 1625 - 50, 212 - 50
d = m[ay:ay + 100, ax:ax + 100].astype(np.float32)
m[ay:ay + 100, ax:ax + 100] = (d * (1 - ava) + avb * ava).astype(np.uint8)

# ---------------------------------------------------------------- taşları kaldır
# Merkezler (sayılar görseldeki gerçek noktalar): boş noktalar renk koşusundan, dolu noktalar taş merkezinden.
X = {13: 474, 14: 547, 15: 621, 16: 696, 17: 775, 18: 848, 19: 1030, 20: 1100, 21: 1173, 22: 1248, 23: 1323, 24: 1396,
     12: 474, 11: 550, 10: 623, 9: 699, 8: 775, 7: 850, 6: 1031, 5: 1102, 4: 1176, 3: 1251, 2: 1325, 1: 1399}
W = 76
# ana gövde (merkezdeki süs dışında kalan satırlar)
for kaynak, hedef, y0, y1 in ((15, 13, 132, 366), (15, 17, 132, 366), (21, 19, 132, 366), (22, 24, 132, 300),
                              (10, 12, 488, 722), (10, 8, 540, 722), (4, 6, 488, 722), (3, 1, 590, 722)):
    yumusak_kopya(m, ham, X[hedef] - W // 2, y0, X[kaynak] - W // 2, y0, W, y1 - y0, kenar=4)
# orta bant (5. taş): süs içermeyen aynı renkli noktadan
for kaynak, hedef, y0, y1 in ((23, 13, 342, 420), (23, 17, 342, 420), (23, 19, 342, 420),
                              (2, 12, 428, 512), (2, 6, 428, 512)):
    yumusak_kopya(m, m.copy(), X[hedef] - W // 2, y0, X[kaynak] - W // 2, y0, W, y1 - y0, kenar=8, ton=True)

# ---------------------------------------------------------------- canlı yazılan alanlar
m = yazi_sil(m, 186, 6, 568, 52, esik=120, genis=3)              # "Tavla · Bota Karşı"
for y in range(54, 75):                                           # "ANTRENMAN": hap içi satır satır doldurulur
    sol, sag = ham[y, 281].astype(np.float32), ham[y, 463].astype(np.float32)
    t = np.linspace(0, 1, 463 - 281)[:, None]
    m[y, 281:463] = (sol * (1 - t) + sag * t).astype(np.uint8)
m = yazi_sil(m, 840, 14, 1052, 68, esik=150)                     # 51.250
m = yazi_sil(m, 1240, 18, 1306, 64, esik=150)                    # 0
m = yazi_sil(m, 198, 250, 286, 318, esik=140)                    # Bot (Orta)
m = yazi_sil(m, 1582, 268, 1670, 310, esik=140)                  # Sen
m = yazi_sil(m, 1676, 670, 1760, 708, esik=140)                  # Aktif
m = yazi_sil(m, 904, 160, 974, 204, esik=140)                    # pip üst (Siz)
m = yazi_sil(m, 904, 670, 974, 714, esik=140)                    # pip alt (Rakip)

# ---------------------------------------------------------------- sağdaki zar panelinin yeri: duvar dokusu
# Sol duvarın boş bölümü (nargile ile tahta arasında) iki parça halinde yayılır.
FX1 = 1803                                                        # sağ kenar boşluğu (koyu şerit) dokunulmaz
GY0, GY1, GX0 = PY0 - 12, PY1 + 10, PX0 - 6                       # panelin ışıması da kapansın
duvar = ham[GY0:GY1, 162:328].astype(np.float32)                  # 166 px, gölgesiz bölüm
dolgu = np.concatenate([duvar, duvar[:, ::-1]], axis=1)[:, :FX1 - GX0]
cev = np.concatenate([ham[338:352, PX0 + 30:FX1 - 30].reshape(-1, 3), ham[GY1:GY1 + 3, PX0 + 30:FX1 - 30].reshape(-1, 3)]).astype(np.float32)
src = dolgu.reshape(-1, 3)
dolgu = (dolgu - src.mean(0)) * (cev.std(0) / (src.std(0) + 1e-3)) ** 0.5 + cev.mean(0)
ust = m.copy(); ust[GY0:GY1, GX0:FX1] = np.clip(dolgu, 0, 255).astype(np.uint8)
yumusak_kopya(m, ust, GX0, GY0, GX0, GY0, FX1 - GX0, GY1 - GY0, kenar=8)
kaydet(m, "masa.webp", q=86)
