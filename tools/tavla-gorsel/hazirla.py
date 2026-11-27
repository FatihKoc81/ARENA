# Canlı Salon tavla ekranları: sahibinin onayladığı iki görselden (lobi 1672×941, masa 1870×841)
# lobi zeminini üretir. Canlı veriyle yazılan alanlar (sayılar, adlar, zarlar, taşlar, pip) temizlenir;
# taşlar ve zar yüzü ayrı sprite olarak kesilir. Kullanım:
#   python3 tools/tavla-gorsel/hazirla.py <lobi.png>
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
    rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
    im = Image.fromarray(rgb)
    if alfa is not None:
        im = im.convert("RGBA"); im.putalpha(Image.fromarray(alfa))
    im.save(os.path.join(OUT, ad), "WEBP", quality=q, method=6)


def yazi_sil(img, x0, y0, x1, y1, esik=150, genis=3, r=6, kosul=None):
    """Kutudaki açık renkli yazı piksellerini maskeleyip çevresinden doldurur."""
    alan = img[y0:y1, x0:x1]
    hsv = cv2.cvtColor(alan, cv2.COLOR_BGR2HSV)
    if kosul is None:
        m = (hsv[:, :, 2] > esik).astype(np.uint8) * 255
    else:
        m = kosul(alan, hsv).astype(np.uint8) * 255
    m = cv2.dilate(m, np.ones((genis * 2 + 1, genis * 2 + 1), np.uint8))
    maske = np.zeros(img.shape[:2], np.uint8); maske[y0:y1, x0:x1] = m
    return cv2.inpaint(img, maske, r, cv2.INPAINT_TELEA)


def kutu_sil(img, x0, y0, x1, y1, r=8):
    maske = np.zeros(img.shape[:2], np.uint8); maske[y0:y1, x0:x1] = 255
    return cv2.inpaint(img, maske, r, cv2.INPAINT_TELEA)


def serit(img, kaynak_x, hedef_x, y0, y1, w=84):
    """Bir noktanın boş üçgen şeridini (aynı renkli başka noktadan) kopyalar."""
    s = img[y0:y1, kaynak_x - w // 2:kaynak_x + w // 2].copy()
    img[y0:y1, hedef_x - w // 2:hedef_x + w // 2] = s


# ------------------------------------------------------------------ lobi
lobi = yukle(sys.argv[1])
lobi = yazi_sil(lobi, 1222, 662, 1412, 716, esik=120)          # 00000
lobi = yazi_sil(lobi, 1072, 822, 1540, 868, esik=170)          # "Şu an açık masa yok…"
kaydet(lobi, "lobi.webp", q=86)

# Masa ekranı 27 Kasım 2026'dan beri tools/tavla-gorsel/masa2.py ile üretilir (yeni onaylı görsel).
# av-bot.webp / av-sen.webp eski masa görselinden kesilmişti ve olduğu gibi korunur.
