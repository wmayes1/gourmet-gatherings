# Unslop review: cards and board

Date: 2026-12-14. A design review of the current mockups, looking for what reads as generic, template or
"AI default", and what to change. Most important first. Nothing here is decided: card layout changes still need
Wade's sign-off.

Looked at:

- `docs/design/direction_A_cookbook.png`: the chosen recipe card (left), plus the old guest card and board corner
- `docs/design/guests_round2.png`: option 1, the cut-out figure, is the chosen guest card
- `docs/design/board_round2_sketch.png`: the room-from-above layout sketch
- For contrast: `docs/card_samples_preview.png` and `docs/board_preview.png` (v0.2)

Method: the unslop skill by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), CC BY 4.0. It is written for
screens, so its rules are translated here to printed cards and a printed board.

## Direction

- **Product.** A competitive board game where friends co-host a dinner party: cook recipes, serve guests who love
  or refuse certain food, score through an evening of courses.
- **Character.** Generous, homely, a little cheeky.
- **World.** A family recipe box and a home kitchen the night of a party: index cards, pencil and fountain-pen notes,
  gouache food on cream paper, plates and place settings.
- **Moments.** The painted food in the arch on every recipe card. The painted guest figure on every guest card. On the
  board, the one painted kitchen and the table. These carry all the colour.
- **Signature.** The host's handwritten note: "your guest", "adores", "please, no", the subtitle under a recipe name.
  Handwriting is the voice of the person running the party, used for those notes and nowhere else.

## Why v0.2 feels flat and boring

Worth saying first, because it explains most of what follows. The v0.2 cards and board are built like an app screen,
not like an object. Each card is a coloured header bar, rounded tinted boxes, small uppercase labels and a placeholder
icon in a box. The board is twelve rounded tiles in twelve colours plus a spreadsheet score grid. That is a dashboard
layout. Every part is equally loud, there is no one thing to look at, and if you swapped the name for another game it
would still fit. Direction A is already much better because it picked a world (the recipe box). The findings below are
mostly about the places where direction A still carries v0.2 habits.

## Findings, most important first

### 1. The chrome is louder than the food

On the direction A recipe card the art should be the one bright thing. Instead it competes with: the red MAIN banner,
the red filled "2" disc, the red recipe subtitle, the red power title, three saturated filled ingredient discs
(mustard, red, orange), and the STOVE stamp. Tomato red is used six times on one card, so nothing leads.

Change:
- Keep one accent colour per card for the one thing that matters most during play. That is probably the point
  value. Everything else goes to the ink ramp: dark brown ink for text, a lighter brown for meta, hairlines for rules.
- The course (Main, Drink, Dessert) does not need a filled colour banner. Write it small in the ink colour, or let the
  edge colour of the card carry it as a thin line. A painted food picture already tells you it is a main.
- The power box (dashed outline, red title) becomes plain text under a hairline. The dashed box reads as "fill in the
  form".

### 2. Ingredient icons are app icons, not cookbook marks

The ingredient tokens are saturated filled circles with white glyphs, the same style as v0.2. They look like emoji
or mobile app badges and are the brightest thing on every card and on the board. They also clash with the line icons
next to them (the flame, the fridge, the jar, the cloche, the green heart, the no-entry sign), which come from a
different, UI-style set.

Change:
- Redraw all ingredient and station marks as one family of small ink drawings, single colour, one line weight,
  like the marks in a printed cookbook's margin. Colour, if any, is a flat wash behind the ink, at low strength.
- The real tokens Wade owns are the colourful thing on the table. The printed mark only needs to be recognisable
  next to them, so check each drawn mark against the matching physical token.
- One icon set across cards, board and the web app.

### 3. The guest figure is a default avatar

The chosen guest card (option 1) depends entirely on the painted figure, and the placeholder is the generic
"person" silhouette used for an empty profile picture: oval head, bob of hair, purple shoulders. If the real paintings
drift toward that shape (front-on, centred, neutral expression, no props), the card will read as a stock user icon.
The lavender background is the other tell. Lavender is the most common AI-default tint, Shelly is lavender in all
three mockups and in v0.2, and the board uses the same lavender for every guest slot.

Change:
- Each guest is painted doing something that tells you their taste: holding a glass, eyeing a dessert tray,
  pushing a plate away. Three-quarter view, cropped by the card edge as option 1 intends, with a clear personality.
  Add that requirement to the art guide when it is rewritten for direction A.
- Give each guest their own background tint drawn from the food palette (tomato, herb, mustard, plum, sky), muted to
  sit on cream paper. Retire lavender as "the guest colour" on the board; a guest slot is a place setting, not a
  coloured box.
- The bottom third of the card is empty above the six favor rings. Move the rings up under the loves and refuses, or
  make the rings part of the picture (a row of plates or glasses at the bottom edge), so the card has no dead band.

### 4. Uppercase tracked labels

The commonest sign of a template, and it survived into direction A: MAIN, STOVE, LOVES, WON'T HAVE, APPETIZERS,
R · S · V · P, all in small capitals with wide letter spacing (2 to 3px in `direction_A_cookbook.dc.html`). v0.2 has
even more: NEEDS IN THE POT, WORTH WHEN COOKED, FAVOR MARKERS, START WITH.

Change: sentence case everywhere at normal spacing. Option 1 already shows how good this is: "adores" and "please,
no" in handwriting have more character than any uppercase label. Do the same on the recipe card ("cook on the stove"
rather than STOVE) and the board.

### 5. Three typefaces, and the default two

The mockups use Fraunces (headings), Caveat (handwriting) and Nunito Sans (rules text). Fraunces with Caveat is the
pairing nearly every generated "cosy recipe" design reaches for, so it reads as nobody's choice. Three families on a
63 by 88 mm card is also one too many.

Change:
- Keep two families: one serif for names and rules, one handwriting for the host's notes (the signature). Rules text
  in the serif at a readable print size is very cookbook; a sans is not needed.
- Choose the handwriting so it looks like one real person's hand, legible at 8pt when printed. Test it printed, not
  on screen.
- Two weights. Names in regular or medium, not bold. "Food worth 4 or 5 points" and "Peanuts" do not need bold;
  their position already makes them the most important text.

### 6. Fake drop shadows and double rings on everything

Every card, board area and token in direction A has a hard offset shadow (`5px 6px 0`) and the circles have a double
ring. On a printed card a shadow is meaningless and it is a current web trend, not a cookbook. It also makes the
mockups look like web pages, which will mislead you when judging them.

Change: no shadows in the print output or the mockups. Outlines are single ink lines. Show mockups as cards photographed
or rendered on a table, if depth is wanted.

### 7. Placeholder boxes are doing the design's job

In v0.2 every art window is an icon in a tinted box, and the board's market, table and guest seats are ghost icons in
dashed boxes. Placeholders train the eye to accept the box as the design. In direction A the old guest card says
"[painted portrait]" and "favor markers go here"; the board sketch has five dashed card outlines.

Change:
- For any mockup Wade judges, use real or stand-in art at the right style, or leave a plain cream space with no label.
- On the printed board, card spaces are drawn the way a kitchen would draw them: a cutting board, a recipe stand,
  a place mat. Not dashed rectangles.

### 8. The board sketch is still a grid of boxes

The idea (one room from above, stations along the walls, guests round a real table, the evening as a row of plates)
is right and is the strongest part of round two. But the sketch still draws every station as a labelled rounded
rectangle with a coloured title and a red action line, on graph paper. If the final board is a painted kitchen with
these boxes laid on top, it will look like v0.2 with a background.

Change:
- Paint the room first and let the stations be the objects: actual stove burners for the stove spaces, oven racks,
  a fridge shelf, bottles on the bar. Text goes on small handwritten labels (the signature) placed next to the
  object, like tape on a shelf in a real kitchen.
- One label style for every station. Today each has a title plus a red action, which doubles the text.
- The evening track: draw the plates promised in the caption, each with its course written on the rim, instead of
  numbered circles and coloured bars.
- Keep the table as the visual centre; it is where the score happens.

### 9. The cost disc reads as a notification badge

The red filled "2" in a ring at the top right of the recipe card is the shape of an unread-messages badge.

Change: write the point value in the recipe-card voice, for example a large serif numeral in ink in the corner like
a page number, or the number on a small price tag drawn in ink. If it keeps the accent colour, it is the only thing on
the card that does.

### 10. The stand-in art has generator tells

The chicken satay art (2024 set) is glossy and over-detailed: wet highlights everywhere, confetti garnish, a
hard edge where the arch cuts it, and it shows dumplings, not satay. The v0.2 beer bottles have invented labels. These
are the things that make art read as AI.

Change:
- When the art guide is rewritten for direction A, keep the gouache rule and add: matte surfaces, fewer highlights,
  a simple garnish, the plate on the card's paper colour so the arch has no hard edge, no labels on bottles.
- Resolve a conflict in the current guide first: `docs/ART_STYLE_GUIDE.md` says "no ink outlines, shapes defined by
  color only", while direction A is described as "paper, ink lines". Decide whether the ink lines belong to the card
  frame only (recommended) or to the art too, and write that down once.

### 11. Small things

- The flavour line in quotes ("Savory peanut chicken…") and the recipe subtitle say the same kind of thing. Keep one.
- The corner meta ("Omnivore · Asia" and two tiny icons) is fine as muted text; make it one line in the ink colour
  and drop the icons unless a rule uses them.
- The v0.2 score track is a spreadsheet. On the new board, run it round the table edge or the board border as a
  pencilled tally.

## What already works, keep it

- The world: a recipe box and a kitchen is specific to this game.
- The arched art window on cream paper.
- Option 1's crop of the guest by the card edge.
- Copy with character: "your guest", "adores", "please, no", "Second Helping", "the evening".
- The board's room-from-above plan and the table as a real table.

## Check before the next round

- Cover the art on a recipe card: is anything else on it still competing for attention? It should not be.
- Swap the game's name for another game's: would the card still fit? If yes, push the handwriting and the drawn marks
  further.
- Print one sheet on the home printer and judge it at arm's length, not on screen.
