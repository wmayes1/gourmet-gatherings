# Art style guide

## Why the current art looks mismatched

The existing pieces were made at different times with free-form prompts, so each one picked its own rendering style, camera angle, lighting and background:

- The beer bottles are semi-photographic with invented label text.
- The dumplings are cel-shaded with heavy outlines.
- The theme cards are loose watercolor collages.
- The chefs are glossy 3D-cartoon portraits, each lit and framed differently.
- Subjects are cut out on white at different scales, so some float and some crowd the frame.

None of these is wrong. Together they read as five artists.

## The fix: lock everything except the subject

1. **One medium.** Gouache illustration. It hides generator artifacts better than photorealism, prints well on home printers, and food looks appetising in it.
2. **One background.** Warm cream paper, `#FBF6EC`, the same as the card. No scenery.
3. **One camera.** Food at about 45 degrees above the table. People as head-and-shoulders, three-quarter view.
4. **One light.** Soft daylight from the upper left, one small soft shadow.
5. **One framing.** Subject centred, filling about two thirds of the frame. Landscape 3:2, which crops cleanly into the 56 x 30 mm art window.
6. **No text in the image.** No labels, letters or logos. Generators invent gibberish text and it is the first thing people notice.
7. **One generator, one sitting per deck.** Styles drift between models and between days.
8. **A style reference image attached to every request.** This matters more than any wording.

## Step by step

1. **Make three anchors.** Generate one main, one drink and one dessert with the master prompt below. Regenerate until you have three you like that clearly belong together. Save them as `art/_style/anchor_main.png` and so on.
2. **Generate the deck.** For each card, attach the anchor that matches its course and send the per-card prompt from `out/prompts_recipes.csv`. Work in batches of one course at a time.
3. **Review on a contact sheet.** Put a whole course side by side. Regenerate anything that stands out by angle, saturation, outline weight or scale.
4. **Normalise.** Crop every image to 3:2 with the subject centred. Do not color-correct pieces one by one; if the deck needs it, apply the same adjustment to all.
5. **Name and file.** Save as the `art` filename from the CSV into `art/<deck>/`.

## Prompts

### Master style block (start every prompt with this)

> Gouache illustration on warm cream paper (#FBF6EC), visible soft brush texture, flat shapes with a little shading, muted natural palette with one bright accent, soft even daylight from the upper left, a small soft shadow under the subject, plain empty background, no text, no letters, no labels, no logos, no borders, no hands, no people.

### Anchor prompt (first three images only)

> [master style block] Subject: a single serving of chicken satay dumplings on a plain round white plate. Seen from a three-quarter angle, about 45 degrees above the table. The dish is centred and fills about two thirds of the frame, with empty cream space around it. Landscape 3:2. This image will set the style for a set of 144 matching food illustrations for a board game, so keep it simple and repeatable.

Swap the subject for a red wine in a stemmed glass, and for a slice of chocolate meringue pie, to make the other two anchors.

### Recipe card (attach the anchor)

> Match the attached image exactly in medium, brush texture, palette, lighting, camera angle, background color and how much of the frame the subject fills. Change only the subject. [master style block] Subject: a single serving of {name} ({subtitle}), {vessel}. Made with {ingredients}. Seen from a three-quarter angle, about 45 degrees above the table. Centred, filling about two thirds of the frame. Landscape 3:2.

`reference/prompts.py` fills this in for all 144 recipes. `{vessel}` is a plain round white plate for appetizers and mains, a shallow bowl for sides, a small plate for desserts, and the right glass or bottle with no label for drinks.

### Guest and chef portraits (make one portrait anchor first)

> [master style block, with "no people" replaced by "one person only"] Subject: head-and-shoulders portrait of {name}, {role}. {one-line description}. Three-quarter view facing slightly left, friendly expression, simple clothing in two colors, centred. Show their taste with one small prop, not with text. Landscape 3:2.

Keep guests and chefs invented. Do not prompt for a real person's likeness.

### Menu theme cards

> [master style block] Subject: a small still life of three dishes that suggest "{theme name}": {three example dishes}. Arranged in a loose triangle, seen from 45 degrees above. Centred, filling about two thirds of the frame. Landscape 3:2.

### Card backs

> Gouache pattern on warm cream paper (#FBF6EC): a loose, evenly spaced scatter of small kitchen objects (whisk, wooden spoon, chili, lemon, wine glass, wheat ear), each about the same size, none touching, in muted tomato red, herb green and mustard. Flat, seamless, no text, no border. Portrait 5:7.

Make one back per deck by changing the three colors.

## If a piece will not match

- Say what to hold constant, not only what to change: "same brush texture and background as the reference; only the angle is wrong, make it 45 degrees."
- Drinks drift toward photorealism. Add "painted, not photographic, simplified glass with two highlights."
- If outlines appear, add "no ink outlines, shapes defined by color only."
- If the background comes back white or gray, ask for the cream hex again and say "fill the whole frame."

## Icons

The 48 icons in `icons/` are drawn as code and already match each other. If you later want illustrated icons in the same gouache style as the art, use this, one sheet at a time, then trace or cut them apart:

> A sheet of 8 simple food icons in a 4 by 2 grid on a plain white background, each centred in its own cell with generous spacing: wheat ear, milk bottle, chicken drumstick, carrot, apple, chili pepper, wine glass, four-point sparkle. Flat single-color silhouettes in dark brown (#2B2118), bold rounded shapes, no outlines, no shading, no text, consistent visual weight, readable at very small size.

Keep the code-drawn set for anything printed smaller than 5 mm. Painted icons blur at that size.
