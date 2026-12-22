#!/usr/bin/env python3
"""A first look at a theme card with real art (docs/design/theme_card_options.png): two layouts in the recipe and
guest cards' family, beside a recipe and a guest for comparison. A mock-up for Wade to choose from; `theme()` in
print/cookbook.py is unchanged until he does."""
import sys, os, subprocess
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."); sys.path.insert(0, os.path.join(root, "print"))
import cookbook as c
W, H, L = c.W, c.H, 2.3
top, low, _ = c.DUO["theme"]
base, deep = c.mix(low, "#FFFFFF", 0.6), c.mix(top, "#000000", 0.42)
cream, warm = "#FFF4E6", c.mix(deep, "#2B211C", 0.55)
band = 72.3  # where the recipes' and guests' band starts

def head(d, x0):
    """Icon, tag and card number along the top, then the name. x0 is where the icon starts (after a ribbon, or at the edge)."""
    b = f'<circle cx="{x0 + 2.7}" cy="5.4" r="2.7" fill="{low}"/>' + c.icon("theme", x0 + 1.15, 3.85, 3.1, deep)
    b += c.text(x0 + 6.6, 6.25, "MENU THEME", 2.4, fam=c.TITLE, weight=700, fill=cream)
    b += c.text(W - L, 3.4, d["id"][0] + d["id"][1:].zfill(3), 1.5, fam=c.TITLE, weight=700, fill=cream, anchor="end")
    name = d["name"].upper()
    return b + c.text(L, 15.6, name, c.fit(name, 58.4, 4.6, 3.2, 0.7), fam=c.TITLE, weight=700, fill=cream)

def art(d, y, h):
    src = c.image("themes", d["art"])
    return f'<image href="{src.replace("#cut", "")}" x="3" y="{y}" width="{W - 6}" height="{h}" preserveAspectRatio="xMidYMid meet"/>' if src else ""

def cond_lines(d, n):
    s = d["condition"]; return c.wrap(s[0].upper() + s[1:], n)[:2]

def option_a(d):
    """Like a recipe: the gold points ribbon in the corner; the band says what to serve."""
    b = f'<rect width="{W}" height="{H}" fill="{low}"/><path d="M0 0H{W}V22.5L0 29.5Z" fill="{top}"/>'
    b += c.badge(L, 0, d["points"], S=7.8) + head(d, 11.9) + art(d, 19.0, band - 20.0)
    b += f'<rect x="0" y="{band}" width="{W}" height="{H - band}" fill="{base}"/>'
    b += c.text(L, band + 4.4, "SERVE", 1.8, fam=c.TITLE, weight=700, fill=deep)
    ls = cond_lines(d, 30)
    for j, l in enumerate(ls): b += c.text(L, band + (9.4 if len(ls) == 1 else 8.4) + j * 4.0, l, 3.6, fam=c.COND, weight=700, fill=warm)
    return c.card(b, framed=False)

def option_b(d):
    """Like a guest: a clean corner, and the points large in the band beside what to serve."""
    b = f'<rect width="{W}" height="{H}" fill="{low}"/><path d="M0 0H{W}V22.5L0 29.5Z" fill="{top}"/>'
    b += head(d, L) + art(d, 19.0, band - 20.0)
    b += f'<rect x="0" y="{band}" width="{W}" height="{H - band}" fill="{base}"/>'
    b += c.text(L, band + 4.4, "SERVE", 1.8, fam=c.TITLE, weight=700, fill=deep)
    ls = cond_lines(d, 22)
    for j, l in enumerate(ls): b += c.text(L, band + (9.4 if len(ls) == 1 else 8.4) + j * 4.0, l, 3.4, fam=c.COND, weight=700, fill=warm)
    pts = d["points"]
    b += f'<line x1="{W - 17.5}" y1="{band + 2.6}" x2="{W - 17.5}" y2="{H - 2.6}" stroke="{c.mix(top, base, 0.72)}" stroke-width="0.2"/>'
    b += c.text(W - 8.9, band + 9.6, pts, 8.6 if len(pts) < 3 else 7.6, fam=c.TITLE, weight=700, fill=top, anchor="middle")
    b += c.text(W - 8.9, band + 13.0, "EACH" if pts.startswith("+") else "POINTS", 1.7, fam=c.TITLE, weight=700, fill=deep, anchor="middle")
    return c.card(b, framed=False)

if __name__ == "__main__":
    d = next(t for t in c.read("themes.csv") if t["id"] == "T01")
    recipe = next(r for r in c.read("recipes.csv") if r["course"] == "appetizer" and r["power"])
    guest = c.read("guests.csv")[2]
    cards = [("A: points ribbon, like a recipe", option_a(d)), ("B: points in the band", option_b(d)),
             ("a recipe, for comparison", c.recipe(recipe, {p["key"]: p for p in c.read("powers.csv")})), ("a guest, for comparison", c.guest(guest))]
    html = (f'<!doctype html><meta charset="utf-8"><style>{c.font_css()}body{{margin:0;background:#E9E6E1;font-family:Arimo}}svg{{display:block}}'
            '.r{display:grid;grid-template-columns:repeat(4,63mm);gap:7mm;padding:8mm}.k svg{box-shadow:0 .5mm 2mm rgba(0,0,0,.25);border-radius:3mm}'
            'p{margin:0 0 2.5mm;font-size:3.1mm;color:#4a4038;font-weight:700}</style><div class="r">'
            + "".join(f'<div class="k"><p>{t}</p>{x}</div>' for t, x in cards) + "</div>")
    tmp = "/tmp/theme_cards.html"; open(tmp, "w").write(html)
    subprocess.run([c.chrome(), "--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=2",
                    "--window-size=1150,430", "--screenshot=" + os.path.join(root, "docs", "design", "theme_card_options.png"), tmp], check=True, capture_output=True)
