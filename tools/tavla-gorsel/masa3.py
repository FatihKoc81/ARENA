# Canlı Salon tavla masası, sahibinin 2 Aralık 2026'da gönderdiği 1870×841 görsel (kırmızı/lacivert noktalar,
# yıldızlı krem/kırmızı pullar, "Aktif · Otomatik Zar"). Zemini ve pul sprite'larını üretir: pullar, canlı yazılan
# alanlar (başlık, altın, elmas, adlar, pip, Aktif) temizlenir; sahibin fotoğrafı genel siluetle değiştirilir.
# Kullanım:  python3 tools/tavla-gorsel/masa3.py <masa.png>
# Gerekenler: pillow, numpy, opencv-python-headless.
import sys, os
import numpy as np
import cv2
from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), "..", "..", "assets", "tavla")


def yukle(p):
    return cv2.cvtColor(np.array(Image.open(p).convert("RGB")), cv2.COLOR_RGB2BGR)


def kaydet(img, ad, q=88, alfa=None):
    im = Image.fromarray(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))
    if alfa is not None:
        im = im.convert("RGBA"); im.putalpha(Image.fromarray(alfa))
    im.save(os.path.join(OUT, ad), "WEBP", quality=q, method=6)


def yazi_sil(img, x0, y0, x1, y1, esik=150, genis=3, r=6):
    hsv = cv2.cvtColor(img[y0:y1, x0:x1], cv2.COLOR_BGR2HSV)
    m = (hsv[:, :, 2] > esik).astype(np.uint8) * 255
    m = cv2.dilate(m, np.ones((genis * 2 + 1, genis * 2 + 1), np.uint8))
    maske = np.zeros(img.shape[:2], np.uint8); maske[y0:y1, x0:x1] = m
    return cv2.inpaint(img, maske, r, cv2.INPAINT_TELEA)


def yumusak_kopya(hedef, kaynak, hx, hy, kx, ky, w, h, kenar=6, ton=False):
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


def keskin(img, miktar=0.7, yaricap=1.4):
    """Bulanık kenarları netleştirir (unsharp mask)."""
    b = cv2.GaussianBlur(img, (0, 0), yaricap)
    return cv2.addWeighted(img, 1 + miktar, b, -miktar, 0)


m = yukle(sys.argv[1])
assert m.shape[:2] == (841, 1870), "görsel 1870×841 olmalı"
ham = m.copy()

# ---------------------------------------------------------------- pul sprite'ları (yığının ortaya en yakın, tamamı görünen pulu)
def tas_kes(cx, cy, r, ad):
    s = ham[cy - r:cy + r, cx - r:cx + r].copy()
    a = np.zeros((2 * r, 2 * r), np.uint8)
    cv2.circle(a, (r, r), r - 1, 255, -1, lineType=cv2.LINE_AA)
    a = cv2.GaussianBlur(a, (3, 3), 0)
    s = keskin(cv2.resize(s, None, fx=2, fy=2, interpolation=cv2.INTER_LANCZOS4))
    kaydet(s, ad, q=94, alfa=cv2.resize(a, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC))

# Pul sprite'ları artık çizimle üretilir (tools/tavla-gorsel/pul.py, keskin); görselden kesme yapılmaz.

# ---------------------------------------------------------------- pulları kaldır
X = {13: 418, 14: 500, 15: 585, 16: 667, 17: 750, 18: 833, 19: 1045, 20: 1126, 21: 1208, 22: 1292, 23: 1375, 24: 1458,
     12: 425, 11: 508, 10: 593, 9: 677, 8: 757, 7: 840, 6: 1052, 5: 1133, 4: 1217, 3: 1300, 2: 1383, 1: 1463}
W = 88
# Her dolu nokta, süsten uzak aynı renkli boş noktanın tamamıyla (tabandan ucun altına kadar) tek parça değiştirilir.
for kaynak, hedef, y0, y1 in ((23, 13, 142, 430), (23, 17, 142, 430), (23, 19, 142, 430), (20, 24, 142, 405),
                              (2, 12, 420, 722), (2, 8, 420, 722), (2, 6, 420, 722), (7, 1, 400, 722)):
    yumusak_kopya(m, ham, X[hedef] - W // 2, y0, X[kaynak] - W // 2, y0, W, y1 - y0, kenar=8, ton=True)

# ---------------------------------------------------------------- canlı yazılan alanlar
m = yazi_sil(m, 138, 2, 480, 50, esik=120, genis=3)              # "Tavla · Bota Karşı"
for y in range(55, 78):                                           # "ANTRENMAN": hap içi satır satır
    sol, sag = ham[y, 214].astype(np.float32), ham[y, 384].astype(np.float32)
    t = np.linspace(0, 1, 384 - 214)[:, None]
    m[y, 214:384] = (sol * (1 - t) + sag * t).astype(np.uint8)
m = yazi_sil(m, 810, 18, 1000, 76, esik=150)                     # 51.650
m = yazi_sil(m, 1262, 26, 1312, 68, esik=150)                    # 0
m = yazi_sil(m, 90, 358, 232, 424, esik=140)                     # Bot (Orta)
m = yazi_sil(m, 1684, 376, 1772, 420, esik=140)                  # Sen
m = yazi_sil(m, 1680, 608, 1796, 649, esik=140)                  # Aktif
m = yazi_sil(m, 902, 182, 978, 226, esik=140)                    # pip üst (Siz)
m = yazi_sil(m, 902, 674, 978, 718, esik=140)                    # pip alt (Rakip)

# ---------------------------------------------------------------- Sen avatarı: genel siluet, bayrak rozeti korunur
cx0, cy0, r0 = 1726, 316, 49
av = np.array(Image.open(os.path.join(OUT, "av-sen.webp")).convert("RGBA").resize((2 * r0, 2 * r0), Image.LANCZOS))
avb = cv2.cvtColor(av[:, :, :3], cv2.COLOR_RGB2BGR).astype(np.float32)
daire = np.zeros((2 * r0, 2 * r0), np.uint8); cv2.circle(daire, (r0, r0), r0, 255, -1, lineType=cv2.LINE_AA)
a = (daire.astype(np.float32) / 255)[:, :, None]
bolge = m[cy0 - r0:cy0 + r0, cx0 - r0:cx0 + r0].astype(np.float32)
zemin = np.full_like(bolge, (40, 22, 12))                         # koyu lacivert taban
ava = (av[:, :, 3:4].astype(np.float32) / 255)
ic = zemin * (1 - ava) + avb * ava
yeni = (bolge * (1 - a) + ic * a)
hsv = cv2.cvtColor(ham[cy0 - r0:cy0 + r0, cx0 - r0:cx0 + r0], cv2.COLOR_BGR2HSV)
rozet = ((((hsv[:, :, 0] < 8) | (hsv[:, :, 0] > 170)) & (hsv[:, :, 1] > 150) & (hsv[:, :, 2] > 120)) | (hsv[:, :, 1] < 40) & (hsv[:, :, 2] > 200)).astype(np.uint8)
yy, xx = np.mgrid[0:2 * r0, 0:2 * r0]
rozet &= (((xx - 1772 + cx0 - r0) ** 2 + (yy - 352 + cy0 - r0) ** 2) < 24 ** 2).astype(np.uint8)
rozet = cv2.GaussianBlur(cv2.dilate(rozet * 255, np.ones((3, 3), np.uint8)), (3, 3), 0).astype(np.float32)[:, :, None] / 255
yeni = yeni * (1 - rozet) + ham[cy0 - r0:cy0 + r0, cx0 - r0:cx0 + r0].astype(np.float32) * rozet
m[cy0 - r0:cy0 + r0, cx0 - r0:cx0 + r0] = np.clip(yeni, 0, 255).astype(np.uint8)

# ---------------------------------------------------------------- simetri (sahip 2 Aralık): Bot ve Sen kartları aynı boyda,
# tahtaya ve yakın oldukları ekran kenarına eşit uzaklıkta; tahtanın merkezi ekranın merkezi (x = 935).
def kart_yapistir(hedef, parca, x, y, kenar=12):
    h, w = parca.shape[:2]
    a = np.zeros((h, w), np.float32); a[kenar:-kenar, kenar:-kenar] = 1
    a = cv2.GaussianBlur(a, (0, 0), kenar / 2)[:, :, None]
    d = hedef[y:y + h, x:x + w].astype(np.float32)
    hedef[y:y + h, x:x + w] = (d * (1 - a) + parca.astype(np.float32) * a).astype(np.uint8)

def duvar_doldur(hedef, x0, x1, y0, y1, ky0, ky1):
    """x0..x1 şeridini aynı sütunların duvar dokusuyla (ky0..ky1 satırları, tekrarlı) doldurur."""
    doku = hedef[ky0:ky1, x0:x1].copy()
    tekrar = np.concatenate([doku, doku[::-1]] * ((y1 - y0) // (2 * (ky1 - ky0)) + 1), axis=0)[:y1 - y0]
    ust = hedef.copy(); ust[y0:y1, x0:x1] = tekrar
    yumusak_kopya(hedef, ust, x0 - 4, y0, x0 - 4, y0, x1 - x0 + 8, y1 - y0, kenar=6)

bot_kart = m[220:460, 42:274].copy()                              # çerçeve 64..252 × 242..438, ışıması dahil
# Sen kartı = Bot kartının çerçevesinin birebir kopyası (aynı ölçü); robotun yerine Sen avatarı (halka + bayrak) aynı boyda.
sen_kart = bot_kart.copy()
icrenk = tuple(int(v) for v in np.median(bot_kart[150:200, 40:60].reshape(-1, 3), axis=0))
cv2.circle(sen_kart, (118, 88), 54, icrenk, -1, lineType=cv2.LINE_AA)
SR = 64                                                           # Sen avatarı: merkez (1726,316), halka r≈53, bayrak sağ altta
kaynak = m[316 - SR:316 + SR, 1726 - SR:1726 + SR].copy()
km = np.zeros((2 * SR, 2 * SR), np.uint8)
cv2.circle(km, (SR, SR), 56, 255, -1, lineType=cv2.LINE_AA); cv2.circle(km, (SR + 46, SR + 36), 21, 255, -1, lineType=cv2.LINE_AA)
olc = 49 / 56                                                     # halkayı robotun halkası (r≈49) kadar yap
n = int(round(2 * SR * olc))
kaynak = cv2.resize(kaynak, (n, n), interpolation=cv2.INTER_AREA)
km = cv2.GaussianBlur(cv2.resize(km, (n, n), interpolation=cv2.INTER_AREA), (3, 3), 0).astype(np.float32)[:, :, None] / 255
x0, y0 = 118 - n // 2, 88 - n // 2
bolge = sen_kart[y0:y0 + n, x0:x0 + n].astype(np.float32)
sen_kart[y0:y0 + n, x0:x0 + n] = (bolge * (1 - km) + kaynak.astype(np.float32) * km).astype(np.uint8)
duvar_doldur(m, 214, 262, 214, 468, 100, 214)
duvar_doldur(m, 1612, 1660, 214, 468, 100, 214)
kart_yapistir(m, bot_kart, 14, 220)                               # altın çerçeve 38..219, ekran kenarına ve tahtaya 38 px
kart_yapistir(m, sen_kart, 1626, 220)                             # ayna: 1650..1831

# ---------------------------------------------------------------- üst simgeler eşit aralıklı (merkezler 1510 / 1607 / 1705 / 1802;
# Geri 68 ile Ayarlar 1802 kenara eşit) ve sağ sütun hizalı (Geri Al ile Otomatik Zar 1630..1848), sahip 2 Aralık.
def daire_tasi(img, cx, cy, dx, r=42):
    eski = np.zeros(img.shape[:2], np.uint8); cv2.circle(eski, (cx, cy), r, 255, -1)
    yeni = np.roll(eski, dx, axis=1)
    kayan = np.roll(img, dx, axis=1)
    img = cv2.inpaint(img, cv2.dilate(cv2.bitwise_and(eski, cv2.bitwise_not(yeni)), np.ones((5, 5), np.uint8)), 5, cv2.INPAINT_TELEA)
    a = cv2.GaussianBlur(yeni, (0, 0), 2).astype(np.float32)[:, :, None] / 255
    return (img.astype(np.float32) * (1 - a) + kayan.astype(np.float32) * a).astype(np.uint8)

m = daire_tasi(m, 1608, 42, -1)
m = daire_tasi(m, 1702, 40, 3)
OX0, OX1, OY0, OY1 = 1600, 1860, 588, 722                         # Otomatik Zar (ışımasıyla): 1623..1843 → 1630..1848
parca = m[OY0:OY1, OX0:OX1].copy()
yw = int(round((OX1 - OX0) * 218 / 220))
parca = cv2.resize(parca, (yw, OY1 - OY0), interpolation=cv2.INTER_AREA)
hx = int(round(1630 - (1623 - OX0) * 218 / 220))
bos = np.zeros(m.shape[:2], np.uint8); bos[OY0 + 4:OY1 - 4, OX0:hx + 14] = 255
m = cv2.inpaint(m, bos, 9, cv2.INPAINT_TELEA)
kart_yapistir(m, parca, hx, OY0, kenar=10)

# ---------------------------------------------------------------- çerez tabağı tahtanın altında kalmasın (sahip 2 Aralık): 32 px sola
KX, KY, KA, KB, KD = 198, 746, 80, 66, -32                        # tabak elipsi (gölgesiyle) ve kayma
tm = np.zeros((841, 1870), np.uint8); cv2.ellipse(tm, (KX, KY), (KA, KB), 0, 0, 360, 255, -1)
yeni_tm = np.roll(tm, KD, axis=1)
kayan = np.roll(m, KD, axis=1)
bos = cv2.dilate(cv2.bitwise_and(tm, cv2.bitwise_not(yeni_tm)), np.ones((7, 7), np.uint8))
m = cv2.inpaint(m, bos, 9, cv2.INPAINT_TELEA)                     # tabağın boşalan sağ kenarı: masa ahşabı
ta = cv2.GaussianBlur(yeni_tm, (0, 0), 3).astype(np.float32)[:, :, None] / 255
m = (m.astype(np.float32) * (1 - ta) + kayan.astype(np.float32) * ta).astype(np.uint8)

# ---------------------------------------------------------------- tahta büyütülür (sahip 2 Aralık: "aşağı ve yanlara biraz büyüt")
# Üst kenarın ortası (940, 92) sabit, ×1.05; canli-salon.js BUYUT ile aynı olmalı.
S, AX, AY, MX = 1.05, 940, 92, 931.5                             # tahtanın altın kenarı 258.5..1611.5, ortası 935 (ekran ortası)
M = np.float32([[S, 0, MX - S * AX], [0, S, AY * (1 - S)]])
buyuk = cv2.warpAffine(m, M, (1870, 841), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE)
ma = np.zeros((841, 1870), np.uint8)
cv2.rectangle(ma, (336, 90), (1544, 796), 255, -1)
cv2.rectangle(ma, (286, 140), (1594, 746), 255, -1)
for cx_, cy_ in ((336, 140), (1544, 140), (336, 746), (1544, 746)):
    cv2.circle(ma, (cx_, cy_), 50, 255, -1, lineType=cv2.LINE_AA)
ma = cv2.warpAffine(ma, M, (1870, 841), flags=cv2.INTER_LINEAR)
ma = cv2.GaussianBlur(ma, (0, 0), 3).astype(np.float32)[:, :, None] / 255
m = (m.astype(np.float32) * (1 - ma) + buyuk.astype(np.float32) * ma).astype(np.uint8)

# ---------------------------------------------------------------- net ve keskin: 2× çözünürlük (3740×1682) + netleştirme
m = keskin(cv2.resize(m, None, fx=2, fy=2, interpolation=cv2.INTER_LANCZOS4), 0.8, 1.6)
kaydet(m, "masa.webp", q=88)
