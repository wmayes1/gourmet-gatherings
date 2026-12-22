#!/usr/bin/env python3
"""Theme card mock-ups with real art (docs/design/theme_card_options.png). Wade, 2026-12-21: gold points ribbon as on the
recipes, the recipes' diagonal, teal kept and the salmon replaced. This sheet offers three colours for the lower half.
`theme()` in print/cookbook.py is unchanged until he picks one."""
import sys, os, subprocess
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."); sys.path.insert(0, os.path.join(root, "print"))
import cookbook as c
W, H, L, band = c.W, c.H, 2.3, 72.3
TEAL = "#2F8F8C"
LOWS = {"1: pale teal": "#C9E4DF", "2: warm cream": "#F3E6CC", "3: soft grey-green": "#DDE6E1"}

def theme(d, low, top=TEAL):
    base, deep = c.mix(low, "#FFFFFF", 0.6), c.mix(top, "#000000", 0.42)
    cream, warm = "#FFF4E6", c.mix(deep, "#2B211C", 0.55)
    pts, each = d["points"], d["points"].startswith("+")
    b = f'<rect width="{W}" height="{H}" fill="{low}"/><path d="M0 0H{W}V39.5L0 55Z" fill="{top}"/>'   # the recipes' diagonal
    rib = c.badge(L, 0, pts, S=7.8)
    b += rib.replace(">PTS<", ">EACH<") if each else rib
    b += f'<circle cx="14.6" cy="5.4" r="2.7" fill="{low}"/>' + c.icon("theme", 13.05, 3.85, 3.1, deep)
    b += c.text(18.5, 6.25, "MENU THEME", 2.4, fam=c.TITLE, weight=700, fill=cream)
    b += c.text(W - L, 3.4, d["id"][0] + d["id"][1:].zfill(3), 1.5, fam=c.TITLE, weight=700, fill=cream, anchor="end")
    name = d["name"].upper()
    b += c.text(L, 15.6, name, c.fit(name, 58.4, 4.6, 3.2, 0.7), fam=c.TITLE, weight=700, fill=cream)
    src = c.image("themes", d["art"])
    if src: b += f'<image href="{src.replace("#cut", "")}" x="6.5" y="19.5" width="50" height="50" preserveAspectRatio="xMidYMid meet"/>'
    b += f'<rect x="0" y="{band}" width="{W}" height="{H - band}" fill="{base}"/>'
    cond = d["condition"][5:] if each and d["condition"].lower().startswith("each ") else d["condition"]
    b += c.text(L, band + 4.4, "FOR EACH" if each else "SERVE", 1.8, fam=c.TITLE, weight=700, fill=deep)
    ls = c.wrap(cond[0].upper() + cond[1:], 30)[:2]
    for j, l in enumerate(ls): b += c.text(L, band + (9.4 if len(ls) == 1 else 8.4) + j * 4.0, l, 3.6, fam=c.COND, weight=700, fill=warm)
    return c.card(b, framed=False)

if __name__ == "__main__":
    T = {t["id"]: t for t in c.read("themes.csv")}
    recipe = next(r for r in c.read("recipes.csv") if r["course"] == "main" and r["power"])
    powers = {p["key"]: p for p in c.read("powers.csv")}
    first = list(LOWS.items())
    cards = [(k, theme(T["T01"], v)) for k, v in first] + [("a recipe, for comparison", c.recipe(recipe, powers))]
    cards += [(k.split(":")[0] + ", another theme", theme(T[t], v)) for (k, v), t in zip(first, ("T05", "T10", "T23"))] + [("1, another theme", theme(T["T17"], first[0][1]))]
    html = (f'<!doctype html><meta charset="utf-8"><style>{c.font_css()}body{{margin:0;background:#E9E6E1;font-family:Arimo}}svg{{display:block}}'
            '.r{display:grid;grid-template-columns:repeat(4,63mm);gap:7mm;padding:8mm}.k svg{box-shadow:0 .5mm 2mm rgba(0,0,0,.25);border-radius:3mm}'
            'p{margin:0 0 2.5mm;font-size:3.1mm;color:#4a4038;font-weight:700}</style><div class="r">'
            + "".join(f'<div class="k"><p>{t}</p>{x}</div>' for t, x in cards) + "</div>")
    tmp = "/tmp/theme_cards.html"; open(tmp, "w").write(html)
    subprocess.run([c.chrome(), "--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=2",
                    "--window-size=1150,800", "--screenshot=" + os.path.join(root, "docs", "design", "theme_card_options.png"), tmp], check=True, capture_output=True)
