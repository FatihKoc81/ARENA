#!/usr/bin/env python3
"""Üst başlık (ARENA logosu + menü/zil/ayar düğmeleri) vektör olarak (sahip 2026-11-28: "üstteki Arena ve yanlarındaki
butonlar net değil"). Eski arena-header.webp 691×108 px'ti ve başlığa gerilerek büyütülüyordu.
Çalıştır: python3 tools/baslik-svg.py → assets/baslik/{zemin,logo,menu,zil,ayar}.svg"""
import math, os

OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "baslik")
F = 'font-family="Roboto,\'Arial Black\',Arial,Helvetica,sans-serif"'

ALTIN = ('<linearGradient id="altin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff4b0"/>'
         '<stop offset=".45" stop-color="#f5c542"/><stop offset=".75" stop-color="#c98a14"/><stop offset="1" stop-color="#8a5a08"/></linearGradient>')

def zemin():
    isinlar = "".join(
        f'<path d="M345 60 L{345 + 520 * math.cos(a):.1f} {60 + 520 * math.sin(a):.1f} L{345 + 520 * math.cos(a + .05):.1f} {60 + 520 * math.sin(a + .05):.1f}Z" fill="#3d8bff" opacity=".10"/>'
        for a in [math.radians(d) for d in range(-180, 1, 12)])
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 690 108" preserveAspectRatio="none"><defs>'
            '<linearGradient id="z" x2="0" y2="1"><stop stop-color="#071636"/><stop offset="1" stop-color="#030a1d"/></linearGradient>'
            '<radialGradient id="p" cx=".5" cy=".55" r=".5"><stop stop-color="#1f6bff" stop-opacity=".55"/><stop offset=".6" stop-color="#0d3a9e" stop-opacity=".25"/><stop offset="1" stop-color="#030a1d" stop-opacity="0"/></radialGradient>'
            '</defs><rect width="690" height="108" fill="url(#z)"/>' + isinlas_kirp(isinlar) +
            '<ellipse cx="345" cy="60" rx="300" ry="70" fill="url(#p)"/>'
            '<rect y="106" width="690" height="2" fill="#14345f"/></svg>')

def isinlas_kirp(s):
    return '<g clip-path="inset(0)">' + s + '</g>'

def defne(yon):
    # yon=-1 sol dal, +1 sağ dal: yazının yanında, alttan dışa ve yukarı kıvrılan dal; yapraklar dalın iki yanında
    cx, cy, rx, ry = 150, 90, 134, 58
    acilar = [128 + i * 13 for i in range(8)] if yon < 0 else [52 - i * 13 for i in range(8)]  # alttan yukarı
    nok = [(cx + rx * math.cos(math.radians(d)), cy + ry * math.sin(math.radians(d))) for d in acilar]
    sap = "M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in nok)
    p = [f'<path d="{sap}" fill="none" stroke="#c98a14" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>']
    for i, (x, y) in enumerate(nok):
        x2, y2 = nok[min(i + 1, len(nok) - 1)] if i < len(nok) - 1 else (2 * x - nok[i - 1][0], 2 * y - nok[i - 1][1])
        yon_aci = math.degrees(math.atan2(y2 - y, x2 - x)) + 90  # yaprak dal yönünde
        boy = 12.5 - i * .6
        for k in (-1, 1):
            p.append(f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{boy * .42:.1f}" ry="{boy:.1f}" fill="url(#altin)" stroke="#7a4d06" stroke-width=".8" '
                     f'transform="rotate({yon_aci + k * 40:.1f} {x:.1f} {y:.1f}) translate(0 {-boy * .8:.1f})"/>')
    return "".join(p)

def logo():
    # viewBox 300×170: taç, defne dalları, ARENA, OYUN PLATFORMU
    sol = [s for s in [defne(-1)]][0]
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 170"><defs>' + ALTIN +
            '<linearGradient id="gumus" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffffff"/><stop offset=".48" stop-color="#e9eef7"/>'
            '<stop offset=".52" stop-color="#9aa6bb"/><stop offset="1" stop-color="#dfe5f0"/></linearGradient>'
            '<filter id="g" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="2.5" stdDeviation="1.6" flood-color="#000" flood-opacity=".75"/></filter>'
            '<radialGradient id="h" cx=".5" cy=".5" r=".5"><stop stop-color="#ffd76a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd76a" stop-opacity="0"/></radialGradient>'
            '</defs>'
            '<ellipse cx="150" cy="26" rx="40" ry="22" fill="url(#h)"/>'
            # taç
            '<g filter="url(#g)"><path d="M120 44 L114 16 L132 30 L150 8 L168 30 L186 16 L180 44 Z" fill="url(#altin)" stroke="#7a4d06" stroke-width="1.6" stroke-linejoin="round"/>'
            '<rect x="119" y="42" width="62" height="9" rx="2.5" fill="url(#altin)" stroke="#7a4d06" stroke-width="1.4"/>'
            '<circle cx="150" cy="8" r="4" fill="#fff4b0" stroke="#7a4d06" stroke-width="1"/><circle cx="114" cy="16" r="3.4" fill="#fff4b0" stroke="#7a4d06"/><circle cx="186" cy="16" r="3.4" fill="#fff4b0" stroke="#7a4d06"/>'
            '<circle cx="150" cy="33" r="3.3" fill="#e5313d"/><circle cx="133" cy="37" r="2.4" fill="#2d7dff"/><circle cx="167" cy="37" r="2.4" fill="#2d7dff"/></g>'
            # defne dalları
            f'<g filter="url(#g)">{defne(-1)}</g><g filter="url(#g)">{defne(1)}</g>'
            # ARENA
            f'<g filter="url(#g)"><text x="150" y="116" text-anchor="middle" {F} font-weight="900" font-size="60" letter-spacing="0" '
            'fill="url(#gumus)" stroke="#2a3245" stroke-width="2.2" paint-order="stroke">ARENA</text></g>'
            f'<text x="150" y="142" text-anchor="middle" {F} font-weight="700" font-size="15" letter-spacing="2" fill="#e9eef7">OYUN PLATFORMU</text>'
            '</svg>')

def dugme(icerik, daire):
    kutu = ('<circle cx="50" cy="50" r="45" fill="url(#k)" stroke="#2d5aa8" stroke-width="3"/>' if daire else
            '<rect x="6" y="10" width="88" height="80" rx="20" fill="url(#k)" stroke="#2d5aa8" stroke-width="3"/>')
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs>'
            '<linearGradient id="k" x2="0" y2="1"><stop stop-color="#1a2d55"/><stop offset="1" stop-color="#0a1430"/></linearGradient>'
            '<filter id="g"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#000" flood-opacity=".6"/></filter></defs>'
            f'<g filter="url(#g)">{kutu}</g>{icerik}</svg>')

def menu():
    satir = "".join(f'<circle cx="28" cy="{y}" r="4.5" fill="#fff"/><rect x="36" y="{y - 3.5}" width="38" height="7" rx="3.5" fill="#fff"/>' for y in (34, 50, 66))
    return dugme(satir + '<circle cx="80" cy="20" r="12" fill="#ff2a2a" stroke="#fff" stroke-width="2.5"/>', False)

def zil():
    return dugme('<path d="M50 24c-12 0-19 9-19 20v13l-7 9h52l-7-9V44c0-11-7-20-19-20z" fill="none" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>'
                 '<path d="M43 71a7 7 0 0 0 14 0" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>'
                 f'<circle cx="72" cy="24" r="15" fill="#e8232f" stroke="#fff" stroke-width="2.5"/><text x="72" y="31" text-anchor="middle" {F} font-weight="900" font-size="20" fill="#fff">3</text>', True)

def ayar():
    dis = []
    for i in range(8):
        a = math.radians(i * 45)
        dis.append(f'<rect x="45" y="18" width="10" height="16" rx="2.5" fill="#fff" transform="rotate({i * 45} 50 50)"/>')
    return dugme("".join(dis) + '<circle cx="50" cy="50" r="20" fill="#fff"/><circle cx="50" cy="50" r="9" fill="#13254a"/>', True)

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for ad, f in (("zemin", zemin), ("logo", logo), ("menu", menu), ("zil", zil), ("ayar", ayar)):
        with open(os.path.join(OUT, ad + ".svg"), "w", encoding="utf-8") as h:
            h.write(f())
    print("yazıldı:", OUT)
