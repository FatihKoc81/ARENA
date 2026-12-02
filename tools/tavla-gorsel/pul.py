# Tavla pulları (tas-beyaz.webp, tas-kirmizi.webp): sahibin 2 Aralık görselindeki yıldızlı krem/kırmızı pulların
# keskin, çizimle yeniden üretilmiş hâli (sahip: "Pulları keskinleştir"). 4× büyük çizilip 264 px'e küçültülür.
# Kullanım:  python3 tools/tavla-gorsel/pul.py      Gerekenler: pillow, numpy.
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = os.path.join(os.path.dirname(__file__), "..", "..", "assets", "tavla")
N, SS = 264, 4
B = N * SS
C = B / 2


def radyal(merkez, kenar, cx=0.5, cy=0.42, us=1.0):
    y, x = np.mgrid[0:B, 0:B].astype(np.float32) / B
    d = np.clip(np.sqrt((x - cx) ** 2 + (y - cy) ** 2) / 0.5, 0, 1) ** us
    m, k = np.array(merkez, np.float32), np.array(kenar, np.float32)
    return Image.fromarray((m * (1 - d[..., None]) + k * d[..., None]).astype(np.uint8), "RGB").convert("RGBA")


def daire_maske(r, bulanik=0):
    m = Image.new("L", (B, B), 0)
    ImageDraw.Draw(m).ellipse((C - r, C - r, C + r, C + r), fill=255)
    return m.filter(ImageFilter.GaussianBlur(bulanik)) if bulanik else m


def yildiz(r_dis, r_ic, uc=8, don=0.0):
    p = []
    for i in range(uc * 2):
        a = np.pi * i / uc + don - np.pi / 2
        r = r_dis if i % 2 == 0 else r_ic
        p.append((C + r * np.cos(a), C + r * np.sin(a)))
    return p


def pul(renk):
    beyaz = renk == "beyaz"
    R = B * 0.49
    im = Image.new("RGBA", (B, B), (0, 0, 0, 0))
    # dış kenar (koyu turuncu / bordo halka)
    im.paste(radyal((236, 120, 40) if beyaz else (150, 18, 14), (150, 52, 10) if beyaz else (70, 4, 6), us=1.6), (0, 0), daire_maske(R))
    # ince açık halka
    im.paste(Image.new("RGBA", (B, B), (255, 240, 214, 255) if beyaz else (255, 150, 120, 255)), (0, 0), daire_maske(R * 0.9))
    # gövde
    govde = radyal((255, 252, 242) if beyaz else (255, 86, 60), (244, 176, 96) if beyaz else (176, 14, 10), us=1.3)
    im.paste(govde, (0, 0), daire_maske(R * 0.86))
    d = ImageDraw.Draw(im)
    # yıldız amblemi
    if beyaz:
        d.polygon(yildiz(R * 0.5, R * 0.27), fill=(178, 62, 12, 255))
        d.polygon(yildiz(R * 0.44, R * 0.22), fill=(222, 108, 30, 255))
        for i in range(8):
            a = np.pi * i / 4 - np.pi / 2 + np.pi / 8
            x, y, rr = C + R * 0.27 * np.cos(a), C + R * 0.27 * np.sin(a), R * 0.055
            d.ellipse((x - rr, y - rr, x + rr, y + rr), fill=(150, 40, 10, 255))
        d.ellipse((C - R * 0.17, C - R * 0.17, C + R * 0.17, C + R * 0.17), fill=(196, 54, 26, 255))
        d.ellipse((C - R * 0.1, C - R * 0.13, C + R * 0.08, C + R * 0.03), fill=(255, 196, 150, 255))
    else:
        d.polygon(yildiz(R * 0.5, R * 0.27), fill=(196, 110, 10, 255))
        d.polygon(yildiz(R * 0.44, R * 0.22), fill=(255, 206, 70, 255))
        d.ellipse((C - R * 0.2, C - R * 0.2, C + R * 0.2, C + R * 0.2), fill=(232, 150, 24, 255))
        d.ellipse((C - R * 0.12, C - R * 0.14, C + R * 0.1, C + R * 0.04), fill=(255, 236, 160, 255))
    # parlama (üst yay)
    p = Image.new("L", (B, B), 0)
    ImageDraw.Draw(p).ellipse((C - R * 0.62, C - R * 0.8, C + R * 0.62, C - R * 0.12), fill=110 if beyaz else 90)
    p = Image.composite(p, Image.new("L", (B, B), 0), daire_maske(R * 0.84)).filter(ImageFilter.GaussianBlur(SS * 4))
    im = Image.alpha_composite(im, Image.merge("RGBA", (Image.new("L", (B, B), 255),) * 3 + (p,)))
    # alt gölge (hacim)
    g = daire_maske(R * 0.86)
    alt = Image.new("L", (B, B), 0)
    ImageDraw.Draw(alt).ellipse((C - R * 1.1, C - R * 0.2, C + R * 1.1, C + R * 1.6), fill=60)
    alt = Image.composite(alt, Image.new("L", (B, B), 0), g).filter(ImageFilter.GaussianBlur(SS * 6))
    im = Image.alpha_composite(im, Image.merge("RGBA", (Image.new("L", (B, B), 90 if beyaz else 40),) * 3 + (alt,)))
    im.putalpha(Image.composite(im.getchannel("A"), Image.new("L", (B, B), 0), daire_maske(R)))
    return im.resize((N, N), Image.LANCZOS)


for r in ("beyaz", "kirmizi"):
    pul(r).save(os.path.join(OUT, "tas-" + r + ".webp"), "WEBP", quality=95, method=6)
