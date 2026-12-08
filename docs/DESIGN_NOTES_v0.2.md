# Card and board design notes

## Review of the 2024 cards

What works: one course color per card, a big point value, real dish names, a cost strip that reads left to right into the station.

What gets in the way:

1. **Too many signals, most unused in play.** Letters, continent, theme icon, diet, three to five allergen icons, effect icons. Testers said "so many icons."
2. **Three icon styles on one card.** Thin black line icons, pink filled icons, and multi-color badge icons sit side by side.
3. **Effects written as rebuses.** "+1 per [dumplings] you [cloche]" has to be decoded. Words are faster.
4. **Thin type.** The light-weight title and small italic numeral lose contrast on a home printer.
5. **Art floats.** Cut-outs on white at different scales, with no frame, make every card look differently composed.
6. **Guests, chefs and themes look like a different game.** Ribbon banners and glossy portraits against the flat recipe cards.
7. **The table game needs things the old layout has no room for:** a power with its timing, and tags the guests react to.

## The system

Every card in both games follows the same five rules.

1. **Top band names the card type** in a solid color with a white glyph and capitals.
2. **One number that matters** sits in a white disc at top right (recipes) or top left (trick-taking index).
3. **Art always sits in the same rounded window** on a tint of the card's color.
4. **Rules text is in words**, in a cream box, with a small round glyph showing when it happens.
5. **Ingredients are tokens:** a colored disc with a white glyph. Color and shape both carry the meaning.

### Sizes

- Card: 63 x 88 mm (poker). Safe margin 3.5 mm.
- Top band: 11 mm. Art window: 56 mm wide, about 30 mm tall on recipes.
- Ingredient token: 6.2 mm across. Smallest icon: 3.4 mm. Smallest text: 2.1 mm (6 pt).

### Type

- **Lora Bold** for names and numbers. **Inter** for everything else.
- Names are 5.2 mm and shrink to 3.7 mm before wrapping to two lines.

### Color

| Use | Color | Dark | Tint |
| --- | --- | --- | --- |
| Appetizer | `#E8963A` | `#8A4B08` | `#FDF1E3` |
| Main | `#CF524B` | `#7A1712` | `#FBE9E7` |
| Side | `#6FAE5A` | `#2F5E1F` | `#EDF6E9` |
| Dessert | `#4F86DD` | `#123E8C` | `#E8F0FC` |
| Drink | `#8E7CC3` | `#3A2470` | `#EFEBF8` |
| Guest | `#6D4C7D` | | `#F1EAF4` |
| Chef | `#D99A1E` | | `#FBF1DB` |
| Menu theme | `#1F8A8A` | | `#E4F3F3` |
| Ink / paper | `#2B2118` | | `#FBF6EC` |

Ingredients: staple `#E3B21C`, dairy white with a dark glyph, meat `#C9453D`, vegetable `#4C9A4A`, fruit `#D9569A`, spice `#E07A1A`, alcohol `#3A3A3A`, wild `#7E4FB8`.

### Recipe card, top to bottom

1. Course band with glyph and name. Points disc.
2. Name, subtitle.
3. Art window.
4. Tasting line in italics.
5. Power box: timing glyph, power name, "when served", rule in words. Cards with no power give this space to a larger tasting line.
6. Cost row: ingredient tokens, arrow, station block.
7. Footer: diet glyph and word, cuisine, allergen glyphs at right.

Removed from the 2024 card: letters, continent icons, theme icon, the "Ingredients / Effects" labels.

### Guest card

Name band, portrait window, a green LOVES panel, a red WON'T HAVE panel (omitted when empty), and a dashed area sized for six 8 mm cubes.

### Chef and menu theme cards

Same skeleton. Chef: ability in words, starting ingredients as tokens. Theme: points in a disc, condition in a sentence.

### Dinner Party (trick-taking) card

Trick-taking cards are read fanned in the hand, so everything needed to choose a card is in the left 13 mm:

- rank, suit glyph, then the required ingredients stacked as tokens.
- The rank and suit repeat upside down at bottom right.
- The body repeats the requirement as a row and shows the star value.

Appetizer is yellow in this game to keep the four suits far apart.

## Icons

48 glyphs on a 24x24 grid in `icons/`, drawn in `reference/icons.py`. Groups: ingredients (8), stations (11), courses (5), allergens (8), diets (4), timing (3), reactions and marks (9).

## Board

22 x 17 in, drawn in `reference/board.py`.

Changes from the 2024 board:

1. **The Table is on the board.** Seven poker-sized seats, with seats 5 to 7 marked for the player counts that use them.
2. **Stations are tiles in a grid,** each with a glyph, its action shown as tokens, and its chef spaces. The same glyphs appear on the recipe cards' station block.
3. **Seven rounds, with the course bands directly under the round numbers.**
4. **The market holds five poker cards and the deck,** with a legend and a four-step serving reminder under it.
5. **A 0–59 score grid** replaces the separate scoring sheet.
6. **The fold lines fall in the gaps between areas,** so the four-page tiled print does not cut through a station or a seat.

Chef spaces are 0.62 in across. Check that against your pawns before printing the large version.
