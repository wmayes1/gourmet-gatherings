#!/usr/bin/env python3
"""Writes the guest art prompts (docs/GUEST_ART_PROMPTS.md) and the guests tab for the Figma card sheet
(print/out/figma_guests_sheet.csv) from print/data/guests.csv and print/data/guest_art.csv (look and gesture)."""
import csv, os
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
ART_URL = "https://gourmet.mufasa.tv/art/guests/"
STYLE = """Modern character illustration in a contemporary indie tabletop board game style. A hybrid of hand-painted gouache, risograph textures and stylised organic digital ink, inspired by modern boutique culinary magazines and modern board game art.
Medium and texture: textured gouache over subtle, energetic, warm organic ink line work. Gentle grain, visible soft dry-brush strokes, slight paper-pulp texture. Rich, semi-matte colours. Not photorealistic and not a caricature: a stylised, friendly figure with simple shapes, a clear silhouette and an expressive face. Any food or drink they hold is painted in the same way, appetising and recognisable.
Line and edge: friendly, expressive ink line with slight variation in thickness, in dark umber, burnt sienna or warm navy, never harsh black.
Light: natural daylight, soft and warm from one side, with gentle stippled or dry-brush shading. Highlights warm cream and gold; shadows rich ochre, terracotta or plum, no muddy greys.
Mood: fresh, charming, elevated and playful; a dinner guest you would be glad to see at the door.
Framing: one person, from the hips up, three-quarter view, caught mid-gesture, never a front-on passport pose. The head is about a quarter of the picture's height. The figure runs off the bottom edge of the picture (cut straight across at the hips, no fade, no feet) and has clear space above the head and at both sides. Nothing may be cropped by the top or side edges, including raised hands and whatever they hold.
Isolated on a pure white background with nothing else in the frame: no room, no table, no floor, no shadow on the ground. No text, no letters, no labels, no logos, no border, no card. Clothes avoid indigo and pale pink (the card's own colours). Portrait 4:5."""
OUTPUT = ("Output: one PNG per guest with a fully transparent background (alpha channel), cut cleanly around the figure with "
          "no white halo, glow, drop shadow or stray specks. If transparency is not possible, use flat pure white (#FFFFFF) "
          "with no gradient or texture. Portrait 4:5, 1640 x 2050 pixels, under 10 MB. File name is the guest's number only, "
          "for example G01.png.")
def read(name):
    with open(os.path.join(root, "print", "data", name), newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))
art = {a["id"]: a for a in read("guest_art.csv")}
def prompt(g, anchor=True):
    a = art[g["id"]]
    lead = ("Match the attached picture exactly in medium, line weight, palette, lighting, body proportions and how much "
            "of the frame the figure fills. Change only the person.\n") if anchor else ""
    taste = "loves: " + g["loves"] + ("; will not touch: " + g["wont"] if g["wont"] else "")
    return (f"{lead}{STYLE}\nSubject: an invented dinner guest, {a['look']}. Pose: {a['gesture']}. "
            f"(This guest {taste}. Show that only through the pose and the food, with no words.)\n{OUTPUT} This one is {g['id']}.png.")
guests = read("guests.csv")
md = ["# Guest art prompts", "",
      "Made by `python3 scripts/make-guest-prompts.py` from `print/data/guests.csv` and `print/data/guest_art.csv`.",
      "Edit a guest's look or gesture in `guest_art.csv` (or in the sheet's `guests` tab and tell Claude), then run it again.",
      "", "Make G01 first and regenerate until you like her: she is the anchor. Attach her picture to every other request.",
      "Save each picture as its card number (`G01.png` ... `G12.png`) in the same Drive folder as the recipes.", ""]
for i, g in enumerate(guests):
    md += [f"## {g['id']} {g['name']}", "", "```text", prompt(g, anchor=i > 0), "```", ""]
open(os.path.join(root, "docs", "GUEST_ART_PROMPTS.md"), "w", encoding="utf-8").write("\n".join(md))
out = os.path.join(root, "print", "out"); os.makedirs(out, exist_ok=True)
with open(os.path.join(out, "figma_guests_sheet.csv"), "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f); w.writerow(["number", "guest", "loves", "wont", "title_color", "tint_color", "dark_color", "image", "look", "gesture", "prompt"])
    for i, g in enumerate(guests):
        w.writerow([g["id"], g["name"], g["loves"], g["wont"] or " ", "/#4B4A8C", "/#F3C7D3", "/#2B2A5E", ART_URL + g["id"] + ".png",
                    art[g["id"]]["look"], art[g["id"]]["gesture"], prompt(g, anchor=i > 0)])
print(len(guests), "guests")
