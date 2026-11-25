#!/usr/bin/env python3
"""Dini İmtihan soru havuzu ve serileri üretir.

Kaynak: tools/dini/<zorluk>.txt  (1 = en kolay ... 10 = en zor)
Satır: soru|doğru|yanlış1|yanlış2|yanlış3
Çıktı: dini-sorular.js  (DINI_SORULAR + DINI_SERILER)

Kurallar (Milyoner ile aynı):
- 50 bölüm x 15 soru. Bölüm L'nin N. sorusu, sıralamada (N-1)*50+(L-1). sıradaki sorudur;
  böylece bölüm içinde sorular zorlaşır ve her bölümün N. sorusu bir önceki bölümün N. sorusundan
  zor ya da aynı zorluk seviyesindedir (zorluk düşmez).
- SERI_SAYISI seri vardır. Birbirine en fazla YAKIN seri uzaklıktaki iki seride aynı bölümde aynı soru çıkmaz
  (yanlış cevapta ve bölüm yeniden başlarken sıradaki seriye geçilir).
"""
import json, random, re, sys, difflib, os
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SEVIYE, SORU, SERI_SAYISI, YAKIN = 50, 15, 12, 3

def yukle():
    havuz = []
    for zor in range(1, 11):
        for no, satir in enumerate(open(os.path.join(KOK, "tools", "dini", f"{zor}.txt"), encoding="utf-8"), 1):
            satir = satir.strip()
            if not satir: continue
            p = [x.strip() for x in satir.split("|")]
            if len(p) != 5 or not all(p): sys.exit(f"{zor}.txt:{no}: 5 alan olmalı")
            if len(set(p[1:])) != 4: sys.exit(f"{zor}.txt:{no}: şıklar farklı olmalı")
            havuz.append((p[0], p[1:], zor))
    norm = lambda s: re.sub(r"[^a-zçğıöşü0-9]", "", s.lower())
    gor = {}
    for i, (q, _, z) in enumerate(havuz):
        k = norm(q)
        if k in gor: sys.exit(f"Tekrarlanan soru: {q}")
        gor[k] = i
    return havuz

def seriler(havuz, tohum=20261125):
    rnd = random.Random(tohum)
    gerek = SEVIYE * SORU
    # zorluk gruplarına göre, her grubun kaç soru vereceği (orana göre)
    gruplar = {}
    for i, (_, _, z) in enumerate(havuz): gruplar.setdefault(z, []).append(i)
    toplam = len(havuz)
    kota, kalan = {}, gerek
    zs = sorted(gruplar)
    for z in zs[:-1]:
        kota[z] = round(len(gruplar[z]) * gerek / toplam); kalan -= kota[z]
    kota[zs[-1]] = kalan
    # sıra konumu -> zorluk (her seride aynı)
    konum_zor = [z for z in zs for _ in range(kota[z])]
    yer = lambda L, N: (N - 1) * SEVIYE + (L - 1)
    bolum = {}  # konum -> bölüm (L)
    for L in range(1, SEVIYE + 1):
        for N in range(1, SORU + 1): bolum[yer(L, N)] = L
    tum = []  # her seri: konum -> soru
    for s in range(SERI_SAYISI):
        dizi = []
        for z in zs:
            g = gruplar[z][:]; rnd.shuffle(g); dizi += g[:kota[z]]
        tum.append(dizi)
    def komsular(s):
        return [(s + d) % SERI_SAYISI for d in range(-YAKIN, YAKIN + 1) if d and (s + d) % SERI_SAYISI != s]
    def bolumu(s, q):  # serideki bölüm (yoksa None)
        return yerler[s].get(q)
    yerler = [{q: bolum[k] for k, q in enumerate(d)} for d in tum]
    def cakisma(s, q, L):
        return any(yerler[t].get(q) == L for t in komsular(s))
    for tur in range(200):
        degisti = 0
        for s in range(SERI_SAYISI):
            for k in range(gerek):
                q = tum[s][k]; L = bolum[k]
                if not cakisma(s, q, L): continue
                z = konum_zor[k]
                # aynı zorluktaki başka bir konumla ya da kullanılmayan bir soruyla değiştir
                adaylar = [k2 for k2 in range(gerek) if konum_zor[k2] == z and k2 != k]
                rnd.shuffle(adaylar)
                kullanilmayan = [x for x in gruplar[z] if x not in yerler[s]]
                rnd.shuffle(kullanilmayan)
                tamam = False
                for x in kullanilmayan[:40]:
                    if not cakisma(s, x, L):
                        del yerler[s][q]; tum[s][k] = x; yerler[s][x] = L; tamam = True; break
                if not tamam:
                    for k2 in adaylar:
                        q2, L2 = tum[s][k2], bolum[k2]
                        if not cakisma(s, q, L2) and not cakisma(s, q2, L):
                            tum[s][k], tum[s][k2] = q2, q; yerler[s][q] = L2; yerler[s][q2] = L; tamam = True; break
                degisti += 1
        if not degisti: break
    hata = sum(cakisma(s, q, bolum[k]) for s in range(SERI_SAYISI) for k, q in enumerate(tum[s]))
    if hata: sys.exit(f"{hata} çakışma kaldı")
    out = []
    for s in range(SERI_SAYISI):
        out.append([[tum[s][yer(L, N)] for N in range(1, SORU + 1)] for L in range(1, SEVIYE + 1)])
    # doğrulama: zorluk hiçbir yerde düşmüyor
    for s in range(SERI_SAYISI):
        for L in range(SEVIYE):
            zl = [havuz[i][2] for i in out[s][L]]
            assert zl == sorted(zl), (s, L)
            if L: assert all(havuz[a][2] >= havuz[b][2] for a, b in zip(out[s][L], out[s][L - 1]))
            assert len(set(out[s][L])) == SORU
        assert len({i for b in out[s] for i in b}) == gerek
    return out

def main():
    havuz = yukle()
    sr = seriler(havuz)
    js = ["// Dini İmtihan soru havuzu ve serileri. tools/dini-seriler.py ile üretilir; elle değiştirmeyin.",
          "// Soru: [soru, [doğru, yanlış, yanlış, yanlış], 0, zorluk 1-10]. Şıklar oyunda karıştırılır.",
          "var DINI_SORULAR = " + json.dumps([[q, s, 0, z] for q, s, z in havuz], ensure_ascii=False, separators=(",", ":")) + ";",
          "var DINI_SERILER = { havuz: %d, seviye: %d, soru: %d, seri: %s };" % (len(havuz), SEVIYE, SORU, json.dumps(sr, separators=(",", ":")))]
    open(os.path.join(KOK, "dini-sorular.js"), "w", encoding="utf-8").write("\n".join(js) + "\n")
    from collections import Counter
    print(len(havuz), "soru;", dict(Counter(z for _, _, z in havuz)))
    # benzer soru uyarısı
    qs = [q for q, _, _ in havuz]
    for i in range(len(qs)):
        for j in range(i + 1, len(qs)):
            if difflib.SequenceMatcher(None, qs[i], qs[j]).ratio() > 0.86: print("BENZER:", qs[i], "||", qs[j])
main()
