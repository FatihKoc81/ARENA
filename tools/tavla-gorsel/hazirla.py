# Canlı Salon tavla ekranları: sahibinin onayladığı iki görselden (lobi 1672×941, masa 1870×841)
# zemin görsellerini üretir. Canlı veriyle yazılan alanlar (sayılar, adlar, zarlar, taşlar, pip) temizlenir;
# taşlar ve zar yüzü ayrı sprite olarak kesilir. Kullanım:
#   python3 tools/tavla-gorsel/hazirla.py <lobi.png> <masa.png>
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

# ------------------------------------------------------------------ masa
m = yukle(sys.argv[2])
ham = m.copy()

# taş sprite'ları (kaldırmadan önce): kırmızı 12. noktanın en altı, beyaz 6. noktanın en altı
def tas_kes(cx, cy, r=33, ad=""):
    s = ham[cy - r:cy + r, cx - r:cx + r].copy()
    a = np.zeros((2 * r, 2 * r), np.uint8)
    cv2.circle(a, (r, r), r - 2, 255, -1, lineType=cv2.LINE_AA)
    a = cv2.GaussianBlur(a, (3, 3), 0)
    kaydet(s, ad, q=92, alfa=a)

tas_kes(441, 727, ad="tas-kirmizi.webp")
tas_kes(1027, 727, ad="tas-beyaz.webp")

# boş zar yüzü (5 gelen zarın noktaları silinir)
zar = ham[300:381, 1609:1691].copy()
hsv = cv2.cvtColor(zar, cv2.COLOR_BGR2HSV)
mz = ((hsv[:, :, 2] < 90)).astype(np.uint8) * 255
ic = np.zeros_like(mz); cv2.rectangle(ic, (12, 12), (70, 70), 255, -1)
mz = cv2.dilate(mz & ic, np.ones((5, 5), np.uint8))
zar = cv2.inpaint(zar, mz, 5, cv2.INPAINT_TELEA)
za = np.zeros(zar.shape[:2], np.uint8)
cv2.rectangle(za, (0, 0), (zar.shape[1], zar.shape[0]), 255, -1)
kaydet(zar, "zar.webp", q=92)

# avatarlar (Sıra kartında kimin sırası olduğu için)
def daire_kes(cx, cy, r, ad):
    s = ham[cy - r:cy + r, cx - r:cx + r].copy()
    a = np.zeros((2 * r, 2 * r), np.uint8); cv2.circle(a, (r, r), r - 1, 255, -1, lineType=cv2.LINE_AA)
    kaydet(s, ad, q=90, alfa=a)

daire_kes(208, 214, 50, "av-bot.webp")
daire_kes(208, 547, 50, "av-sen.webp")

# --- taşları kaldır: aynı renkli boş noktadan şerit kopyala (ortadaki süs dışında kalan satırlar)
X = {13: 441, 14: 520, 15: 598, 16: 677, 17: 757, 18: 836, 19: 1027, 20: 1105, 21: 1183, 22: 1262, 23: 1340, 24: 1418,
     12: 441, 11: 520, 10: 598, 9: 677, 8: 757, 7: 836, 6: 1027, 5: 1106, 4: 1185, 3: 1265, 2: 1345, 1: 1421}
for kaynak, hedef, y0, y1 in ((15, 13, 136, 398), (15, 17, 136, 392), (21, 19, 136, 398), (22, 24, 136, 305),
                              (10, 12, 503, 764), (10, 8, 505, 764), (4, 6, 503, 764), (3, 1, 560, 764)):
    serit(m, X[kaynak], X[hedef], y0, y1)
# orta şerit (13/12 ve 19/6 arasındaki boşluk): ahşap damarı dikey olduğundan temiz bandın sütun ortalaması uzatılır
for x in (X[13], X[19]):
    bant = ham[440:450, x - 42:x + 42].astype(np.float32).mean(axis=0)
    # ton: yandaki boş krem alanın ortalamasına çek (bant taş gölgesi yüzünden koyu)
    kx = x + 64
    ton = ham[405:475, kx - 22:kx + 22].reshape(-1, 3).astype(np.float32).mean(axis=0)
    bant = bant - bant.mean(axis=0) + ton
    gurultu = np.random.default_rng(7).normal(0, 2.0, (110, 84, 3))
    yama = np.clip(bant[None, :, :] + gurultu, 0, 255)
    # üst ve alt kenarda 5 px yumuşak geçiş
    a = np.ones((110, 84, 1), np.float32); a[:6] *= np.linspace(0.1, 1, 6)[:, None, None]
    yan = np.ones(84, np.float32); yan[:12] = np.linspace(0.15, 1, 12); yan[-12:] = np.linspace(1, 0.15, 12)
    a *= yan[None, :, None]
    alan = m[395:505, x - 42:x + 42].astype(np.float32)
    m[395:505, x - 42:x + 42] = (alan * (1 - a) + yama * a).astype(np.uint8)
    # alttaki lacivert üçgenin ucu: 503-560 satırlarındaki genişlikten doğrusal uzat
    ys, ws, cs = [], [], []
    for y in range(505, 600, 5):
        row = m[y, x - 42:x + 42].astype(int)
        lac = np.where((row[:, 0] - row[:, 2] > 40))[0]
        if len(lac) > 1:
            ys.append(y); ws.append((lac[-1] - lac[0]) / 2); cs.append((lac[-1] + lac[0]) / 2)
    if len(ys) > 3:
        k, c0 = np.polyfit(ys, ws, 1)
        renk = m[506, int(x - 42 + np.mean(cs))].astype(np.float32)
        orta = x - 42 + np.mean(cs)
        for y in range(470, 506):
            w = k * y + c0
            if w <= 0.4:
                continue
            for xx in range(int(orta - w - 1), int(orta + w + 2)):
                d = min(1.0, max(0.0, w + 0.5 - abs(xx - orta)))
                m[y, xx] = (m[y, xx] * (1 - d) + renk * d).astype(np.uint8)

# --- canlı yazılan alanlar
m = yazi_sil(m, 196, 8, 528, 46, esik=120, genis=3)            # "Tavla · Bota Karşı"
# "ANTRENMAN": hap içini satır satır iki uçtaki iç renkten doğrusal doldur
for y in range(55, 74):
    sol, sag = ham[y, 266].astype(np.float32), ham[y, 446].astype(np.float32)
    t = np.linspace(0, 1, 446 - 266)[:, None]
    m[y, 266:446] = (sol * (1 - t) + sag * t).astype(np.uint8)
m = yazi_sil(m, 962, 18, 1078, 58, esik=150)                   # 12.750
m = yazi_sil(m, 1255, 18, 1322, 58, esik=150)                  # 840
m = yazi_sil(m, 170, 270, 250, 332, esik=140)                  # Bot (Orta)
m = yazi_sil(m, 176, 606, 240, 640, esik=140)                  # Sen
m = yazi_sil(m, 1668, 172, 1792, 214, esik=110)                # Bot'ta
m = yazi_sil(m, 1704, 471, 1770, 500, esik=140)                # Aktif
m = yazi_sil(m, 898, 165, 962, 196, esik=140)                  # pip üst
m = yazi_sil(m, 898, 710, 962, 741, esik=140)                  # pip alt
# zarlar: iki zarın tamamı (panel içi koyu zemin)
m = kutu_sil(m, 1606, 297, 1694, 384)
m = kutu_sil(m, 1706, 297, 1794, 384)
kaydet(m, "masa.webp", q=86)
print("tamam", OUT)
