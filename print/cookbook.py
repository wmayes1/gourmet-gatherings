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


def cutout(path):
    """Art painted on plain white is lifted off its background, so the dish or person sits straight on the card's colours.
    Returns PNG bytes, or None when the picture has its own background (or Pillow is not installed)."""
    try:
        from PIL import Image, ImageDraw
    except ImportError:
        return None
    import io
    im = Image.open(path).convert("RGBA")
    w, h = im.size
    corners = [im.getpixel(p) for p in ((2, 2), (w - 3, 2), (2, h - 3), (w - 3, h - 3))]
    if any(c[3] < 250 for c in corners): return None          # already transparent: use as it is
    if not all(min(c[:3]) >= 238 for c in corners): return None  # not on white
    key = (255, 0, 255, 0)
    for p in ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)):
        ImageDraw.floodfill(im, p, key, thresh=38)
    out = io.BytesIO(); im.save(out, "PNG")
    return out.getvalue()


def image(deck, fn):
    p = os.path.join(ROOT, "art", deck, fn or "")
    if not (fn and os.path.isfile(p)): return None
    cut = cutout(p)
    if cut: return "data:image/png;base64," + base64.b64encode(cut).decode() + "#cut"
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


# ---- Colour-block style (Wade's reference, 2026-12-15: docs/design/reference_style_colour_block.png) ----
# Two tones per card type, edge to edge: a solid top block with the name in white, a diagonal sweep into a pale tint
# behind the picture, facts in white pills and boxes. Display serif for names, geometric sans for the rules.
SANS = "Outfit"
DUO = {"appetizer": ("#D98B2B", "#FBE6BD", "#8A520C"), "main": ("#D8674A", "#FAD3C2", "#8E3018"), "side": ("#6E9F78", "#D9EAD2", "#2F5E3A"),
       "dessert": ("#9A5D93", "#EED3E6", "#5E2C59"), "drink": ("#5D7FC4", "#D3DEF5", "#28457F"),
       "guest": ("#4B4A8C", "#F3C7D3", "#2B2A5E"), "chef": ("#DDA237", "#F8D5CB", "#7F5608"), "theme": ("#2F8F8C", "#F6C4B4", "#145654")}
TOKEN = {"staple": "#D29A12", "dairy": "#4F86CF", "meat": "#C9453D", "veg": "#4C9A4A", "fruit": "#D9569A", "spice": "#E07A1A", "alcohol": "#6B4A8C", "wild": "#7E4FB8"}
STATION_WORD = {"stove": "Stove", "oven": "Oven", "fryer": "Fryer", "icecream": "Ice cream", "prep": "Prep", "bar": "Bar"}
DARK = "#2A2320"


def sans(x, y, s, size, weight=400, fill=DARK, anchor="start"):
    return text(x, y, s, size, fam=SANS, weight=weight, fill=fill, anchor=anchor)


def mark(cx, cy, kind, r=3.1):
    """An ingredient token: a white disc with the glyph in the ingredient's own colour."""
    s = r * 1.34
    return (f'<circle cx="{cx:.2f}" cy="{cy:.2f}" r="{r}" fill="#FFFFFF" stroke="{TOKEN[kind]}" stroke-width="0.45"/>'
            + icon(kind, cx - s / 2, cy - s / 2, s, TOKEN[kind]))


def block(kind, sweep=(27.0, 41.0)):
    """The two-tone ground: pale tint everywhere, the strong colour on top with a diagonal lower edge."""
    a, tint, _ = DUO[kind]
    return f'<rect width="{W}" height="{H}" fill="{tint}"/><path d="M0 0H{W}V{sweep[0]}L0 {sweep[1]}Z" fill="{a}"/>'


def title(label, name, glyph, room=54.0):
    """Small label and the name in white on the top block. Long names take two lines."""
    b = icon(glyph, 4.6, 4.3, 3.6, "#FFFFFF") + sans(9.3, 7.2, label.upper(), 2.5, weight=600, fill="#FFFFFF")
    lines = wrap(name, 17) if len(name) > 17 else [name]
    size = fit(max(lines, key=len), room, 5.6, 3.6, 0.52)
    for i, l in enumerate(lines[:2]):
        b += text(4.6, 13.4 + i * size * 1.08, l, size, weight=600, fill="#FFFFFF")
    return b, 13.4 + (len(lines[:2]) - 1) * size * 1.08


def disc(s, kind, x=58.4, y=15.2):
    """The points: a large white numeral set straight on the top block, with a small label. No circle."""
    return text(x, y, s, 13.0, weight=600, fill="#FFFFFF", anchor="end") + sans(x - 0.3, y + 3.4, "points" if s != "1" else "point", 2.3, weight=600, fill="#FFFFFF", anchor="end")


def pill(x, y, w, h=5.6, fill="#FFFFFF"):
    return f'<rect x="{x:.2f}" y="{y:.2f}" width="{w:.2f}" height="{h}" rx="{h / 2}" fill="{fill}"/>'


def panel(x, y, w, h): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="2.2" fill="#FFFFFF"/>'


def picture(deck, fn, x, y, w, h, cid, fitmode="xMidYMid slice"):
    src = image(deck, fn)
    if not src: return ""
    if src.endswith("#cut") or deck in ("guests", "chefs"):  # a cut-out floats on the colours, no frame
        return f'<image href="{src.replace("#cut", "")}" x="{x}" y="{y}" width="{w}" height="{h}" preserveAspectRatio="{fitmode.replace("slice", "meet")}"/>'
    return (f'<clipPath id="{cid}"><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="3"/></clipPath>'
            f'<image href="{src}" x="{x}" y="{y}" width="{w}" height="{h}" preserveAspectRatio="{fitmode}" clip-path="url(#{cid})"/>')


def recipe(d, powers):
    kind = d["course"]
    a, tint, deep = DUO[kind]
    power = powers.get(d["power"])
    b = block(kind)
    t, y = title(COURSE[kind], d["name"], kind, room=42.0)
    b += t + disc(d["points"], kind)
    if d["subtitle"]: b += sans(4.6, y + 4.0, d["subtitle"], fit(d["subtitle"], 42 if y < 15 else 54, 2.9, 2.0, 0.5), fill="#FFFFFF")
    top = y + 6.6
    bottom = 59.0 if power else 63.0
    b += picture("recipes", d["art"], 4.0, top, 55.0, bottom - top, "a" + d["id"])
    # what it costs, and where it is cooked
    yy = bottom + 5.2
    x = 4.0 + 3.1
    for k in ING:
        for _ in range(int(d[k] or 0)):
            b += mark(x, yy, k); x += 6.7
    word = STATION_WORD[d["station"]]
    pw = len(word) * 2.15 + 10.5
    b += pill(59.0 - pw, yy - 3.5, pw, 7.0, fill=deep) + icon(d["station"], 59.0 - pw + 2.2, yy - 2.3, 4.6, "#FFFFFF")
    b += sans(59.0 - 2.6, yy + 1.35, word, 3.7, weight=700, fill="#FFFFFF", anchor="end")
    if power:
        b += panel(4.0, 68.0, 55.0, 14.0)
        b += sans(6.4, 72.6, power["name"], 3.2, weight=700, fill=deep) + sans(56.6, 72.6, TIMING[power["timing"]], 2.4, fill="#7A6E66", anchor="end")
        ls = wrap(power["text"].replace("{twin}", d["twin"] or "its twin"), 40)[:2]
        for i, l in enumerate(ls): b += sans(6.4, 76.4 + i * 3.1, l, 2.55)
    elif d["quote"]:
        b += para(4.6, 76.4, d["quote"], 54, 2.8, max_lines=2, fill=deep, style="italic")[0]
    meta = " · ".join(p for p in [d["diet"], d["cuisine"], "fusion" if d["fusion"] == "yes" else "",
                                   ("contains " + ", ".join(x.replace("treenut", "tree nuts") for x in d["allergens"].split(";"))) if d["allergens"] else ""] if p)
    b += sans(4.6, 85.4, meta, fit(meta, 54, 2.2, 1.6, 0.44), fill=deep)
    return card(b, framed=False)


def confetti(kind, seed):
    """A few loose shapes behind a person, in the card's own colours."""
    a, _, deep = DUO[kind]
    o = ""
    for i in range(9):
        n = (seed * 7 + i * 37) % 101
        x, y, r = 4 + (n * 13) % 56, 22 + (n * 7) % 34, (n % 4) * 40
        o += f'<path d="M{x} {y}q2.2 -2.4 4.4 0" fill="none" stroke="{[a, deep, "#FFFFFF"][i % 3]}" stroke-width="1.1" stroke-linecap="round" opacity="0.55" transform="rotate({r} {x} {y})"/>'
    return o


def guest(d, i=0):
    a, tint, deep = DUO["guest"]
    b = block("guest", sweep=(22.0, 30.0)) + confetti("guest", i + 1)
    b += title("Guest", d["name"], "loves")[0]
    b += picture("guests", d["art"], 4.0, 19.0, 55.0, 39.0, "g" + d["id"], "xMidYMax meet")
    h = 15.4 if d["wont"] else 10.4
    b += panel(4.0, 59.0, 55.0, h)
    b += sans(6.4, 63.4, "Loves", 2.7, weight=700, fill="#2F7A3C")
    for j, l in enumerate(wrap(d["loves"], 36)[:2]): b += sans(16.0, 63.4 + j * 3.1, l, 2.6)
    if d["wont"]:
        b += sans(6.4, 71.6, "Won't have", 2.7, weight=700, fill="#B8372A") + sans(22.5, 71.6, d["wont"], fit(d["wont"], 34, 2.6, 2.0, 0.47))
    for k in range(6):  # six spots for favour markers (8 mm cubes)
        b += f'<circle cx="{8.3 + k * 9.28:.2f}" cy="81.6" r="4.15" fill="#FFFFFF" opacity="0.75"/>'
    return card(b, framed=False)


def chef(d, i=0):
    a, tint, deep = DUO["chef"]
    b = block("chef", sweep=(22.0, 30.0)) + confetti("chef", i + 4)
    b += title("Chef", d["name"], "chef")[0]
    b += picture("chefs", d["art"], 4.0, 19.0, 55.0, 37.0, "c" + d["id"], "xMidYMax meet")
    b += panel(4.0, 57.0, 55.0, 17.0) + sans(6.4, 61.4, "Ability", 2.7, weight=700, fill=deep)
    for j, l in enumerate(wrap(d["ability"], 41)[:3]): b += sans(6.4, 65.2 + j * 3.1, l, 2.6)
    b += sans(4.6, 81.9, "Starts with", 2.7, weight=700, fill=deep)
    x = 24.5
    for k in [s for s in d["start"].split(";") if s]:
        b += mark(x, 81.0, k, r=2.9); x += 6.2
    return card(b, framed=False)


def theme(d):
    a, tint, deep = DUO["theme"]
    b = block("theme", sweep=(22.0, 30.0))
    b += title("Menu theme", d["name"], "theme")[0]
    b += picture("themes", d["art"], 4.0, 19.0, 55.0, 44.0, "t" + d["id"])
    b += panel(4.0, 66.0, 55.0, 17.0) + sans(6.4, 70.6, "Serve", 2.7, weight=700, fill=deep)
    cond = d["condition"][0].lower() + d["condition"][1:]
    for j, l in enumerate(wrap(cond, 24)[:3]): b += sans(6.4, 75.0 + j * 3.6, l, 3.2, weight=600)
    pts = d["points"]
    b += text(56.4, 78.6, pts, 11.5 if len(pts) < 3 else 9.0, weight=600, fill=a, anchor="end") + sans(56.2, 81.6, "each" if pts.startswith("+") else "points", 2.2, weight=600, fill=deep, anchor="end")
    return card(b, framed=False)


def chrome():
    for c in ("google-chrome", "chromium", "chromium-browser", "chrome"):
        if shutil.which(c): return c
    raise SystemExit("Google Chrome or Chromium is needed to make the PDFs.")


def font_css():
    faces = [(SERIF, "newsreader-latin-400-normal", 400, "normal"), (SERIF, "newsreader-latin-600-normal", 600, "normal"),
             (SERIF, "newsreader-latin-400-italic", 400, "italic"), (HAND, "nothing-you-could-do-latin-400-normal", 400, "normal"),
             (SANS, "outfit-latin-400-normal", 400, "normal"), (SANS, "outfit-latin-600-normal", 600, "normal"), (SANS, "outfit-latin-700-normal", 700, "normal")]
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
        sheets([pick("Chicken Mole"), pick("Japanese Lager"), pick("Chicken Satay"), G[9], G[1], pick("Queen Cake"), C[2], T[1], pick("Duck Breast with Lavender")], "cookbook_samples")


if __name__ == "__main__":
    build(sys.argv[1] if len(sys.argv) > 1 else "all")
