#!/usr/bin/env python3
"""Her oyun için ayrı kart simgesi (sahip 2026-11-28: "oyunların logoları hemen hemen aynı, oyunun mantığına uygun olsun").
Çalıştır: python3 tools/oyun-simgeleri.py  →  assets/game-art/oyun-<id>.svg
Tarz eski simgelerle aynı: 180×180, arkada renkli parıltı, degrade dolgu, açık kontur."""
import os

OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "game-art")

def grad(i, a, b, c):
    return f'<linearGradient id="{i}" x2="1" y2="1"><stop stop-color="{a}"/><stop offset=".5" stop-color="{b}"/><stop offset="1" stop-color="{c}"/></linearGradient>'

def svg(glow, body, defs=""):
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180"><defs>' + defs +
            '<filter id="s"><feGaussianBlur stdDeviation="6"/></filter></defs>'
            f'<circle cx="90" cy="92" r="66" fill="{glow}" opacity=".26" filter="url(#s)"/>' + body + '</svg>')

T = 'font-family="Arial,Helvetica,sans-serif" font-weight="900" text-anchor="middle"'
G = {
    "gold": grad("g", "#ffe08a", "#f2a227", "#9a4d10"),
    "blue": grad("b", "#9be7ff", "#2f8cff", "#1a3f9e"),
    "red": grad("r", "#ff9a8a", "#e8393a", "#7d1020"),
    "green": grad("e", "#a8f5b0", "#2fbf5a", "#126b34"),
    "violet": grad("v", "#e0b8ff", "#8c4dff", "#3c1a8f"),
    "wood": grad("w", "#e7b77a", "#a8692f", "#5b3312"),
    "dark": grad("d", "#4a5578", "#232a45", "#10142a"),
}

def tile(x, y, n, color, w=34, h=48):
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="6" fill="#fff8e6" stroke="#d9c79a" stroke-width="2"/>'
            f'<text x="{x + w / 2}" y="{y + h * .68}" font-size="{h * .5}" fill="{color}" {T}>{n}</text>')

ICONS = {}

# ── Masa ──
ICONS["okey"] = svg("#ffb642", '<rect x="18" y="104" width="144" height="26" rx="8" fill="url(#w)" stroke="#f3d29b" stroke-width="3"/>' +
    tile(26, 54, "7", "#e23b3b") + tile(64, 50, "8", "#2b6fe0") + tile(102, 50, "9", "#1d1d1d") + tile(140 - 2, 54, "5", "#e0a91a", w=30), G["wood"])
ICONS["yuzbir"] = svg("#ffcf5a", '<rect x="30" y="40" width="120" height="100" rx="16" fill="url(#g)" stroke="#fff0bf" stroke-width="4"/>'
    f'<rect x="44" y="54" width="92" height="72" rx="10" fill="#fff8e6"/><text x="90" y="104" font-size="40" fill="#b3261e" {T}>101</text>', G["gold"])
ICONS["canliSalon"] = svg("#ff9b54",
    '<rect x="22" y="38" width="136" height="104" rx="12" fill="url(#w)" stroke="#f7d9a8" stroke-width="4"/>'
    '<rect x="86" y="38" width="8" height="104" fill="#5b3312"/>'
    + "".join(f'<path d="M{30 + i * 18} 44l8 40 8-40z" fill="{"#f4e3c3" if i % 2 else "#8c2b1c"}"/>' for i in range(3))
    + "".join(f'<path d="M{102 + i * 18} 136l8-40 8 40z" fill="{"#8c2b1c" if i % 2 else "#f4e3c3"}"/>' for i in range(3))
    + '<rect x="98" y="58" width="22" height="22" rx="4" fill="#fff" stroke="#333" stroke-width="2"/><circle cx="104" cy="64" r="2.6"/><circle cx="114" cy="74" r="2.6"/>'
    '<rect x="124" y="70" width="22" height="22" rx="4" fill="#fff" stroke="#333" stroke-width="2"/><circle cx="130" cy="76" r="2.6"/><circle cx="135" cy="81" r="2.6"/><circle cx="140" cy="86" r="2.6"/>'
    '<path d="M150 22c0-6 10-6 10 0v14c0 6-10 6-10 0zM146 34a9 9 0 0 0 18 0M155 43v5" fill="#fff" stroke="#fff" stroke-width="2"/>', G["wood"])
ICONS["batak"] = svg("#7aa8ff", '<rect x="44" y="26" width="92" height="128" rx="12" fill="#fff" stroke="#c9d6ff" stroke-width="4" transform="rotate(-6 90 90)"/>'
    '<path d="M90 50c-26 26-38 34-38 50 0 12 14 20 30 10l-8 22h32l-8-22c16 10 30 2 30-10 0-16-12-24-38-50z" fill="url(#d)" transform="rotate(-6 90 90)"/>', G["dark"])
ICONS["poker"] = svg("#4be08a", '<rect x="34" y="34" width="62" height="88" rx="9" fill="#fff" stroke="#d8d8d8" stroke-width="3" transform="rotate(-14 65 78)"/>'
    f'<text x="58" y="88" font-size="34" fill="#d42a2a" {T} transform="rotate(-14 65 78)">A♥</text>'
    '<rect x="80" y="30" width="62" height="88" rx="9" fill="#fff" stroke="#d8d8d8" stroke-width="3" transform="rotate(10 111 74)"/>'
    f'<text x="112" y="86" font-size="34" fill="#1a1a1a" {T} transform="rotate(10 111 74)">A♠</text>'
    '<circle cx="62" cy="138" r="20" fill="url(#r)" stroke="#fff" stroke-width="4" stroke-dasharray="8 6"/><circle cx="112" cy="140" r="20" fill="url(#e)" stroke="#fff" stroke-width="4" stroke-dasharray="8 6"/>', G["red"] + G["green"])

# ── Strateji ──
board = "".join(f'<rect x="{30 + c * 30}" y="{30 + r * 30}" width="30" height="30" fill="{"#f1d3a0" if (r + c) % 2 == 0 else "#7a4321"}"/>' for r in range(4) for c in range(4))
ICONS["checkers"] = svg("#ff9b54", board + '<rect x="30" y="30" width="120" height="120" fill="none" stroke="#f7d9a8" stroke-width="4"/>'
    '<circle cx="75" cy="75" r="13" fill="url(#r)" stroke="#ffd0c8" stroke-width="3"/><circle cx="135" cy="75" r="13" fill="url(#r)" stroke="#ffd0c8" stroke-width="3"/>'
    '<circle cx="45" cy="135" r="13" fill="url(#d)" stroke="#9aa4c8" stroke-width="3"/><circle cx="105" cy="135" r="13" fill="url(#d)" stroke="#9aa4c8" stroke-width="3"/>'
    '<path d="M98 102l6-8 6 8 6-8 6 8v8H98z" fill="#ffd34d"/>', G["red"] + G["dark"])
c4 = [(0, 3, "r"), (1, 2, "r"), (2, 1, "r"), (3, 0, "r"), (1, 3, "g"), (2, 3, "g"), (2, 2, "g"), (3, 3, "g"), (3, 2, "r"), (3, 1, "g")]
ICONS["connectFour"] = svg("#4aa3ff", '<rect x="26" y="34" width="128" height="112" rx="14" fill="url(#b)" stroke="#cfe8ff" stroke-width="4"/>'
    + "".join(f'<circle cx="{46 + c * 29.3}" cy="{54 + r * 24}" r="10" fill="#0d1f4f"/>' for r in range(4) for c in range(5))
    + "".join(f'<circle cx="{46 + c * 29.3}" cy="{54 + r * 24}" r="10" fill="{"#ff4a4a" if k == "r" else "#ffd23f"}"/>' for c, r, k in c4)
    + '<path d="M46 126L134 54" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".85"/>', G["blue"])
ICONS["ticTacToeEski"] = svg("#ff6fa8", '<path d="M70 32v116M110 32v116M32 70h116M32 110h116" stroke="#e8edff" stroke-width="7" stroke-linecap="round"/>'
    '<path d="M40 40l20 20M60 40L40 60M120 120l20 20M140 120l-20 20" stroke="#ff5c8a" stroke-width="8" stroke-linecap="round"/>'
    '<circle cx="90" cy="90" r="11" fill="none" stroke="#4fc3ff" stroke-width="7"/><circle cx="130" cy="50" r="11" fill="none" stroke="#4fc3ff" stroke-width="7"/>'
    '<path d="M38 142L142 38" stroke="#ffd34d" stroke-width="5" stroke-linecap="round" opacity=".9"/>')
sos_h = [("S", "#59b6ff"), ("O", "#ff6b6b"), ("S", "#59b6ff")]
ICONS["ticTacToe"] = svg("#ff6fa8", "".join(f'<rect x="{18 + i * 50}" y="{28 + i * 34}" width="44" height="54" rx="9" fill="#0e1f47" stroke="#e8edff" stroke-width="3"/><text x="{40 + i * 50}" y="{68 + i * 34}" font-size="38" fill="{c}" {T}>{l}</text>' for i, (l, c) in enumerate(sos_h))
    + '<path d="M30 46L152 126" stroke="#2fbf5a" stroke-width="7" stroke-linecap="round" opacity=".85"/>')
letters = "ABCÇDEFGH"
ICONS["passaparola"] = svg("#24caff", '<circle cx="90" cy="90" r="58" fill="none" stroke="#2f8cff" stroke-width="3" opacity=".6"/>'
    + "".join(f'<circle cx="{90 + 56 * __import__("math").sin(i * 0.698):.1f}" cy="{90 - 56 * __import__("math").cos(i * 0.698):.1f}" r="15" fill="{"#2fbf5a" if i < 3 else ("#e8393a" if i == 3 else "url(#b)")}" stroke="#d9f6ff" stroke-width="2"/>'
              f'<text x="{90 + 56 * __import__("math").sin(i * 0.698):.1f}" y="{96 - 56 * __import__("math").cos(i * 0.698):.1f}" font-size="16" fill="#fff" {T}>{letters[i]}</text>' for i in range(9))
    + f'<circle cx="90" cy="90" r="24" fill="#0f2a66" stroke="#8beaff" stroke-width="3"/><text x="90" y="98" font-size="22" fill="#ffd34d" {T}>?</text>', G["blue"])
ICONS["kelime"] = svg("#a06bff", '<path d="M40 140L128 52M52 152L140 64" stroke="#e9e3ff" stroke-width="0"/>'
    '<path d="M42 138l84-84 12 2 2 12-84 84z" fill="#dfe6ff" stroke="#fff" stroke-width="2"/><path d="M138 138l-84-84-12 2-2 12 84 84z" fill="#dfe6ff" stroke="#fff" stroke-width="2"/>'
    '<rect x="30" y="126" width="26" height="10" rx="4" fill="#c7902f" transform="rotate(45 43 131)"/><rect x="124" y="126" width="26" height="10" rx="4" fill="#c7902f" transform="rotate(-45 137 131)"/>'
    f'<rect x="20" y="24" width="44" height="44" rx="10" fill="url(#v)" stroke="#fff" stroke-width="3"/><text x="42" y="56" font-size="28" fill="#fff" {T}>K</text>'
    f'<rect x="116" y="24" width="44" height="44" rx="10" fill="url(#r)" stroke="#fff" stroke-width="3"/><text x="138" y="56" font-size="28" fill="#fff" {T}>A</text>', G["violet"] + G["red"])
row = [("K", "#3a3f4b"), ("E", "#2fbf5a"), ("L", "#e0b21a"), ("İ", "#2fbf5a"), ("M", "#3a3f4b")]
ICONS["wordle"] = svg("#2fbf5a", "".join(f'<rect x="{16 + i * 30}" y="44" width="27" height="27" rx="4" fill="{c}" stroke="#fff" stroke-width="2"/><text x="{29.5 + i * 30}" y="65" font-size="18" fill="#fff" {T}>{l}</text>' for i, (l, c) in enumerate(row))
    + "".join(f'<rect x="{16 + i * 30}" y="78" width="27" height="27" rx="4" fill="none" stroke="#9aa4c8" stroke-width="2"/>' for i in range(5))
    + '<circle cx="112" cy="122" r="24" fill="#ffffff22" stroke="#ffd34d" stroke-width="7"/><path d="M128 140l22 22" stroke="#ffd34d" stroke-width="11" stroke-linecap="round"/>')
pts = [(48, 52, "H"), (118, 44, "A"), (136, 112, "R"), (70, 128, "F")]
ICONS["rotasyon"] = svg("#ff9b54", '<path d="M48 52L118 44L136 112L70 128" fill="none" stroke="#ffd34d" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>'
    + "".join(f'<circle cx="{x}" cy="{y}" r="20" fill="url(#g)" stroke="#fff3cc" stroke-width="3"/><text x="{x}" y="{y + 8}" font-size="22" fill="#5b2a06" {T}>{l}</text>' for x, y, l in pts), G["gold"])
ICONS["wordScramble"] = svg("#ff6fa8", "".join(
    f'<g transform="rotate({r} {x + 22} {y + 22})"><rect x="{x}" y="{y}" width="44" height="44" rx="9" fill="url(#v)" stroke="#f1e4ff" stroke-width="3"/><text x="{x + 22}" y="{y + 32}" font-size="28" fill="#fff" {T}>{l}</text></g>'
    for x, y, l, r in [(24, 30, "R", -16), (110, 26, "F", 14), (68, 64, "H", 4), (28, 108, "A", 10), (112, 106, "R", -12)])
    + '<path d="M66 44q24-20 44-6M116 134q-24 18-44 4" fill="none" stroke="#ffd34d" stroke-width="5" stroke-linecap="round"/><path d="M104 30l8 9-11 3M78 142l-8-8 11-4" fill="none" stroke="#ffd34d" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>', G["violet"])
sd = ["5", "", "3", "", "7", "", "9", "", "1"]
ICONS["miniSudoku"] = svg("#4aa3ff", '<rect x="30" y="30" width="120" height="120" rx="8" fill="#f4f8ff" stroke="#2f8cff" stroke-width="5"/>'
    + "".join(f'<path d="M{30 + i * 40} 30v120M30 {30 + i * 40}h120" stroke="#2f8cff" stroke-width="3"/>' for i in (1, 2))
    + "".join(f'<text x="{50 + (i % 3) * 40}" y="{64 + (i // 3) * 40}" font-size="26" fill="{"#1a3f9e" if i != 4 else "#e8393a"}" {T}>{v}</text>' for i, v in enumerate(sd) if v))
nono = ["01110", "11011", "11111", "01010", "11011"]
ICONS["nonogram"] = svg("#2fbf5a", f'<g font-size="11" fill="#cfe8ff" {T}>' + "".join(f'<text x="{68 + c * 18}" y="44">{n}</text>' for c, n in enumerate(["2", "4", "3", "4", "2"])) +
    "".join(f'<text x="44" y="{66 + r * 18}">{n}</text>' for r, n in enumerate(["3", "2 2", "5", "1 1", "2 2"])) + '</g>'
    + '<rect x="58" y="52" width="92" height="92" fill="#f4f8ff" stroke="#9aa4c8" stroke-width="2"/>'
    + "".join(f'<rect x="{59 + c * 18}" y="{53 + r * 18}" width="17" height="17" fill="url(#e)"/>' for r, line in enumerate(nono) for c, v in enumerate(line) if v == "1"), G["green"])
ICONS["game2048"] = svg("#ffb642", '<rect x="26" y="26" width="128" height="128" rx="14" fill="#bba996" stroke="#f3e7d8" stroke-width="4"/>'
    + "".join(f'<rect x="{34 + c * 59}" y="{34 + r * 59}" width="53" height="53" rx="8" fill="{col}"/><text x="{60.5 + c * 59}" y="{70 + r * 59}" font-size="{fs}" fill="{tc}" {T}>{n}</text>'
              for r, c, n, col, fs, tc in [(0, 0, "2", "#eee4da", 28, "#776e65"), (0, 1, "4", "#ede0c8", 28, "#776e65"), (1, 0, "8", "#f2b179", 28, "#fff"), (1, 1, "2048", "#edc22e", 17, "#fff")]))
ICONS["minesweeper"] = svg("#ff5c5c", "".join(f'<rect x="{28 + c * 42}" y="{28 + r * 42}" width="40" height="40" rx="5" fill="{"#c5cde3" if (r, c) in [(0, 0), (0, 1), (1, 0)] else "#7d89ad"}" stroke="#e8edff" stroke-width="2"/>' for r in range(3) for c in range(3))
    + f'<text x="90" y="62" font-size="24" fill="#2f8cff" {T}>1</text><text x="48" y="104" font-size="24" fill="#2fbf5a" {T}>2</text>'
    '<circle cx="132" cy="132" r="12" fill="#151515"/><path d="M132 114v36M114 132h36M119 119l26 26M145 119l-26 26" stroke="#151515" stroke-width="4"/><circle cx="128" cy="128" r="3" fill="#fff"/>'
    '<path d="M96 74v34" stroke="#333" stroke-width="3"/><path d="M96 74l20 7-20 8z" fill="#e8393a"/>')
ICONS["memory"] = svg("#a06bff", '<rect x="22" y="40" width="62" height="88" rx="10" fill="url(#v)" stroke="#f1e4ff" stroke-width="3" transform="rotate(-8 53 84)"/>'
    f'<text x="53" y="100" font-size="44" fill="#fff" {T} transform="rotate(-8 53 84)">?</text>'
    '<rect x="96" y="40" width="62" height="88" rx="10" fill="#fff" stroke="#d8c8ff" stroke-width="3" transform="rotate(8 127 84)"/>'
    '<path d="M127 70l9 18h20l-16 12 6 19-19-12-19 12 6-19-16-12h20z" fill="#ffc531" transform="rotate(8 127 84) translate(0 -6) scale(1) " />'
    '<path d="M60 150q30 14 60 0" fill="none" stroke="#ffd34d" stroke-width="5" stroke-linecap="round"/>', G["violet"])
ICONS["islem"] = svg("#4aa3ff", "".join(f'<rect x="{x}" y="{y}" width="56" height="56" rx="14" fill="url(#{g})" stroke="#fff" stroke-width="3"/><text x="{x + 28}" y="{y + 41}" font-size="38" fill="#fff" {T}>{s}</text>'
    for x, y, s, g in [(28, 28, "+", "b"), (96, 28, "−", "r"), (28, 96, "×", "e"), (96, 96, "÷", "g")]), G["blue"] + G["red"] + G["green"] + G["gold"])
ICONS["mathSprint"] = svg("#ffd34d", '<circle cx="90" cy="98" r="56" fill="url(#d)" stroke="#ffe08a" stroke-width="6"/><rect x="80" y="26" width="20" height="14" rx="3" fill="#ffe08a"/>'
    '<path d="M90 98V58" stroke="#ff5c5c" stroke-width="5" stroke-linecap="round"/>'
    f'<text x="90" y="134" font-size="22" fill="#ffd34d" {T}>2+3</text><path d="M24 70h22M18 88h22M24 106h18" stroke="#ffe08a" stroke-width="5" stroke-linecap="round"/>', G["dark"])

# ── Taktik ──
ICONS["snake"] = svg("#2fe0a0", '<path d="M36 136c0-24 30-24 30-48s-30-24-30-48M66 88c20 0 24 40 54 40s30-40 30-56" fill="none" stroke="url(#e)" stroke-width="22" stroke-linecap="round"/>'
    '<circle cx="150" cy="66" r="15" fill="#2fbf5a"/><circle cx="146" cy="61" r="3.4" fill="#000"/><circle cx="155" cy="61" r="3.4" fill="#000"/><path d="M150 50v-10l-5-5M150 40l5-5" stroke="#ff5c8a" stroke-width="3" fill="none"/>'
    '<circle cx="104" cy="40" r="10" fill="#ff4a4a"/><path d="M104 30q4-8 10-6" stroke="#2fbf5a" stroke-width="3" fill="none"/>', G["green"])
ICONS["reflexTap"] = svg("#ffd34d", '<circle cx="90" cy="90" r="58" fill="none" stroke="#2fbf5a" stroke-width="10"/><circle cx="90" cy="90" r="36" fill="none" stroke="#ff4a4a" stroke-width="10"/><circle cx="90" cy="90" r="14" fill="#2fbf5a"/>'
    '<path d="M102 20L74 86h22l-12 74 44-86h-24z" fill="url(#g)" stroke="#fff3cc" stroke-width="3" stroke-linejoin="round"/>', G["gold"])
ICONS["carJam"] = svg("#ff9b54", '<rect x="24" y="46" width="132" height="60" rx="12" fill="url(#g)" stroke="#fff0bf" stroke-width="3"/>'
    + "".join(f'<rect x="{34 + i * 30}" y="56" width="22" height="20" rx="3" fill="#bfe6ff"/>' for i in range(4))
    + '<circle cx="54" cy="108" r="13" fill="#222" stroke="#bbb" stroke-width="4"/><circle cx="126" cy="108" r="13" fill="#222" stroke="#bbb" stroke-width="4"/>'
    '<rect x="30" y="128" width="40" height="24" rx="6" fill="#e8393a"/><rect x="110" y="128" width="40" height="24" rx="6" fill="#2f8cff"/><path d="M84 140h14l-5-6M98 140l-5 6" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>', G["gold"])
def tube(x, cols, ball=False):
    s = f'<rect x="{x}" y="34" width="34" height="116" rx="17" fill="#ffffff1f" stroke="#e8f4ff" stroke-width="3"/>'
    for i, c in enumerate(cols):
        y = 120 - i * 28
        s += (f'<circle cx="{x + 17}" cy="{y + 14}" r="13" fill="{c}"/>' if ball else f'<rect x="{x + 4}" y="{y}" width="26" height="28" rx="{12 if i == 0 else 2}" fill="{c}"/>')
    return s
ICONS["colorSort"] = svg("#ff6fa8", "".join(f'<rect x="{30 + i * 32}" y="{150 - h}" width="26" height="{h}" rx="5" fill="{c}" stroke="#fff" stroke-width="2"/>' for i, (h, c) in enumerate([(40, "#ff4a4a"), (64, "#ffb53d"), (88, "#2fbf5a"), (112, "#2f8cff")]))
    + '<path d="M28 34h124" stroke="#fff" stroke-width="4" stroke-dasharray="6 6"/>')
ICONS["liquidSort"] = svg("#4aa3ff", tube(30, ["#ff4a4a", "#ff4a4a", "#2f8cff"]) + tube(73, ["#2fbf5a", "#ffb53d", "#ffb53d"]) + tube(116, ["#2f8cff", "#2fbf5a"]))
ICONS["ballSort"] = svg("#ff9b54", tube(30, ["#ffb53d", "#ff4a4a", "#ff4a4a"], True) + tube(73, ["#2f8cff", "#2f8cff", "#2f8cff"], True) + tube(116, ["#2fbf5a", "#ffb53d"], True))
ICONS["matchTriple"] = svg("#ffb642", '<rect x="20" y="112" width="140" height="12" rx="4" fill="url(#w)"/>'
    + "".join(f'<rect x="{26 + i * 46}" y="62" width="40" height="48" rx="8" fill="#ff8fb1" stroke="#fff" stroke-width="3"/><path d="M{34 + i * 46} 74h24l-3 28h-18z" fill="#fff6" /><path d="M{38 + i * 46} 74q8-12 16 0" stroke="#fff" stroke-width="3" fill="none"/>' for i in range(3))
    + '<path d="M40 44l8 8 18-18" fill="none" stroke="#2fbf5a" stroke-width="7" stroke-linecap="round"/><text x="128" y="52" font-size="26" fill="#ffd34d" ' + T + '>×3</text>', G["wood"])
ICONS["colorHunt"] = svg("#ff6fa8", "".join(f'<rect x="{26 + (i % 3) * 36}" y="{30 + (i // 3) * 36}" width="32" height="32" rx="6" fill="{c}"/>' for i, c in enumerate(["#ff4a4a", "#ffb53d", "#2fbf5a", "#2f8cff", "#a06bff", "#ff4a4a", "#2fbf5a", "#ff6fa8", "#ffb53d"]))
    + '<circle cx="114" cy="110" r="28" fill="#ffffff30" stroke="#fff" stroke-width="7"/><path d="M134 130l20 20" stroke="#fff" stroke-width="11" stroke-linecap="round"/><rect x="102" y="98" width="24" height="24" rx="5" fill="#a06bff"/>')
ICONS["colorMemory"] = svg("#a06bff", "".join(f'<rect x="{30 + (i % 2) * 62}" y="{30 + (i // 2) * 62}" width="56" height="56" rx="12" fill="{c}" stroke="#fff" stroke-width="3" opacity="{o}"/>' for i, (c, o) in enumerate([("#ff4a4a", 1), ("#2fbf5a", .45), ("#2f8cff", .45), ("#ffb53d", 1)]))
    + f'<circle cx="90" cy="90" r="22" fill="#151a33" stroke="#fff" stroke-width="3"/><text x="90" y="99" font-size="24" fill="#ffd34d" {T}>1·2</text>')

# ── 2026-11-28 yeni oyunlar
ICONS["satranc"] = svg("#ffd34d", board + '<rect x="30" y="30" width="120" height="120" fill="none" stroke="#f7d9a8" stroke-width="4"/>'
    f'<text x="74" y="118" font-size="76" fill="#fff" stroke="#000" stroke-width="2" {T}>♞</text><text x="118" y="126" font-size="58" fill="#1a1a1a" stroke="#fff" stroke-width="1.5" {T}>♛</text>')
ICONS["checkers"] = svg("#ff9b54", board + '<rect x="30" y="30" width="120" height="120" fill="none" stroke="#f7d9a8" stroke-width="4"/>'
    + "".join(f'<circle cx="{45 + c * 30}" cy="45" r="12" fill="#5a2a10" stroke="#ffd0a0" stroke-width="2"/><circle cx="{45 + c * 30}" cy="135" r="12" fill="#f4e0b4" stroke="#7a4a22" stroke-width="2"/>' for c in range(4))
    + '<path d="M105 105v-26M95 88l10-10 10 10" stroke="#2fbf5a" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')
ICONS["xox"] = svg("#4fd1ff", '<rect x="24" y="24" width="132" height="132" rx="18" fill="#0a1238" stroke="#6aa7ff" stroke-width="4"/><path d="M68 32v116M112 32v116M32 68h116M32 112h116" stroke="#3a5bb8" stroke-width="5"/>'
    '<path d="M38 38l22 22M60 38L38 60M120 120l22 22M142 120l-22 22" stroke="#ff4fd8" stroke-width="7" stroke-linecap="round"/><circle cx="90" cy="90" r="12" fill="none" stroke="#4fd1ff" stroke-width="7"/><circle cx="131" cy="49" r="12" fill="none" stroke="#4fd1ff" stroke-width="7"/>')
ICONS["blokbulmaca"] = svg("#f0a85a", '<rect x="24" y="24" width="132" height="132" rx="14" fill="#4a2a12" stroke="#7a4a22" stroke-width="4"/>'
    + "".join(f'<rect x="{32 + c * 30}" y="{32 + r * 30}" width="26" height="26" rx="5" fill="{"url(#w)" if (r, c) in [(0,1),(1,1),(2,1),(2,2),(3,0),(3,1),(3,2),(3,3),(2,3),(1,3)] else "#2f1a0b"}"/>' for r in range(4) for c in range(4)), G["wood"])
ICONS["okbulmaca"] = svg("#2f8cff", '<rect x="24" y="24" width="132" height="132" rx="16" fill="#f7f8ff"/>'
    '<g fill="none" stroke="#12163a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M44 140V60h40"/><path d="M84 46h46v40"/><path d="M60 110h70"/></g>'
    '<path d="M84 60l-12-10v20zM130 86l-10 12h20zM140 110l-12-10v20z" fill="#12163a"/><path d="M44 140V60h40" fill="none" stroke="#2f8cff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>')
ICONS["solitaire"] = svg("#2fbf5a", '<rect x="26" y="40" width="62" height="88" rx="9" fill="#fff" stroke="#ccc" stroke-width="2" transform="rotate(-12 57 84)"/><text x="57" y="98" font-size="44" fill="#1a1a1a" transform="rotate(-12 57 84)" ' + T + '>♠</text>'
    '<rect x="62" y="36" width="62" height="88" rx="9" fill="#fff" stroke="#ccc" stroke-width="2"/><text x="93" y="94" font-size="44" fill="#d42a2a" ' + T + '>♥</text>'
    '<rect x="96" y="40" width="62" height="88" rx="9" fill="#2a56b8" stroke="#fff" stroke-width="3" transform="rotate(12 127 84)"/><text x="62" y="152" font-size="22" fill="#fff" ' + T + '>A</text>')

ICONS["halkalar"] = svg("#ffb642", '<rect x="22" y="22" width="136" height="136" rx="18" fill="#fff8e6"/>'
    + "".join(f'<circle cx="{x}" cy="{y}" r="22" fill="none" stroke="#e5d8bd" stroke-width="8"/>' for x, y in [(62, 62), (118, 62), (62, 118), (118, 118)])
    + '<g fill="none" stroke-width="9" stroke-linecap="round"><path d="M84 62h12" stroke="#e84b45"/><path d="M62 84v12" stroke="#2698e8"/><path d="M118 84v12" stroke="#35bb82"/><path d="M84 118h12" stroke="#a66be0"/>'
    '<path d="M77 47a22 22 0 0 1 7 15" stroke="#e84b45"/><path d="M103 47a22 22 0 0 0-7 15" stroke="#e84b45"/><path d="M47 77a22 22 0 0 0 15 7" stroke="#2698e8"/></g>')
ICONS["kumblok"] = svg("#f2b83f", '<rect x="26" y="20" width="128" height="140" rx="14" fill="#2a1606" stroke="#7a4a22" stroke-width="4"/>'
    '<path d="M32 154V118q30-14 60 2t56-4v38z" fill="#e84b45"/><path d="M32 118V96q34 10 62-4t54 6v18q-26 8-56-4t-60 6z" fill="#2698e8"/><path d="M32 96V84q40-6 66 2t50-2v12q-26-8-54 6t-62-2z" fill="#f2b83f"/>'
    '<rect x="70" y="32" width="18" height="18" fill="#35bb82"/><rect x="88" y="32" width="18" height="18" fill="#35bb82"/><rect x="88" y="50" width="18" height="18" fill="#35bb82"/>')

# ── 2026-12-11 Tank Savaşı ve Süper Pati logoları
ICONS["tankBattleCity"] = svg("#ff7a2a", '<rect x="22" y="22" width="136" height="136" rx="18" fill="#141414" stroke="#5a5a5a" stroke-width="4"/>'
    + "".join(f'<rect x="{30 + i * 32}" y="122" width="28" height="12" fill="#b4561c"/><rect x="{30 + i * 32}" y="136" width="28" height="12" fill="#8a3a12"/>' for i in range(4))
    + '<rect x="52" y="52" width="18" height="62" rx="4" fill="#1d4a1f"/><rect x="110" y="52" width="18" height="62" rx="4" fill="#1d4a1f"/>'
    + "".join(f'<rect x="54" y="{56 + i * 10}" width="14" height="4" fill="#3c8a3e"/><rect x="112" y="{56 + i * 10}" width="14" height="4" fill="#3c8a3e"/>' for i in range(6))
    + '<rect x="68" y="60" width="44" height="48" rx="7" fill="url(#e)" stroke="#0e3a12" stroke-width="3"/><circle cx="90" cy="84" r="14" fill="#2fbf5a" stroke="#0e3a12" stroke-width="3"/>'
    + '<rect x="85" y="26" width="10" height="46" rx="3" fill="#2fbf5a" stroke="#0e3a12" stroke-width="3"/><circle cx="90" cy="24" r="9" fill="#ffd23c"/><circle cx="90" cy="24" r="5" fill="#fff"/>', G["green"])
ICONS["superPati"] = svg("#ffb642", '<rect x="22" y="22" width="136" height="136" rx="18" fill="#62bdf5"/><rect x="22" y="128" width="136" height="30" fill="#b8692c"/><rect x="22" y="124" width="136" height="10" fill="#46b83a"/>'
    + '<circle cx="132" cy="48" r="8" fill="#ffd23c" stroke="#b87a00" stroke-width="3"/><rect x="34" y="40" width="22" height="22" rx="3" fill="#f0b030" stroke="#7a3c08" stroke-width="3"/>'
    + '<path d="M66 70l-4-24 20 14zM114 70l4-24-20 14z" fill="#e2701a" stroke="#5a2408" stroke-width="3" stroke-linejoin="round"/>'
    + '<ellipse cx="90" cy="86" rx="32" ry="28" fill="url(#g)" stroke="#5a2408" stroke-width="3"/><ellipse cx="78" cy="83" rx="5" ry="7" fill="#1a1a1a"/><ellipse cx="102" cy="83" rx="5" ry="7" fill="#1a1a1a"/>'
    + '<circle cx="79" cy="81" r="2" fill="#fff"/><circle cx="103" cy="81" r="2" fill="#fff"/><path d="M86 94h8l-4 5z" fill="#ff6f8a"/>'
    + '<path d="M62 110q28 10 56 0v7q-28 10-56 0z" fill="#e23a3a"/>', G["gold"])

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for k, v in ICONS.items():
        with open(os.path.join(OUT, f"oyun-{k}.svg"), "w", encoding="utf-8") as f:
            f.write(v)
    print(len(ICONS), "simge yazıldı")
