import sys, os, subprocess; sys.path.insert(0, 'print')
import cookbook as c
from cookbook import text, icon, wrap, mix, W, H, TITLE, COND, FAN
G = {g['id']: g for g in c.read('guests.csv')}
INDIGO = ("#4B4A8C", "#F3C7D3")
TASTE = {"G01": "dessert", "G02": "side", "G07": "main"}
CREAM = "#FFF4E6"
def fig(g, x, y, w, h):
    return f'<image href="{c.image("guests", g["art"]).replace("#cut","")}" x="{x}" y="{y}" width="{w}" height="{h}" preserveAspectRatio="xMidYMax meet"/>'
def name_lines(g): return g['name'].upper().split(' ', 1)
def spots(pts, fill="#FFFFFF", op=0.55, r=3.9):
    return "".join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}" fill-opacity="{op}"/>' for x, y in pts)
def tastes(g, x, y, warm, size=2.25, width=70):
    o = ""
    rows = [("loves", "LOVES", g['loves'], "#2F7A3C")] + ([("wont", "WON'T HAVE", g['wont'], "#B8372A")] if g['wont'] else [])
    for ic, lab, val, col in rows:
        ls = wrap(f"{lab}  {val}", width)[:2]
        o += f'<circle cx="{x+1.5}" cy="{y-0.8}" r="1.7" fill="{col}"/>' + icon(ic, x+0.45, y-1.85, 2.1, "#FFFFFF")
        for i, l in enumerate(ls):
            if i == 0: o += f'<text x="{x+4.2}" y="{y}" font-family="{COND}" font-size="{size}" fill="{warm}"><tspan font-weight="700">{lab}</tspan>{c.esc(l[len(lab):])}</text>'
            else: o += text(x+4.2, y + i*size*1.2, l, size, fam=COND, fill=warm)
        y += size*1.2*len(ls) + 1.5
    return o
def fan(g, top, low, corner_icon, tag):
    base, deep = mix(low, "#FFFFFF", 0.6), mix(top, "#000000", 0.42); warm = mix(deep, "#2B211C", 0.55)
    b = f'<rect width="{W}" height="{H}" fill="{low}"/><path d="M0 0H{W}V39.5L0 55Z" fill="{top}"/>'
    b += f'<circle cx="5.0" cy="5.4" r="2.7" fill="{low}"/>' + icon(corner_icon, 3.45, 3.85, 3.1, deep)
    b += text(8.9, 6.25, tag, 2.4, fam=TITLE, weight=700, fill=CREAM) + text(W-2.3, 3.4, g['id'], 1.5, fam=TITLE, weight=700, fill=CREAM, anchor="end")
    for i, l in enumerate(name_lines(g)): b += text(2.3, 15.6 + i*4.5, l, 4.2, fam=TITLE, weight=700, fill=CREAM)
    b += fig(g, 24.5, 9, 38, 63.3)
    b += text(2.3, 29.6, "FAVOUR", 1.7, fam=TITLE, weight=700, fill=CREAM)
    b += spots([(x, y) for y in (35.5, 44.6, 53.7) for x in (6.4, 15.5)])
    b += f'<rect x="0" y="72.3" width="{W}" height="{H-72.3}" fill="{base}"/>' + tastes(g, 2.3, 77.6 if g['wont'] else 80.6, warm)
    return c.card(b, framed=False)
def A(g): return fan(g, *INDIGO, "loves", "GUEST")
def B(g):
    k = TASTE[g['id']]; return fan(g, *FAN[k], k, "GUEST · LOVES " + c.COURSE_TAG[k] + ("S" if k != "dessert" else "S"))
def C(g):
    top, low = INDIGO; deep = mix(top, "#000000", 0.42); warm = mix(deep, "#2B211C", 0.55)
    b = f'<rect width="{W}" height="{H}" fill="{low}"/><path d="M0 0H{W}V52L0 60Z" fill="{top}"/>'
    b += text(2.3, 4.4, "GUEST", 1.9, fam=TITLE, weight=700, fill=CREAM) + text(W-2.3, 4.4, g['id'], 1.5, fam=TITLE, weight=700, fill=CREAM, anchor="end")
    b += fig(g, 5, 4.5, 53, 55.5)
    b += f'<rect x="5.5" y="53.6" width="52" height="8.6" rx="1" fill="#000" fill-opacity="0.16" transform="translate(0.4 0.4)"/><rect x="5.5" y="53.6" width="52" height="8.6" rx="1" fill="{CREAM}"/>'
    b += text(W/2, 59.5, g['name'].upper(), 4.0, fam=TITLE, weight=700, fill=warm, anchor="middle")
    b += tastes(g, 5.5, 67.2, warm, width=64)
    b += spots([(7.6 + k*9.56, 81.6) for k in range(6)], op=0.7)
    return c.card(b, framed=False)
rows = [("A  Same family: fan-index layout, one guest colour", A), ("B  Colour by taste: the guest wears the colour of what they love", B), ("C  Portrait: big figure, name on a place card", C)]
html = f'<!doctype html><meta charset="utf-8"><style>{c.font_css()}body{{margin:0;background:#E9E6E1;font-family:Arimo}}svg{{display:block}}.r{{display:flex;gap:6mm;padding:0 8mm}}h3{{font-size:4.2mm;margin:7mm 8mm 3mm;color:#2B211C}}.k{{box-shadow:0 .5mm 2mm #0003;border-radius:2.5mm;overflow:hidden}}</style>'
for lab, f in rows:
    html += f'<h3>{lab}</h3><div class="r">' + "".join(f'<div class="k">{f(G[i])}</div>' for i in ("G01", "G02", "G07")) + '</div>'
open('/tmp/gm/m.html', 'w').write(html)
subprocess.run([c.chrome(), "--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=2", "--window-size=830,1180", "--screenshot=/tmp/gm/guest_card_options.png", "/tmp/gm/m.html"], check=True, capture_output=True)
