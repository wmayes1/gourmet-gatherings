#!/usr/bin/env python3
"""Writes print/out/figma_cards_sheet.csv: one row per recipe, with the column names the Figma card template reads
through the Google Sheets Sync plugin. Import the CSV into a Google Sheet, share it by link, and sync.
Layer names in Figma are '#' + the column name; values starting with '/' are the plugin's special values (colours)."""
import csv, os
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
FAN = {"appetizer": ("#DC9F44", "#F1DAB0"), "main": ("#DE6241", "#F3B28F"), "side": ("#8DAD8E", "#BFD5C5"),
       "dessert": ("#5B86A8", "#B4CCDD"), "drink": ("#793450", "#CFA0B1")}
STATION = {"icecream": "ice cream maker"}
ING = ["staple", "dairy", "meat", "veg", "fruit", "spice", "alcohol"]


ART_URL = "https://gourmet.mufasa.tv/art/recipes/"  # the playtest server serves card art publicly


def mix(c1, c2, t):
    a, b = [int(c1[i:i + 2], 16) for i in (1, 3, 5)], [int(c2[i:i + 2], 16) for i in (1, 3, 5)]
    return "#" + "".join(f"{round(x + (y - x) * t):02X}" for x, y in zip(a, b))


def read(name):
    with open(os.path.join(root, "print", "data", name), newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


powers = {p["key"]: p for p in read("powers.csv")}
head = ["number", "recipe", "subtitle", "course", "courseIcon", "points", "station variant", "ingredient1", "ingredient2",
        "ingredient3", "ingredient4", "ingredient5", "power_name", "power_text", "diet", "allergens", "cuisine",
        "title_color", "tint_color", "base_color", "image", "power_line", "dark_color"]
rows = []
for d in read("recipes.csv"):
    top, tint = FAN[d["course"]]
    base = mix(tint, "#FFFFFF", 0.6)
    pips = [k for k in ING for _ in range(int(d[k] or 0))][:5]
    pips += ["none"] * (5 - len(pips))
    p = powers.get(d["power"])
    rows.append([d["id"], d["name"], d["subtitle"] or " ", d["course"], "courseIcon=" + d["course"], d["points"],
                 "Station=" + STATION.get(d["station"], d["station"]), *["ingredientIcon=" + k for k in pips],
                 (p["name"] + " —") if p else " ",  # the dash that joins name and text on the card
                 p["text"].replace("{twin}", d["twin"] or "its twin") if p else (d["quote"] or " "),
                 d["diet"].capitalize(),
                 ", ".join(a.replace("treenut", "tree nuts").capitalize() for a in d["allergens"].split(";")) if d["allergens"] else "None",
                 d["cuisine"].replace("North America", "N. America").replace("South America", "S. America"),
                 "/" + top, "/" + tint, "/" + base, ART_URL + d["id"] + ".png",  # by card number, so renaming a dish never breaks its picture
                 (p["name"].upper() + " \u2014 " + p["text"].replace("{twin}", d["twin"] or "its twin")) if p else (d["quote"] or " "),
                 "/" + mix(mix(top, "#000000", 0.42), "#2B211C", 0.55)])
out = os.path.join(root, "print", "out"); os.makedirs(out, exist_ok=True)
with open(os.path.join(out, "figma_cards_sheet.csv"), "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f); w.writerow(head); w.writerows(rows)
print(len(rows), "rows")
