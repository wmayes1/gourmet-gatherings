#!/usr/bin/env python3
"""Writes one image prompt per card to ../out/prompts_<deck>.csv, using the templates in ART_STYLE_GUIDE.md.
Cards that already have art in ../art/<deck>/ are marked so you can skip them."""
import csv,os
from render import read,ROOT
STYLE=("Gouache illustration on warm cream paper (#FBF6EC), visible soft brush texture, flat shapes with a little shading, "
       "muted natural palette with one bright accent, soft even daylight from the upper left, a small soft shadow under the subject, "
       "plain empty background, no text, no letters, no labels, no logos, no borders, no hands, no people")
def recipe_prompt(d):
    what=f"{d['name']} ({d['subtitle']})" if d['subtitle'] else d['name']
    ing=f" Made with {d['ingredients']}." if d.get('ingredients') else ""
    vessel={'drink':'in the right glass or bottle for this drink, no label artwork','dessert':'on a small plain white plate','side':'in a plain shallow bowl'}.get(d['course'],'on a plain round white plate')
    return (f"{STYLE}. Subject: a single serving of {what}, {vessel}.{ing} Seen from a three-quarter angle, about 45 degrees above the table. "
            f"The dish is centred and fills about two thirds of the frame, with empty cream space around it. Landscape 3:2.")
def person_prompt(name,role,detail):
    return (f"{STYLE.replace('no hands, no people','one person only')}. Subject: head-and-shoulders portrait of {name}, {role}. {detail} "
            f"Three-quarter view facing slightly left, friendly expression, simple clothing in two colours, centred. Landscape 3:2.")
def out(deck,rows):
    p=os.path.join(ROOT,"out",f"prompts_{deck}.csv")
    with open(p,"w",newline='',encoding='utf-8') as f:
        w=csv.writer(f); w.writerow(["id","name","art_file","has_art","prompt"])
        for i,n,a,pr in rows: w.writerow([i,n,a,"yes" if os.path.isfile(os.path.join(ROOT,"art",deck,a)) else "",pr])
    print("wrote",os.path.basename(p),len(rows))
if __name__=="__main__":
    out("recipes",[(d['id'],d['name'],d['art'],recipe_prompt(d)) for d in read("recipes.csv")])
    out("guests",[(d['id'],d['name'],d['art'],person_prompt(d['name'],"a dinner guest",f"A guest who loves {d['loves'].lower()}. Show that with one small prop or detail, not with text.")) for d in read("guests.csv")])
    out("chefs",[(d['id'],d['name'],d['art'],person_prompt("the "+d['name'],"a home cook in an apron","Show their speciality with one small prop.")) for d in read("chefs.csv")])
