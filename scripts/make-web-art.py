#!/usr/bin/env python3
"""Makes the small pictures the online game uses: print/art/small/<deck>/<card number>.webp (about 30 KB each).
The full-size PNGs stay for printing and Figma. Run after adding or changing art; only new or changed files are redone."""
import os, re, sys
from PIL import Image
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "print", "art")
SIZE = {"recipes": 420, "guests": 460, "chefs": 460, "themes": 420}      # longest side in pixels (cards show at up to ~210)
made = 0
for deck, px in SIZE.items():
    src = os.path.join(root, deck)
    if not os.path.isdir(src): continue
    out = os.path.join(root, "small", deck); os.makedirs(out, exist_ok=True)
    for f in sorted(os.listdir(src)):
        m = re.match(r"([A-Za-z]{1,2}\d+)[-.]", f)
        if not m or not f.lower().endswith((".png", ".jpg", ".jpeg")): continue
        a, b = os.path.join(src, f), os.path.join(out, m.group(1).upper() + ".webp")
        if os.path.exists(b) and os.path.getmtime(b) >= os.path.getmtime(a) and "--all" not in sys.argv: continue
        im = Image.open(a).convert("RGBA"); im.thumbnail((px, px), Image.LANCZOS); im.save(b, "WEBP", quality=82, method=6); made += 1
print(made, "made")
