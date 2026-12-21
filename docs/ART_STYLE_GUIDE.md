# Art style guide: colour-block editorial (2026-12-15)

The look comes from Wade's reference sheet, `docs/design/reference_style_colour_block.png`: fresh gouache-textured
editorial illustration with crisp line work, floating on bold two-tone cards. This replaces the earlier
"gouache on cream paper" guide.

## What is fixed

| Setting | Value |
| --- | --- |
| Medium | Hand-painted gouache texture over crisp, stylised line work. Contemporary cookbook illustration, not retro, not photographic |
| Background | **Pure white, nothing else.** The print tool lifts the subject off white and sets it on the card's colours, so no scenery, no table, no shadow that touches the edge |
| Colour | Vibrant and appetising, a little warmer than life. No neon. One or two playful accents (a herb, a citrus wedge, a speckled plate) |
| Line | Clean dark outline of even weight, slightly loose, around every shape |
| Light | Soft and graphic: simple highlight shapes, no glossy wet shine, no photographic depth of field |
| Camera, food | Three-quarter view from above (about 45 degrees), or straight top-down when the dish reads better that way. Stay consistent within one course |
| Vessels | Speckled ceramic plates and bowls, simple glassware. Bottles and cans have **no label and no writing** |
| Framing, food | One serving filling about 85% of a square frame, with clear white all the way round (the card places it off-centre to the right) |
| People | Waist-up, three-quarter view, mid-gesture and doing something that shows their taste (raising a glass, eyeing a dessert, pushing a plate away). Expressive and warm. Never a front-on passport pose |
| Framing, people | 4:5 portrait frame, figure from the hips up running off the bottom edge (the card crops it there), clear white on the other three sides |
| Never | Text, letters, logos, borders, frames, card shapes, hands in food pictures |

## How to make a set

1. Make three anchor pictures first: one main, one drink, one dessert. Regenerate until they clearly belong together.
2. Do one course in one sitting with one tool, and attach the matching anchor to every request. Styles drift between
   tools and between days.
3. Save each picture under the filename in the CSV's `art` column, into `print/art/recipes/`, `print/art/guests/`,
   `print/art/chefs/` or `print/art/themes/`. PNG or JPEG. A transparent background is fine too.
4. Run `python3 print/cookbook.py samples` and look at the sheet. Anything that stands out from its neighbours gets
   regenerated.

If a picture comes back with a tinted or textured background instead of white, the tool cannot lift it and will show
it in a rounded box. Ask again for "pure white background".

## Prompts

Style block, used at the start of every prompt (Wade's wording, 2026-12-15, plus the white background the print
tool needs to lift the dish onto the card):

```text
Modern culinary editorial illustration in a contemporary indie tabletop board game style. A hybrid of hand-painted
gouache, risograph textures and stylised organic digital ink, inspired by modern boutique culinary magazines and
modern board game art.
Medium and texture: textured gouache over subtle, energetic, warm organic ink line work. Gentle grain, visible soft
dry-brush strokes, slight paper-pulp texture. Rich, appetising, semi-matte colours. Not photorealistic, but
mouth-watering, tangible and recognisable food.
Line and edge: friendly, expressive ink line with slight variation in thickness, in dark umber, burnt sienna or warm
navy, never harsh black.
Perspective: dynamic three-quarter close-up or slightly tilted top-down view. Playful contemporary tableware (speckled
pottery, ribbed glassware, wavy plates, wooden boards) and loose garnishes (herb sprigs, sesame, drips of sauce,
citrus wedges).
Light: natural daylight, soft and warm from one side, with gentle stippled or dry-brush shading. Highlights warm cream
and gold; shadows rich ochre, terracotta or plum, no muddy greys.
Mood: fresh, charming, elevated and playful; artisanal and homemade by an enthusiastic amateur, not factory-perfect.
Isolated on a pure white background with nothing else in the frame. No text, no letters, no labels, no logos, no
border, no card, no table surface, no hands.
```

Recipe (attach the anchor for its course):

```text
Match the attached picture exactly in medium, line weight, palette, lighting and how much of the frame the subject
fills. Change only the subject. [style block] Subject: one serving of {name} ({subtitle}), made with {ingredients},
on a speckled ceramic {plate or bowl} / in a plain {glass}. Three-quarter view from above. Filling about 85% of the frame, clear white space all round. Square 1:1.
```

Guests (2026-12-16): the full prompt for each of the twelve is in `docs/GUEST_ART_PROMPTS.md`, and in the `guests`
tab of the card sheet, where it rebuilds itself when a look or gesture is edited. It is the style block above reworded
for a person, plus the framing the guest card needs: one figure from the hips up, three-quarter view, mid-gesture,
head about a quarter of the picture's height, running off the bottom edge (the card crops it there) with clear white
above and at the sides, no room or table, clothes that avoid the card's indigo and pale pink. Each guest's look and
gesture live in `print/data/guest_art.csv`; `python3 scripts/make-guest-prompts.py` rebuilds the prompts. Make G01
first as the anchor and attach her to every other request. Save pictures by card number (`G01.png`).

Chef (attach one finished person as the anchor after the first; to be given the same treatment as the guests):

```text
[the guest style block from docs/GUEST_ART_PROMPTS.md] Subject: {name}, {one line: age, look, clothes in two or
three colours}. Pose: {what they are doing that shows their speciality}.
```

Menu themes (2026-12-21): the full prompt for each of the 24 is in `docs/THEME_ART_PROMPTS.md`, and in the `themes`
tab of the card sheet, where it rebuilds itself when a scene is edited. It is the style block above with the
composition changed: one compact still-life emblem (a small cluster of food and kitchen objects, a visual pun on the
theme's name), no people or hands, no table, nothing with writing on it, square 1:1, lifted off white like the dishes.
Each theme's scene lives in `print/data/theme_art.csv`; `python3 scripts/make-theme-prompts.py` rebuilds the prompts.
Attach a finished recipe picture as the style anchor. Save pictures by card number (`T001.png`).

Guests and chefs stay invented people: describe a character, never a real person's likeness.

## Card colours the art sits on

Food sits half on the strong colour and half on the tint, so avoid a dish painted in exactly its card's colour.

| Card | Strong | Tint |
| --- | --- | --- |
| Appetizer | `#DC9F44` yellow | `#F1DAB0` |
| Main | `#DE6241` red | `#F3B28F` |
| Side | `#8DAD8E` green | `#BFD5C5` |
| Dessert | `#5B86A8` blue | `#B4CCDD` |
| Drink | `#793450` purple | `#CFA0B1` |
| Guest | `#4B4A8C` indigo | `#F3C7D3` blush |
| Chef | `#DDA237` ochre | `#F8D5CB` blush |
| Menu theme | `#2F8F8C` teal | `#F6C4B4` coral |
