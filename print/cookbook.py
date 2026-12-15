#!/usr/bin/env python3
"""Card renderer, direction A ("illustrated cookbook") with the changes from docs/design/UNSLOP_REVIEW.md.
Reads CSVs from data/, art from art/<deck>/<file>, fonts from fonts/. Writes 9-up US Letter PDFs to out/.
Usage:  python3 cookbook.py [recipes|guests|chefs|themes|samples|all]
Needs Google Chrome or Chromium on PATH.

The rules of the look:
- One accent colour per card, and it belongs to the number that matters. Everything else is ink on paper.
- Two typefaces: Newsreader for names and rules, a handwriting face for the host's notes and nothing else.
- Sentence case. No filled banners, no boxes round text, no shadows, single ink lines.
- An empty art window is plain paper, never a placeholder icon."""
import base64, csv, html, os, shutil, subprocess, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "reference"))
from icons import icon  # noqa: E402

ROOT = os.path.dirname(os.path.abspath(__file__))
W, H = 63.0, 88.0  # poker card, millimetres
PAPER, WELL = "#FFFBF1", "#F6EEDC"       # card paper; the slightly deeper paper of an empty art window
INK, SOFT, HAIR = "#3B2A1A", "#7A654E", "#CDB992"  # text; meta text; hairlines
ACCENT = "#A63A2B"                        # the one accent: the number that matters
SERIF, HAND = "Newsreader", "Nothing You Could Do"
# A pale wash behind each ink mark, close to the colour of the physical token.
WASH = {"staple": "#F2DC8C", "dairy": "#FFFFFF", "meat": "#EDB0A6", "veg": "#BFD9A8", "fruit": "#F0B9CF",
        "spice": "#F3C491", "alcohol": "#C9C2BA", "wild": "#D2BFE6"}
ING = ["staple", "dairy", "meat", "veg", "fruit", "spice", "alcohol"]
COURSE = {"appetizer": "appetizer", "main": "main course", "side": "side dish", "dessert": "dessert", "drink": "drink"}
STATION = {"stove": "on the stove", "oven": "in the oven", "fryer": "in the fryer", "icecream": "in the ice cream maker",
           "prep": "at the prep station", "bar": "at the bar"}
TIMING = {"prepared": "when prepared", "served": "when served", "endnight": "at the end of the night"}
# Muted food colours for the panel behind each guest and chef. Lavender is retired.
TINTS = ["#E7B9A6", "#C8D4AE", "#E9D08F", "#D7B7C2", "#B7CDD6", "#E3C3A0"]


def esc(s): return html.escape(str(s), quote=False)


def read(name):
    with open(os.path.join(ROOT, "data", name), newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def wrap(text, n):
    out, cur = [], ""
    for w in str(text).split():
        if cur and len(cur) + len(w) + 1 > n: out.append(cur); cur = w
        else: cur = (cur + " " + w).strip()
    if cur: out.append(cur)
    return out


def text(x, y, s, size, fam=SERIF, weight=400, fill=INK, anchor="start", style="normal"):
    return (f'<text x="{x:.2f}" y="{y:.2f}" font-family="{fam}" font-size="{size:.2f}" font-weight="{weight}" '
            f'fill="{fill}" text-anchor="{anchor}" font-style="{style}">{esc(s)}</text>')


def hand(x, y, s, size=3.3, fill=INK, anchor="start"):
    return text(x, y, s, size, fam=HAND, fill=fill, anchor=anchor)


def para(x, y, s, width, size, max_lines=3, lh=1.24, **kw):
    """Wrapped serif text. Shrinks a little before it gives up a line."""
    for sz in (size, size * 0.93, size * 0.86):
        ls = wrap(s, int(width / (sz * 0.455)))
        if len(ls) <= max_lines: break
    return "".join(text(x, y + i * sz * lh, l, sz, **kw) for i, l in enumerate(ls[:max_lines])), len(ls[:max_lines]) * sz * lh


def fit(s, width, base, floor, factor):
    """Font size at which s fits the width, between floor and base."""
    return max(floor, min(base, width / (max(len(str(s)), 1) * factor)))


def mark(cx, cy, kind, r=2.9):
    """An ingredient: an ink drawing on a pale wash, one ink line round it."""
    s = r * 1.3
    return (f'<circle cx="{cx:.2f}" cy="{cy:.2f}" r="{r}" fill="{WASH[kind]}" stroke="{INK}" stroke-width="0.2"/>'
            + icon(kind, cx - s / 2, cy - s / 2, s, INK))


def image(deck, fn):
    p = os.path.join(ROOT, "art", deck, fn or "")
    if not (fn and os.path.isfile(p)): return None
    mime = "image/jpeg" if p.lower().endswith(("jpg", "jpeg")) else "image/png"
    return f"data:{mime};base64," + base64.b64encode(open(p, "rb").read()).decode()


def arch(deck, fn, x, y, w, h, cid):
    """The arched art window. Art fills it; with no art it is a plain deeper paper."""
    rise = min(h * 0.45, w / 2)
    d = f"M{x} {y + h} V{y + rise} A{w / 2} {rise} 0 0 1 {x + w} {y + rise} V{y + h} Z"
    src = image(deck, fn)
    o = f'<clipPath id="{cid}"><path d="{d}"/></clipPath><path d="{d}" fill="{WELL}"/>'
    if src:
        o += f'<image href="{src}" x="{x}" y="{y}" width="{w}" height="{h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#{cid})"/>'
    return o + f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="0.22"/>'


def card(body, framed=True):
    edge = f'<rect x="2" y="2" width="{W - 4}" height="{H - 4}" rx="1.6" fill="none" stroke="{INK}" stroke-width="0.22"/>' if framed else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}mm" height="{H}mm">'
            f'<rect width="{W}" height="{H}" fill="{PAPER}"/>{edge}{body}</svg>')


def rule(y, x1=5.0, x2=58.0): return f'<line x1="{x1}" y1="{y}" x2="{x2}" y2="{y}" stroke="{HAIR}" stroke-width="0.2"/>'


def number(s, x=58.0, y=13.2, size=10.5):
    """The number that matters, set like a page number in the one accent colour."""
    return text(x, y, s, size, weight=600, fill=ACCENT, anchor="end")


def recipe(d, powers):
    L, R = 5.0, 58.0
    b = icon(d["course"], L, 5.4, 3.0, SOFT) + text(L + 4.0, 7.9, COURSE[d["course"]], 2.6, fill=SOFT, style="italic")
    b += number(d["points"])
    b += text(L, 14.6, d["name"], fit(d["name"], 43, 5.2, 3.2, 0.5), weight=600)
    if d["subtitle"]: b += hand(L, 19.2, d["subtitle"], fit(d["subtitle"], 52, 3.6, 2.6, 0.56))
    power = powers.get(d["power"])
    tall = 27.5 if power else 33.5  # with no power to print, the picture gets the room
    b += arch("recipes", d["art"], L, 21.5, R - L, tall, "a" + d["id"])
    y = 21.5 + tall + 4.6
    if d["quote"]:
        q, used = para(L, y, d["quote"], R - L, 2.75 if not power else 2.5, max_lines=3 if not power else 2, fill=SOFT, style="italic")
        b += q
    if power:
        b += rule(59.6)
        b += text(L, 63.6, power["name"], 3.0, weight=600) + hand(R, 63.6, TIMING[power["timing"]], 3.0, anchor="end")
        body = power["text"].replace("{twin}", d["twin"] or "its twin")
        b += para(L, 67.3, body, R - L, 2.6, max_lines=2)[0]
    b += rule(72.4)
    x = L + 2.9
    for k in ING:
        for _ in range(int(d[k] or 0)):
            b += mark(x, 76.4, k); x += 6.5
    b += icon(d["station"], R - 3.6, 74.4, 3.6, INK) + hand(R - 4.6, 77.5, STATION[d["station"]], fit(STATION[d["station"]], 58 - x - 6, 3.0, 2.1, 0.62), fill=INK, anchor="end")
    meta = " · ".join(p for p in [d["diet"], d["cuisine"], "fusion" if d["fusion"] == "yes" else ""] if p)
    b += text(L, 81.6, meta, fit(meta, R - L, 2.25, 1.9, 0.46), fill=SOFT)
    if d["allergens"]:
        b += text(L, 84.5, "contains " + ", ".join(a.replace("treenut", "tree nuts") for a in d["allergens"].split(";")), 2.25, fill=SOFT)
    return card(b)


def figure(deck, fn, tint, cid, h=40.0):
    """A tinted panel to the card's top edge with a cut-out painted figure standing in it, cropped by the edge."""
    o = f'<rect width="{W}" height="{h}" fill="{tint}"/>'
    src = image(deck, fn)
    if src:
        o += (f'<clipPath id="{cid}"><rect width="{W}" height="{h}"/></clipPath>'
              f'<image href="{src}" x="4" y="3" width="{W - 8}" height="{h - 3}" preserveAspectRatio="xMidYMax slice" clip-path="url(#{cid})"/>')
    return o + f'<line x1="0" y1="{h}" x2="{W}" y2="{h}" stroke="{INK}" stroke-width="0.22"/>'


def guest(d, i=0):
    L, R = 5.0, 58.0
    b = figure("guests", d["art"], TINTS[i % len(TINTS)], "g" + d["id"])
    b += hand(L, 45.6, "your guest", 3.2) + text(L, 51.8, d["name"], fit(d["name"], R - L, 5.6, 3.6, 0.5), weight=600)
    y = 57.6
    b += hand(L, y, "adores", 3.2)
    t, used = para(L, y + 3.9, d["loves"], R - L, 2.95, max_lines=2); b += t
    if d["wont"]:
        y2 = y + 3.9 + used + 2.6
        b += hand(L, y2, "please, no", 3.2) + para(L, y2 + 3.9, d["wont"], R - L, 2.95, max_lines=1)[0]
    # Six place settings for favour markers (8 mm cubes).
    for k in range(6):
        b += f'<circle cx="{L + 4.3 + k * 8.88:.2f}" cy="81.2" r="4.15" fill="none" stroke="{HAIR}" stroke-width="0.25"/>'
    return card(b, framed=False)


def chef(d, i=0):
    L, R = 5.0, 58.0
    b = figure("chefs", d["art"], TINTS[(i + 2) % len(TINTS)], "c" + d["id"])
    b += hand(L, 45.6, "in the kitchen", 3.2) + text(L, 51.8, d["name"], fit(d["name"], R - L, 5.6, 3.6, 0.5), weight=600)
    b += para(L, 57.8, d["ability"], R - L, 2.95, max_lines=4)[0]
    b += rule(72.4) + hand(L, 76.2, "starts with", 3.0)
    x = L + 2.9
    for k in [s for s in d["start"].split(";") if s]:
        b += mark(x, 81.3, k); x += 6.5
    return card(b, framed=False)


def theme(d):
    L, R = 5.0, 58.0
    b = hand(L, 8.6, "tonight's menu theme", 3.0)
    b += text(L, 15.4, d["name"], fit(d["name"], R - L, 5.4, 3.4, 0.5), weight=600)
    b += arch("themes", d["art"], L, 19.5, R - L, 33, "t" + d["id"])
    b += hand(L, 59.6, "serve", 3.2)
    cond = d["condition"][0].lower() + d["condition"][1:]
    b += para(L, 65.0, cond, 34, 4.0, max_lines=3)[0]
    pts = d["points"]
    b += number(pts, y=82.5, size=17 if len(pts) < 3 else 13)
    b += hand(R, 68.5, "each" if pts.startswith("+") else "points", 3.0, anchor="end")
    return card(b)


def chrome():
    for c in ("google-chrome", "chromium", "chromium-browser", "chrome"):
        if shutil.which(c): return c
    raise SystemExit("Google Chrome or Chromium is needed to make the PDFs.")


def font_css():
    faces = [(SERIF, "newsreader-latin-400-normal", 400, "normal"), (SERIF, "newsreader-latin-600-normal", 600, "normal"),
             (SERIF, "newsreader-latin-400-italic", 400, "italic"), (HAND, "nothing-you-could-do-latin-400-normal", 400, "normal")]
    out = ""
    for fam, fn, w, st in faces:
        b = base64.b64encode(open(os.path.join(ROOT, "fonts", fn + ".woff2"), "rb").read()).decode()
        out += f"@font-face{{font-family:'{fam}';src:url(data:font/woff2;base64,{b}) format('woff2');font-weight:{w};font-style:{st}}}"
    return out


def sheets(cards, name, cols=3, rows=3, page=(215.9, 279.4)):
    """Cards butted edge to edge with shared hairline cut lines that run to the page edge."""
    ox, oy = (page[0] - cols * W) / 2, (page[1] - rows * H) / 2
    pages = []
    for i in range(0, len(cards), cols * rows):
        b = ""
        for j, c in enumerate(cards[i:i + cols * rows]):
            b += f'<div style="position:absolute;left:{ox + (j % cols) * W}mm;top:{oy + (j // cols) * H}mm;width:{W}mm;height:{H}mm">{c}</div>'
        m = "".join(f'<line x1="{ox + k * W}" y1="0" x2="{ox + k * W}" y2="{page[1]}"/>' for k in range(cols + 1))
        m += "".join(f'<line x1="0" y1="{oy + k * H}" x2="{page[0]}" y2="{oy + k * H}"/>' for k in range(rows + 1))
        b += f'<svg style="position:absolute;left:0;top:0" width="{page[0]}mm" height="{page[1]}mm" viewBox="0 0 {page[0]} {page[1]}"><g stroke="#9a9a9a" stroke-width="0.12">{m}</g></svg>'
        pages.append(f'<section style="position:relative;width:{page[0]}mm;height:{page[1]}mm;page-break-after:always;overflow:hidden">{b}</section>')
    doc = (f'<!doctype html><meta charset="utf-8"><style>{font_css()}@page{{size:{page[0]}mm {page[1]}mm;margin:0}}html,body{{margin:0}}'
           'svg{display:block}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}</style>' + "".join(pages))
    out = os.path.join(ROOT, "out"); os.makedirs(out, exist_ok=True)
    hp = os.path.join(out, name + ".html"); open(hp, "w", encoding="utf-8").write(doc)
    subprocess.run([chrome(), "--headless=new", "--no-sandbox", "--disable-gpu", "--no-pdf-header-footer",
                    f"--print-to-pdf={os.path.join(out, name + '.pdf')}", hp], check=True, capture_output=True)
    os.remove(hp); print("wrote", name + ".pdf", len(cards), "cards")


def build(which):
    powers = {p["key"]: p for p in read("powers.csv")}
    rd = read("recipes.csv")
    R = [recipe(d, powers) for d in rd]
    G = [guest(d, i) for i, d in enumerate(read("guests.csv"))]
    C = [chef(d, i) for i, d in enumerate(read("chefs.csv"))]
    T = [theme(d) for d in read("themes.csv")]
    if which in ("recipes", "all"): sheets(R, "cookbook_recipes")
    if which in ("guests", "all"): sheets(G, "cookbook_guests")
    if which in ("chefs", "themes", "all"): sheets(C + T, "cookbook_chefs_and_themes")
    if which in ("samples", "all"):
        pick = lambda n: next(recipe(d, powers) for d in rd if d["name"] == n)  # noqa: E731
        sheets([pick("Chicken Mole"), pick("Japanese Lager"), pick("Chicken Satay"), G[9], G[1], pick("Queen Cake"), C[2], T[1], T[4]], "cookbook_samples")


if __name__ == "__main__":
    build(sys.argv[1] if len(sys.argv) > 1 else "all")
