#!/usr/bin/env python3
"""Writes the theme art prompts (docs/THEME_ART_PROMPTS.md) and the themes tab for the Figma card sheet
(print/out/figma_themes_sheet.csv) from print/data/themes.csv and print/data/theme_art.csv (the scene for each)."""
import csv, os
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
ART_URL = "https://gourmet.mufasa.tv/art/themes/"
OUT_OF_DECK = {"T07", "T11", "T12", "T18", "T19"}  # not scored by the game yet (see CLAUDE.md, engine calls)
ANCHOR = ("Match the attached picture exactly in medium, line weight, palette, lighting and texture. Change only the "
          "subject and the composition described below.")
STYLE = """Modern culinary editorial illustration in a contemporary indie tabletop board game style. A hybrid of hand-painted gouache, risograph textures and stylised organic digital ink, inspired by modern boutique culinary magazines and modern board game art.
Medium and texture: textured gouache over subtle, energetic, warm organic ink line work. Gentle grain, visible soft dry-brush strokes, slight paper-pulp texture. Rich, appetising, semi-matte colours. Not photorealistic, but tangible and recognisable food and kitchen objects.
Line and edge: friendly, expressive ink line with slight variation in thickness, in dark umber, burnt sienna or warm navy, never harsh black.
Composition: one compact still-life emblem, not a single plated dish and not a room. A small group of objects arranged as a single cluster with a bold, clear silhouette that still reads when printed four centimetres wide. No more than about seven objects, overlapping a little so they hold together as one shape. Playful contemporary tableware (speckled pottery, ribbed glassware, wooden boards) and a few loose flecks (crumbs, herb leaves, sprinkles, splashes) for movement.
Perspective: three-quarter view from slightly above.
Light: natural daylight, soft and warm from one side, with gentle stippled or dry-brush shading. Highlights warm cream and gold; shadows rich ochre, terracotta or plum, no muddy greys.
Mood: fresh, charming, elevated and playful; a visual pun you get at a glance.
Isolated on a pure white background with nothing else in the frame: no table surface, no floor, no wall, no shadow on the ground. No people, no hands, no faces. No text, no letters, no numbers, no labels, no logos, no border, no card; bottles, jars, ribbons, rosettes and envelopes are blank. Avoid making teal or coral the main colour (they are the card's own colours). The group fills about 85% of the frame with clear white all round. Square 1:1."""
OUTPUT = ("Output: one PNG per theme with a fully transparent background (alpha channel), cut cleanly around the objects with "
          "no white halo, glow, drop shadow or stray specks. If transparency is not possible, use flat pure white (#FFFFFF) "
          "with no gradient or texture. Square 1:1, 2048 x 2048 pixels, under 10 MB. File name is the theme's number only, "
          "for example T001.png.")
def read(name):
    with open(os.path.join(root, "print", "data", name), newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))
art = {a["id"]: a["scene"] for a in read("theme_art.csv")}
def num(t): return t["id"][0] + t["id"][1:].zfill(3)  # every card is numbered X000 (Wade, 2026-12-21); the game still says T01
def prompt(t):
    return (f"{ANCHOR}\n{STYLE}\nSubject: {art[t['id']]}. (It stands for a menu theme called {t['name']}. Show that only "
            f"through the objects, with no words.)\n{OUTPUT} This one is {num(t)}.png.")
themes = read("themes.csv")
md = ["# Theme art prompts", "",
      "Made by `python3 scripts/make-theme-prompts.py` from `print/data/themes.csv` and `print/data/theme_art.csv`.",
      "Edit a theme's scene in `theme_art.csv` (or in the sheet's `themes` tab and tell Claude), then run it again.",
      "", "Attach one finished recipe picture to every request as the style anchor (a main works well).",
      "Save each picture as its card number (`T001.png` ... `T024.png`).",
      "T007, T011, T012, T018 and T019 are not in the game's theme deck yet: leave them until last.", ""]
for t in themes:
    md += [f"## {num(t)} {t['name']}" + (" (not in the deck yet)" if t["id"] in OUT_OF_DECK else ""), "", "```text", prompt(t), "```", ""]
open(os.path.join(root, "docs", "THEME_ART_PROMPTS.md"), "w", encoding="utf-8").write("\n".join(md))
out = os.path.join(root, "print", "out"); os.makedirs(out, exist_ok=True)
with open(os.path.join(out, "figma_themes_sheet.csv"), "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f); w.writerow(["number", "theme", "condition", "points", "in_deck", "title_color", "tint_color", "dark_color", "image", "scene", "prompt"])
    for t in themes:
        w.writerow([num(t), t["name"], t["condition"], t["points"], "no" if t["id"] in OUT_OF_DECK else "yes",
                    "/#2F8F8C", "/#F6C4B4", "/#17504E", ART_URL + num(t) + ".png", art[t["id"]], prompt(t)])
print(len(themes), "themes")
