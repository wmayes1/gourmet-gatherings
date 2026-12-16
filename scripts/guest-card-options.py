#!/usr/bin/env python3
"""Renders all guest cards to one picture (docs/design/guest_cards_v2.png) for review."""
import sys, os, subprocess
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."); sys.path.insert(0, os.path.join(root, "print"))
import cookbook as c
cards = [c.guest(d, i) for i, d in enumerate(c.read("guests.csv"))]
html = f'<!doctype html><meta charset="utf-8"><style>{c.font_css()}body{{margin:0;background:#E9E6E1}}svg{{display:block}}.r{{display:grid;grid-template-columns:repeat(4,63mm);gap:6mm;padding:8mm}}.k{{box-shadow:0 .5mm 2mm #0003;border-radius:2.5mm;overflow:hidden}}</style><div class="r">'
html += "".join(f'<div class="k">{x}</div>' for x in cards) + "</div>"
tmp = "/tmp/guest_cards.html"; open(tmp, "w").write(html)
subprocess.run([c.chrome(), "--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=2",
                "--window-size=1080,1140", "--screenshot=" + os.path.join(root, "docs", "design", "guest_cards_v2.png"), tmp], check=True, capture_output=True)
