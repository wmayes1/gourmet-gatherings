# Gourmet Gatherings — Design Bible and Prototype Guide

Dec 7, 2026 · @Wade

## Where the game stands

Gourmet Gatherings is a 2–5 player, roughly 60-minute worker-placement game at Wingspan weight. The rules, cards, board and icons for version 0.2 exist as printable files, and none of it has been played by people yet.

Players are co-hosts of one dinner party. They share a kitchen, a table and a guest list, and compete to be each guest's favorite chef. Everything in this document describes version 0.2, written in November 2026.

|  | Status |
| --- | --- |
| **Decided** | Competitive first, co-op later on the same table. Seven rounds. Guests react to every dish as it is served. Favorite chef scores 7 and 3 per guest. |
| **Built** | 12-page rulebook. Print sheets for 144 recipes, 12 guests, 6 chefs and 20 menu themes. A 22 x 17 in board. 48 icons. A simulator. A brief for building the card builder. |
| **Simulated** | More than 150,000 bot games. Cooking for the guests beats cooking for printed points in 73% of games, and guests supply about 40% of all points. |
| **Not done** | No human playtest of 0.2. Art for 2 of 144 recipes. 12 of 36 guests converted. No card backs. Menu theme thresholds not retuned for seven rounds. Play time unmeasured. |

The trick-taking spin-off, Dinner Party, has a card design and a place in the card builder but no rules work yet. It has its own section near the end.

## What changed since 2024

The 2024 game worked mechanically but gave no reason to replay it. The diagnosis was that the dinner party was missing from the game: all play happened in the kitchen, guests were an end-game tally, and points tracked ingredient cost so closely that every choice was worth about the same.

| Area | 2024 | Version 0.2 | Why |
| --- | --- | --- | --- |
| Guests | Scored from a card at the end | Seated at setup. Each reacts to every dish as it is served | Makes card attributes matter on every turn |
| Serving | Automatic, no decision | Loved dishes earn favor markers. Refused dishes lose them | Gives the same dish a different value at every table |
| Winning | Printed points plus bonuses | Printed points plus favorite chef per guest | Creates rivalry without attacks |
| Length | Morning and 10 rounds, 70–150 minutes | Morning and 7 rounds, target 60 minutes | The designer's July 2024 note to cut rounds 3, 6 and 9 |
| Recipe powers | 57 of 144 cards, shown as icon puzzles | 94 of 144 cards, written in words | Testers asked for more combos and fewer icons |
| New powers |  | Icebreaker, Second Helping, Crowd-Pleaser, Hot from the Oven. Pairing reworked | Each one acts on the table |
| Chefs | Six abilities, one dominant | Five of six rebalanced | As written, one chef won 40% of four-player simulated games |
| Search | A choice of three options | Draw 3, swap one with your hand | Testers found it too complicated |
| Themes | Scored each round | Three revealed, scored at the end by everyone who qualifies | Already agreed in 2024 testing |
| Card face | Ten attributes, three icon styles | Only what guests and themes react to, one icon set | "So many icons" |
| Board | Kitchen only | Kitchen, Table with seven guest seats, Evening track, market, score grid | The table had to be on the board |
| Removed |  | Letters, continent icons, per-card theme icon, "visit with guests" | Unused in play |

## Components

A full copy is one board, 182 cards and 367 pieces.

| Component | Count | Size | Notes |
| --- | --- | --- | --- |
| Game board | 1 | 22 x 17 in | Kitchen, Table, Evening track, market, score grid |
| Recipe cards | 144 | 63 x 88 mm | 32 appetizers, 33 mains, 17 sides, 30 desserts, 32 drinks |
| Guest cards | 12 | 63 x 88 mm | 36 planned |
| Chef cards | 6 | 63 x 88 mm |  |
| Menu Theme cards | 20 | 63 x 88 mm |  |
| Ingredient tokens | 240 | 18 mm discs | 30 each of staple, dairy, meat, vegetable, fruit, spice, alcohol, wild |
| Chef tokens | 25 | Pawns, about 15 mm base | 5 colors x 5: four workers and one score marker |
| Favor markers | 100 | 8 mm cubes | 5 colors x 20 |
| Round marker | 1 |  |  |
| First player token | 1 |  |  |

The ingredient supply is not meant to run out. If a pile empties, use anything as a stand-in.

## The board

The board is 22 x 17 in and has five areas: the Kitchen, the Table, the Evening track, the Recipe Market and the score grid.

&#91;image: The 22 x 17 in board: Kitchen top left, Table top right, Evening track across the middle, Recipe Market and score grid below\]

### Kitchen stations

A chef placed on a station takes its action. Each space holds one chef.

| Station | Spaces at 2–3 players | Spaces at 4–5 players | Action |
| --- | --- | --- | --- |
| Pantry | 1 | 2 | Take 2 staples |
| Refrigerator | 3 | 5 | Take 1 meat or 1 dairy |
| Fruit Bowl | 2 | 2 | Take 1 fruit |
| Spice Rack | 1 | 2 | Take 1 spice |
| Prep Station | 2 | 3 | Take 1 vegetable, then you may prepare 1 Prep recipe |
| Bar | 1 (2 at 3 players) | 2 | Take 1 alcohol, then you may prepare 1 Bar recipe |
| Stove | 2 | 2 | Prepare 1 Stove recipe |
| Oven | 2 | 2 | Prepare 1 Oven recipe |
| Deep Fryer | 1 | 1 | Prepare 1 Fryer recipe |
| Ice Cream Maker | 1 | 1 | Prepare 1 Ice Cream recipe |
| Computer | 1 | 1 | Take 1 wild ingredient, or Search (not both; Wade, 2026-12-15) |

That is 17 spaces for up to 12 chefs at three players, and 23 spaces for up to 20 chefs at five.

### The other areas

- **The Table** has seven card-sized seats. Seat players plus two guests: seats 1–4 at two players, up to seat 7 at five.
- **The Evening** track shows Morning and rounds 1–7, with the course that may be served printed under each round.
- **The Recipe Market** holds five face-up recipes and the deck. Under it are an ingredient legend and a four-step serving reminder.
- **The score grid** runs 0–59. A player who passes 59 goes round again.

### Dimensions

- Drawn in units of 0.01 in, so the artwork is 2200 x 1700 units.
- Chef spaces are 0.62 in across. Card slots are 2.5 x 3.5 in.
- The four-page home print is scaled to 96%, giving a 21.1 x 16.3 in board. At that scale a poker card overhangs its slot by about 1 mm on each side, which is harmless.
- The seams of the four-page print fall in the gaps between areas, so no station or seat is cut in half.

## Rules

The player with the most points after round 7 wins. Points come from dishes served, from being a guest's favorite chef, and from menu themes.

### Setup

1. Put the board in the middle and the ingredient tokens beside it.
2. Shuffle the recipes. Deal 3 to each player as a secret hand. Turn 5 face up in the Recipe Market.
3. Shuffle the guests. Deal players plus two face up into the seats. Read each aloud.
4. Reveal 3 Menu Theme cards.
5. Deal each player 2 chef cards. They keep one and take its starting ingredients.
6. Each player takes 5 chef tokens and 20 favor markers in one color. One chef token goes on 0 of the score grid.
7. Put the round marker on Morning. Whoever cooked a meal most recently takes the first player token.

For a first game, skip chef abilities. Everyone starts with 1 staple, 1 dairy and 1 vegetable.

### The Morning

In turn order, each player places all four chefs one after another and takes each action.

- Spaces are unlimited in the Morning.
- The Computer is closed.
- Recipes may be prepared from the hand but not from the Market.

Everyone takes their chefs back. The first player token does not move.

### A round

1. **Cooking phase.** Starting with the first player and going clockwise, each player places one chef on an empty space and takes its action. Continue until everyone has placed four chefs.
2. **Serving phase**, from round 3. In turn order, each player serves any number of their prepared dishes whose course is open.
3. **Reset.** Chefs return home. The first player token passes left. The round marker advances.

### The three actions

**Gather.** Take the ingredients the station shows. There is no holding limit. A wild counts as any one ingredient.

**Prepare.**

1. Choose a recipe from your hand or the Market that needs this station.
2. Pay its ingredients to the supply.
3. Put it face up in your Prepared area.
4. If it came from your hand, draw 1 from the deck. If it came from the Market, refill the Market.
5. Use its *when prepared* power, if it has one.

**Search.** Draw 3 recipes. You may swap one with a card from your hand. Put the three you did not keep on the bottom of the deck.

### What can be served when

| Rounds | Courses open |
| --- | --- |
| Morning, 1, 2 | None |
| 3, 4 | Appetizers, drinks |
| 5, 6 | Mains, sides, drinks |
| 7 | Desserts, drinks |

A prepared dish scores nothing until it is served. A dish still prepared when its course closes is wasted.

### Serving a dish

1. Announce it. Read the name and tasting line aloud and move it to your Served area.
2. Score its printed points.
3. Check it against every guest. A guest who loves it takes one of your favor markers. A guest who won't have it hands back one of your markers from their card, if you have one there. Won't-have overrides love.
4. Use its *when served* power, if it has one.

You only ever lose your own markers. You are never forced to serve.

### End of the night

After round 7, score each guest by counting each chef's markers on that card.

| On this guest you have | Points |
| --- | --- |
| The most markers | 7 |
| The second most | 3 |
| A tie for the most | 5 each, and nobody scores second |
| A tie for second | 1 each |
| No markers | 0 |

Then every player scores each revealed Menu Theme they meet, and 2 points for each Twin whose partner they also served. The highest total wins. Ties go to the fewest leftover ingredients, then to the most dishes served. The winner reads their menu aloud.

## Interactions and rulings

These are the rulings the rulebook implies but does not all spell out. A digital version needs every one of them. Where a ruling is my call and not yet the designer's, it is marked *proposed*.

### Order of events

1. Within your serving turn you choose the order of your dishes.
2. For one dish the order is fixed: score points, all guests react, then the power.
3. A *when prepared* power happens after the dish is paid for and placed.
4. Turn order is clockwise from the first player in both phases. The token passes left at Reset, and not after the Morning.

### Guests

- **Loves and won't have on the same dish.** Won't-have wins. The guest gives no marker and takes one back if you have one there. Example: Alexandra and a pescatarian dish with shellfish.
- **Won't have with no marker of yours.** Nothing happens. There are no negative points.
- **A guest can hold any number of markers** from any number of chefs.
- **"Loved"** means the guest took a marker for that dish. A guest who would love a dish but refuses it has not loved it.

### Powers

- **Pairing** needs a guest who loved a different dish you served earlier in this same serving turn. The drink itself never counts. With no such guest it does nothing. If that guest later took the marker back, they still count. *Proposed.*
- **Second Helping** chooses among guests who loved this dish. With none, it does nothing.
- **Icebreaker** may target any guest where you have no marker after the reactions, including one who just took yours back. *Proposed.*
- **Crowd-Pleaser** counts guests who loved the dish, after won't-haves.
- **Hot from the Oven** needs the dish prepared in this round's Cooking phase. A Morning dish never qualifies.
- **Quick** lets you prepare a second recipe that needs the same station, from hand or Market, paid for as usual. Its own power also happens, so Quick can chain into Quick.
- **Spare Ingredients** gives one of the seven ingredients, not a wild. *Proposed.*
- **Shaken** is a normal Search, taken during the Serving phase.
- **Twins** count when both cards were served by anyone at the table: each twin scores for whoever served it (Wade, 2026-12-15; before, both had to be your own).

### Stations and cards

- At the Bar and Prep Station you take the ingredient first and may spend it on the recipe you prepare there. Preparing is optional.
- **Trial rules, Wade 2026-12-16.** A Search (Computer or Shaken) draws 5 recipes; swap any number of them with cards in your hand, and the rest go to the bottom of the deck. An appetizer served in round 3, or a main or side served in round 5 (the first round its course is open), scores 1 more point; drinks and desserts never do. Side Stacker is 12 points (was 16). Each chef may serve at most one drink per round, so a pile of held Pairing drinks can no longer be poured onto one guest in a single turn; Happy Hour is 4 drinks (was 5) to match.
- The Bar has two spaces from 3 players up, one at 2 players (Wade, 2026-12-19, after Richie's 3-player playtest: "definitely felt the need for the second bar spot").
- An appetizer served in round 3, or a main or side served in round 5 (the first round its course is open), scores 1 more point; drinks and desserts never do. Confirmed by Wade 2026-12-19 (it was a trial rule from 2026-12-16).
- At the Computer you choose one: the wild ingredient or a Search (Wade, 2026-12-15; it gave both, and every reviewer took it every round).
- A recipe that can no longer be cooked and served tonight is never dealt into a hand or shown in a Search: it is discarded and the next card is taken (Wade, 2026-12-15).
- A guest's favourite chef needs at least 2 markers. If the most anyone has on a guest is 1, that chef scores the second-place 3 (1 each if tied) and nobody else scores (Wade, 2026-12-15).
- You must place a chef if any space is empty. There are always more spaces than chefs.
- A hand is always three cards. Preparing from hand draws one. Search swaps one.
- The Market refills at once. A recipe whose course can no longer be served is discarded from the Market at the start of the next round, and one turned up after its course is over is discarded and replaced at once (Wade, 2026-12-15). Searched cards go to the bottom of the deck, so the deck never needs a reshuffle in a seven-round game.
- Ingredients left at the end are worth nothing except as the first tiebreak.

### Chefs

- **Dessert Diva's** discount is 1 dairy (Wade, 2026-12-15; it was 1 staple and 1 dairy, which won 35% of 4-player simulations). It applies every time she prepares a dessert, including through Quick.
- **Flavor Renegade** swaps one spice for one meat or one vegetable, any number of times per recipe.
- **Spirit Weaver** takes 1 alcohol at the Bar like anyone else. When her chef is at the Bar she may prepare a second drink there, paid for as usual (Wade, 2026-12-15: the extra alcohol was removed; with both she won 44% of 4-player simulations).
- **Protein Alchemist** takes 2 of whichever he chooses at the Refrigerator, meat or dairy (Wade, 2026-12-15; it was meat only, and only 50 of 144 recipes use meat).
- **Ice Cream Sorceress** scores her 3 points when the dish is served, not when prepared. Her Ice Cream Maker recipes also cost 1 less dairy (Wade, 2026-12-15).
- **Skinny Sous** may place a chef on any full station once per round, cooking stations, the Bar, the Prep Station and the Computer included (Wade, 2026-12-15; it was the four ingredient stations only, which were rarely full). He starts with meat and fruit as well.

## Card content

### Recipe powers

94 of the 144 recipes have a power. The other 50 show a larger tasting line.

| Power | When | Text | Cards | Found on |
| --- | --- | --- | --- | --- |
| Spare Ingredients | Prepared | Take 1 ingredient of your choice | 9 | Appetizers, desserts, one side |
| Quick | Prepared | You may prepare another recipe at this station | 4 | Appetizers, a main, a side |
| Shaken | Served | Search for a recipe | 16 | Cocktails |
| Pairing | Served | Add 1 marker to a guest who loved another dish you served this round | 15 | Wine and beer |
| Icebreaker | Served | Place 1 marker on a guest where you have none | 10 | Appetizers |
| Second Helping | Served | One guest who loves this takes 2 markers, not 1 | 8 | Mains, desserts |
| Crowd-Pleaser | Served | If 2 or more guests love this, +2 points | 10 | Sides |
| Hot from the Oven | Served | +2 points if you prepared this dish this round | 12 | Oven mains and desserts |
| Twins | End of night | +2 points if its twin was served by anyone at the table | 10 | Five named pairs |

### Chefs

Win rates are from four-player simulated games, where an even share is 25%.

| Chef | Ability | Starts with | Win rate |
| --- | --- | --- | --- |
| Dessert Diva | Desserts cost 1 less dairy | 3 staple, 2 dairy | 26% |
| Flavor Renegade | May spend spice in place of meat or vegetables | Staple, vegetable, meat, 4 spice | 28% |
| Spirit Weaver | At the Bar, may prepare a second drink | 2 fruit, spice, alcohol | 30% |
| Protein Alchemist | When taking meat or dairy at the Refrigerator, take 2 | Staple, 2 meat, spice | 26% |
| Ice Cream Sorceress | Ice Cream Maker recipes cost 1 less dairy; +3 points for each one served | Staple, fruit, 2 dairy | 24% |
| Skinny Sous | Once per round, may place a chef on a station that is full | Staple, dairy, vegetable, meat, fruit | 28% |

Starting ingredients were read off the 2024 card images and were not in the simulation. Skinny Sous's are a guess.

### Guests

The count after each rule is how many of the 144 recipes it matches.

| Guest | Loves | Cards | Won't have | Cards |
| --- | --- | --- | --- | --- |
| Lolly Cooper | Desserts | 30 |  |  |
| Wilfred Bitterman | Any side, and vegetarian or vegan appetizers | 27 | Desserts | 30 |
| Rico Tapas | Appetizers | 32 |  |  |
| Max Merriweather | Cocktails | 17 |  |  |
| Kimiko Nakamura | Asian dishes, not fusions | 20 |  |  |
| Sofia Rodriguez | Fusion dishes | 19 |  |  |
| Lazer Buffington | Mains with meat | 29 | Vegan appetizers, mains and sides | 13 |
| Herb Zelenchukova | Vegetarian or vegan appetizers, mains and sides | 29 | Any dish with meat | 50 |
| Blaise Delgado | Appetizers, mains and sides with spice | 31 |  |  |
| Shelly Carver | Food worth 4 or 5 points | 27 | Peanuts | 2 |
| Alexandra Cameron | Pescatarian dishes and anything with fish | 21 | Shellfish | 11 |
| Hazel Baum | Food with fruit | 37 | Tree nuts | 19 |

### Menu themes

All twenty are carried over from 2024 with their original wording. Their points were doubled on 2026-12-15 (Wade: themes felt distant; in simulation they were about 7% of a score). Six of them score attributes that are no longer printed on the recipe card.

| Theme | Served dishes include | Points | Still works? |
| --- | --- | --- | --- |
| Appetizer Blast | 3 appetizers | 10 | Yes |
| Side Stacker | 3 sides | 12 | Yes |
| Main Maestro | 4 mains | 10 | Yes |
| Sugar Rush | 5 desserts | 10 | Yes |
| Cocktail King | Each cocktail | +2 each | Yes |
| Vintage Virtuoso | Each beer or wine | +2 each | Yes |
| Redemption Round | All recipes under 2 points | 10 | Unclear wording |
| Best in Show | 2 appetizers, sides or mains worth 5 | 10 | Yes |
| Fusion Scientist | 3 fusions | 12 | Yes |
| Cultural Purist | No fusions | 12 | Yes |
| Strict Diet | 4 appetizers, sides or mains of one diet | 10 | Yes |
| Allergen Free | 3 appetizers, sides or mains with no allergens | 12 | Yes |
| Match Maker | Each pair of Twins you served a card of, once both are on the table | +8 each | Yes |
| Secret Ingredient | 8 with the same ingredient | 10 | Yes |
| Local Expert | 7 from one continent | 10 | Needs the cuisine tag |
| Global Explorer | 5 from different continents | 10 | Needs the cuisine tag |
| Trend Setter | 5 of the same theme | 10 | No. Theme icon removed |
| Eclectic Eccentric | 8 of different themes | 5 | No. Theme icon removed |
| Letter Bomb | 5 different letters | 5 | No. Letters removed |
| Alliteration Ally | 5 of the same letter | 5 | No. Letters removed |
| Full Service | A dish worth 2 or more points in every course, drinks included | 10 | New 2026-12-15 |
| Happy Hour | 4 drinks | 10 | New 2026-12-15 |
| Small Plates | 9 dishes worth 2 points or fewer | 10 | New 2026-12-15 |
| Station Master | A dish from all 6 cooking stations | 10 | New 2026-12-15 |

Thresholds were resized for seven rounds on 2026-12-15 (Wade), aiming for each to be met by roughly one player in five when it is in play; simulated rates are in `docs/BALANCE_SIM.md`.

A seven-round game serves about 9 dishes per player in simulation, so thresholds of 5 of one kind are much harder than they were at ten rounds.

## How to compose and balance a card

A recipe's printed points should sit one below its ingredient count, and its value to the table should come from who loves it. All numbers here are from the 144-card database and the simulator.

### The cost curve

**A one-rule repricing was tried and undone on 2026-12-15 (Wade).** Points = ingredients, minus 1 with a power, minus 1 if four or more guests love it, changed 71 cards and removed the bargains the reviewers exploited, but it also flattened the deck (4-5 point cards fell from 27 to 15) and took away the variety Wade wants. The printed points are the originals again; the outliers the reviewers named will be looked at one by one.

| Ingredients | Cards | Average points | Range |
| --- | --- | --- | --- |
| 1 | 15 | 1.0 | 1 |
| 2 | 22 | 1.5 | 1–2 |
| 3 | 74 | 2.4 | 1–5 |
| 4 | 23 | 3.6 | 2–5 |
| 5 | 10 | 4.2 | 3–5 |

- 67 cards score one point below their cost and 52 score equal to it. 13 score two below, and 12 score above.
- Half the deck costs exactly three ingredients. New cards at four and five ingredients would widen the choices most.
- 92 cards are worth 1 or 2 points. Only 27 are worth 4 or 5.

### What an action is worth

- A player gets 4 Morning actions and 28 round actions.
- Bots served about 9 dishes for about 21 printed points, so one action is worth roughly 0.65 points.
- One ingredient costs about one action. Preparing costs one more.
- A four-player table hands out up to 60 favorite-chef points over about 50 markers, so an average marker is worth a little over 1 point. The marker that takes a lead is worth 4 or more, and one that changes nothing is worth 0.

### Pricing a power

| Power | Rough value | Printed points should be |
| --- | --- | --- |
| None | 0 | Equal to cost, or cost minus 1 if many guests love it |
| Spare Ingredients | 0.7, one action | Cost minus 1 |
| Quick | 0.7, one action | Cost minus 1 |
| Shaken | Under 0.5 | Cost minus 1 on a drink |
| Pairing | 1 marker, used about two times in three | Cost on a 1-ingredient drink |
| Icebreaker | 1 marker, nearly always | Cost minus 1 |
| Second Helping | 1 marker when anyone loves it | Cost minus 1 or 2 |
| Crowd-Pleaser | +2 points, hit 58% of the time | Cost minus 1 |
| Hot from the Oven | +2 points, hit every time by bots | Cost minus 1 or 2 |
| Twins | +2 each, only with both | Cost minus 1 |

In simulation the powers together add about 2 points per player and place about 8 of the 50 markers. They are safe and mild. A stronger power should cost a point.

### Courses and stations

| Course | Cards | Rounds open | Average cost | Average points |
| --- | --- | --- | --- | --- |
| Appetizer | 32 | 2 | 3.3 | 2.6 |
| Main | 33 | 2 | 3.7 | 3.2 |
| Side | 17 | 2, shared with mains | 2.8 | 2.2 |
| Dessert | 30 | 1 | 3.0 | 2.4 |
| Drink | 32 | 5 | 1.9 | 1.5 |

- Dessert has 30 cards and one round to serve them. That round is the tightest in the game, by design.
- Stations by recipe count: Stove 43, Oven 37, Bar 32, Ice Cream Maker 12, Fryer 11, Prep 9. The Stove and Oven have two spaces each, so keep new recipes away from them unless that pressure is wanted.
- Ingredient demand across the deck: staple 88, dairy 70, vegetable 60, meat 59, fruit 53, spice 49, alcohol 44. Meat and dairy share the Refrigerator, which makes it the most contested ingredient station.

### Designing a guest

- **Loves** should match 19 to 32 recipes, which is 13% to 22% of the deck. Kimiko at 37 collected nearly twice the average guest's markers and was narrowed to 20.
- **Won't have** should match 10 to 30 recipes. Peanuts match only 2, so Shelly's rule almost never fires. Milk, wheat and egg match 51 to 62 each, which is too many for a won't-have. That is why Silvio is not in the set.
- **Write rules from what is printed on the card:** course, points, ingredients, diet, cuisine, fusion, allergens, drink type.
- **Pair opposites.** Lolly loves desserts and Wilfred refuses them. Herb refuses meat and Lazer loves it. Opposed guests force a choice.
- **Check in the simulator.** A guest should average 5 to 8 markers in a four-player game and be ignored in under 10% of games.

### Checklist for a new recipe

1. Pick the course and station. Check the station is not already overloaded.
2. Set the ingredients from the real dish. Three is typical. Four or five are needed more.
3. Set points to cost minus 1.
4. Count which guests love it and which refuse it. Loved by nobody is a dead card. Loved by four or more is too easy.
5. Add a power only if it suits the dish. If it does, check the pricing table.
6. Fill in diet, cuisine, fusion and allergens truthfully. Guests and themes read them.
7. Write a tasting line a player would enjoy reading aloud.
8. Add the row to the CSV, re-render, and run the simulator if several cards changed.

### Targets to hold

| Measure | Target | Version 0.2 in simulation |
| --- | --- | --- |
| Guest share of all points | 30–40% | 39–42%, expected lower with people |
| Win rate of guest-aware play against points-only play | 60–75% | 73% |
| Guests with markers from two or more chefs | Over 80% | 90% |
| Average winning margin | Under 8 points | 5–7 |
| Any chef's four-player win rate | 20–30% | 19–32% |
| Wins by starting seat | 20–30% | 22–29% |

## Visual style guide

Every card in both games follows the same five rules, so a new card type can be designed without new decisions.

1. A solid top band names the card type with a white glyph and capitals.
2. The one number that matters sits in a white disc.
3. Art always sits in the same rounded window on a tint of the card's color.
4. Rules text is in words, in a cream box, with a round glyph showing when it happens.
5. Ingredients are tokens: a colored disc with a white glyph. Color and shape both carry the meaning.

&#91;image: One sheet of sample cards: three recipes, two guests, a chef, a menu theme and two Dinner Party cards\]

### Sizes

| Element | Size |
| --- | --- |
| Card | 63 x 88 mm, poker |
| Safe margin | 3.5 mm |
| Top band | 11 mm |
| Art window | 56 mm wide, about 30 mm tall on recipes |
| Ingredient token on a card | 6.2 mm |
| Smallest icon | 3.4 mm |
| Smallest text | 2.1 mm, about 6 pt |

### Type

- **Lora Bold** for names and numbers.
- **Inter** for everything else, at weights 400 to 700.
- Names are 5.2 mm and shrink to 3.7 mm before wrapping to two lines.
- Labels are capitals with wide letter spacing. Tasting lines are italic.

### Color

| Use | Color | Dark | Tint |
| --- | --- | --- | --- |
| Appetizer | `#E8963A` | `#8A4B08` | `#FDF1E3` |
| Main | `#CF524B` | `#7A1712` | `#FBE9E7` |
| Side | `#6FAE5A` | `#2F5E1F` | `#EDF6E9` |
| Dessert | `#4F86DD` | `#123E8C` | `#E8F0FC` |
| Drink | `#8E7CC3` | `#3A2470` | `#EFEBF8` |
| Guest | `#6D4C7D` |  | `#F1EAF4` |
| Chef | `#D99A1E` |  | `#FBF1DB` |
| Menu theme | `#1F8A8A` |  | `#E4F3F3` |
| Loves / won't have | `#3F7A3C` / `#B8372A` |  |  |
| Ink / paper / rule lines | `#2B2118` / `#FBF6EC` / `#D8C9AE` |  |  |

| Ingredient | Color | Glyph |
| --- | --- | --- |
| Staple | `#E3B21C` | Wheat ear |
| Dairy | White, dark glyph | Milk bottle |
| Meat | `#C9453D` | Drumstick |
| Vegetable | `#4C9A4A` | Carrot |
| Fruit | `#D9569A` | Apple |
| Spice | `#E07A1A` | Chili |
| Alcohol | `#3A3A3A` | Wine glass |
| Wild | `#7E4FB8` | Four-point sparkle |

### Card anatomy

**Recipe**, top to bottom: course band and points disc; name and subtitle; art window; tasting line; power box with timing glyph; cost row of tokens leading to the station block; footer with diet, cuisine and allergen glyphs.

**Guest:** name band; portrait window; green LOVES panel; red WON'T HAVE panel, left out when empty; dashed area sized for six 8 mm cubes.

**Chef:** name band; portrait; ability in words; starting ingredients as tokens.

**Menu theme:** band; name; art; points disc beside the condition.

**Dinner Party card:** rank, suit glyph and required ingredients stacked down the left 13 mm, so the card reads in a fanned hand. Rank and suit repeat upside down at bottom right. Appetizer is yellow in this game to keep four suits far apart.

### Icons

48 glyphs, drawn as code on a 24 x 24 grid in a single color.

| Group | Icons |
| --- | --- |
| Ingredients | staple, dairy, meat, veg, fruit, spice, alcohol, wild |
| Stations | stove, oven, fryer, icecream, prep, bar, computer, pantry, fridge, fruitbowl, spicerack |
| Courses | appetizer, main, side, dessert, drink |
| Allergens | peanut, treenut, egg, soy, fish, shellfish, milk, wheat |
| Diets | vegan, vegetarian, pescatarian, omnivore |
| Timing | prepared, served, endnight |
| Marks | loves, wont, chef, search, theme, star, marker, pot, firstplayer |

Rules for a new icon: filled shapes, no stroke thinner than 1.6 units, recognisable at 3 mm, and never the only thing that distinguishes two items.

### Board

The board uses the same palette, fonts and icons. Stations are tiles with a colored header, the action shown as tokens and a few words, and round chef spaces. Spaces used only at four or more players have a dashed outline and "4+".

## Art style guide

All art is gouache illustration on warm cream paper, and every image is generated with the same reference picture attached. The 2024 art mixed semi-photographic bottles, outlined dumplings, watercolor themes and glossy 3D chefs, which is why it read as five artists.

### What is locked

| Setting | Value |
| --- | --- |
| Medium | Gouache, soft visible brush texture, flat shapes with a little shading, no ink outlines |
| Background | Plain warm cream, `#FBF6EC`, no scenery |
| Camera, food | About 45 degrees above the table |
| Camera, people | Head and shoulders, three-quarter view |
| Light | Soft daylight from the upper left, one small soft shadow |
| Framing | Subject centred, filling about two thirds of the frame |
| Shape | Landscape 3:2, cropped to the art window |
| Text | None. No labels, letters or logos |
| Vessels | Appetizers and mains on a plain round white plate. Sides in a shallow bowl. Desserts on a small plate. Drinks in the right glass or bottle, no label |

### Process

1. Make three anchor images: one main, one drink, one dessert. Regenerate until they belong together.
2. Generate one course at a time, attaching the matching anchor to every request.
3. Lay the whole course out on a contact sheet and regenerate anything that stands out.
4. Crop every image to 3:2 with the subject centred. Apply any color correction to all or none.
5. Save each under the filename in the CSV's `art` column.

Use one generator and one sitting per deck. Styles drift between tools and between days.

### Prompts

Master style block, used at the start of every prompt:

```text
Gouache illustration on warm cream paper (#FBF6EC), visible soft brush texture, flat shapes with a little shading, muted natural palette with one bright accent, soft even daylight from the upper left, a small soft shadow under the subject, plain empty background, no text, no letters, no labels, no logos, no borders, no hands, no people.
```

Recipe card, with the anchor attached:

```text
Match the attached image exactly in medium, brush texture, palette, lighting, camera angle, background color and how much of the frame the subject fills. Change only the subject. [master style block] Subject: a single serving of {name} ({subtitle}), {vessel}. Made with {ingredients}. Seen from a three-quarter angle, about 45 degrees above the table. Centred, filling about two thirds of the frame. Landscape 3:2.
```

Guest or chef portrait:

```text
[master style block, with "no people" replaced by "one person only"] Subject: head-and-shoulders portrait of {name}, {role}. {one-line description}. Three-quarter view facing slightly left, friendly expression, simple clothing in two colors, centred. Show their taste with one small prop, not with text. Landscape 3:2.
```

A ready prompt for each of the 144 recipes, 12 guests and 6 chefs is already generated. Prompts for theme cards, card backs and fixes for images that will not match are in the full guide. Guests and chefs should stay invented people.

## Where every asset lives

Everything is in one folder, delivered in this chat as `gourmet_gatherings_kit_v2.zip`. Paths below are inside that folder.

### Starting a fresh session

A new chat or a new Claude Code session cannot see the workspace these files were built in. That workspace belongs to this conversation only. The zip is the portable copy, so nothing below refers to a path outside it.

**Do this once**

1. Download `gourmet_gatherings_kit_v2.zip` from this chat.
2. Unzip it somewhere permanent on your computer. It makes one folder named `kit`. Rename it if you like.
3. Copy the master spreadsheet, *Gourmet Gatherings - Database.xlsx*, into `kit/data/`. It is not in the zip. The simulator and the data export need it. The card renderer does not.
4. Optional but recommended: run `git init` in the folder and commit, so every later change is tracked.

**Then, in Claude Code**

1. Open a terminal in the `kit` folder and start Claude Code there. The folder you start in is the one it can read.
2. Paste the hand-off prompt below.

**Or, in a new chat**

1. Attach the zip and the spreadsheet to your first message.
2. Paste the hand-off prompt below.

**Hand-off prompt**

```text
This folder is the working kit for my board game Gourmet Gatherings and its trick-taking spin-off Dinner Party. You have not seen it before and you have no access to the session that made it.

Read these first, in this order:
1. HANDOFF.md
2. docs/DESIGN_BIBLE.md
3. README.md

All paths in those files are relative to this folder. Do not assume any other path exists. If a file they mention is missing, tell me which one and stop.

Then run: cd reference && python3 render.py samples
If that fails, tell me what is missing (Python 3, Chrome or Chromium, the Lora and Inter fonts) before changing anything.

My task for you today: <say what you want here>
```

**What a fresh session needs installed**

| Need | For | If missing |
| --- | --- | --- |
| Python 3 | Everything | Nothing runs |
| Google Chrome or Chromium | Turning cards and the board into PDFs | SVGs are still written; PDFs fail |
| Lora and Inter fonts, free from Google Fonts | Card and board text | Text falls back to another font and may overflow |
| `openpyxl` Python package | The simulator and `export_data.py` | `pip install openpyxl` |

**How the paths work**

- Every script in `reference/` finds the kit from its own location. The folder can live anywhere and be called anything.
- Scripts read `data/` and `art/` and write to `out/`.
- The simulator scripts take the spreadsheet's path as their one argument, for example `python3 sim/run_headline.py "data/Gourmet Gatherings - Database.xlsx"`.
- `sim/export_data.py` takes the spreadsheet path and the output folder: `python3 sim/export_data.py "data/Gourmet Gatherings - Database.xlsx" data`.

**This document**

A fresh session may not be able to open this page. A Markdown copy travels in the kit as `docs/DESIGN_BIBLE.md`. If you edit this page later, export it to Markdown again and replace that file.

### To read

| Path | What it is |
| --- | --- |
| `HANDOFF.md` | What a fresh session must read and check before doing anything |
| `docs/DESIGN_BIBLE.md` | This document as Markdown |
| `README.md` | What to print and how to rebuild |
| `docs/Gourmet_Gatherings_Rulebook_v0.2.pdf` | The 12-page player rulebook with six teaching scenarios |
| `DESIGN_NOTES.md` | Card and board design system |
| `ART_STYLE_GUIDE.md` | Full art guide with every prompt |
| `CLAUDE_CODE_BRIEF.md` | Specification for the card builder |

### To print

| Path | Pages | Contents |
| --- | --- | --- |
| `out/print_recipes.pdf` | 16 | 144 recipe cards, 9 per page |
| `out/print_guests.pdf` | 2 | 12 guest cards |
| `out/print_chefs_and_themes.pdf` | 3 | 6 chefs and 20 menu themes |
| `out/print_tokens.pdf` | 2 | 240 ingredient tokens, 18 mm |
| `out/board_tiled_letter.pdf` | 4 | Board in four letter pages at 96% |
| `out/board_22x17.pdf` | 1 | Board at full size for a print shop |
| `out/print_dinner_party_sample.pdf` | 2 | 12 sample trick-taking cards |
| `out/card_samples.pdf` | 1 | One of each card type |

### Source data

| Path | Rows | Contents |
| --- | --- | --- |
| `data/recipes.csv` | 144 | Name, course, points, station, seven ingredient counts, diet, cuisine, fusion, allergens, power, twin, tasting line, real ingredient list, art filename |
| `data/guests.csv` | 12 | Loves and won't-have in words and as machine-readable rules |
| `data/chefs.csv` | 6 | Ability and starting ingredients |
| `data/themes.csv` | 20 | Condition and points |
| `data/powers.csv` | 9 | Key, name, timing, text |
| `data/dinner_party.sample.csv` | 12 | Two real cards and ten placeholders |

### Art and icons

| Path | Contents |
| --- | --- |
| `icons/*.svg` | 48 icons, single color |
| `out/icon_sheet.png` | All icons with their names |
| `art/recipes/` | Two sample images cropped from the 2024 cards. Everything else is a placeholder |
| `art/guests/`, `art/chefs/`, `art/themes/`, `art/dinner_party/` | Empty. Drop images here under the CSV's `art` filename |
| `out/prompts_recipes.csv`, `prompts_guests.csv`, `prompts_chefs.csv` | One image prompt per card |
| `out/board.svg` | The board as an editable vector file |
| `out/svg/` | One SVG of each sample card |

### Code

| Path | What it does |
| --- | --- |
| `reference/render.py` | Draws every card type and lays out the print sheets |
| `reference/icons.py` | Defines the icons and writes `icons/` |
| `reference/board.py` | Draws the board and writes both board PDFs |
| `reference/tokens.py` | Writes the token sheet |
| `reference/prompts.py` | Writes the art prompts |
| `sim/sim.py`, `sim/sim2.py` | The game simulator, with powers and chefs |
| `sim/run_headline.py`, `sim/run_table_tuning.py` | The runs behind the numbers in this document |
| `sim/export_data.py` | Rebuilds `data/*.csv` from the spreadsheet |
| `docs/rulebook_build.py` | Rebuilds the rulebook PDF |

Rebuild all print files with `cd reference && python3 icons.py && python3 render.py all && python3 board.py && python3 tokens.py && python3 prompts.py`. It needs Python 3, Chrome or Chromium, and the Lora and Inter fonts.

### Originals, not in the kit

- The master spreadsheet, *Gourmet Gatherings - Database.xlsx*, and *Guest Database.xlsx* with all 36 guests. The simulator reads the first one directly.
- The 2024 files: instruction manual, playtesting notes, brainstorming, parts sourcing, the slide decks for the board and cards, and the two zip folders of print-ready PDFs and card decks.
- *Dinner Party Database - recipes.csv*, the real 60-card trick-taking deck. It was never uploaded here.
- The earlier one-page *Table Test v0.1* doc, now superseded by the rulebook.

## Building the physical prototype

A complete four-player copy is 27 printed letter pages plus pawns and cubes. Every print file is ready now.

### Materials

| Item | Quantity | Notes |
| --- | --- | --- |
| Card stock, US Letter, 80–110 lb cover | 23 sheets | 21 for cards, 2 for tokens |
| Paper or card for the board | 4 sheets | Or one 22 x 17 in print from a shop |
| Foam board or chipboard, about 22 x 17 in | 1 | To mount the board |
| Pawns in 5 colors | 25 | Five per color |
| 8 mm cubes in 5 colors | 100 | Twenty per color |
| Paper trimmer or steel rule and knife | 1 | A trimmer is far faster for 182 cards |
| Glue stick or spray mount, clear tape |  | For the board |
| Optional: card sleeves, 63.5 x 88 mm | 182 | Lets you print on plain paper and slide a playing card behind each |
| Optional: corner rounder, 3 mm | 1 |  |

The pawns, cubes and ingredient tokens are simple shapes and are good candidates for 3D printing. If you print the tokens, make them 18–20 mm and stick the paper faces on, or print in eight filament colors and skip the faces.

### Printing

1. Print at **actual size, 100%**. Turn off "fit to page". Cards are exactly 63 x 88 mm only at 100%.
2. Print one page first and measure a card before printing the rest.
3. Cards are laid out edge to edge. Cut along the hairlines, which run into the margins so they stay visible.
4. Cards have no backs yet. For a playtest that is fine if the stock is opaque. Otherwise sleeve them.

### Assembly

- [ ] Print and cut 144 recipes (16 pages)
- [ ] Print and cut 12 guests (2 pages)
- [ ] Print and cut 6 chefs and 20 menu themes (3 pages)
- [ ] Print and cut 240 ingredient tokens (2 pages), or substitute any eight kinds of counter
- [ ] Print the four board pages, trim each to the picture edge, tape from the back, and mount
- [ ] Check a pawn fits a chef space (0.6 in at the home-print scale)
- [ ] Gather 4 pawns, 1 score pawn and 20 cubes per player
- [ ] Pick a round marker and a first player token
- [ ] Print the rulebook, or at least pages 6–8 and 11

### For the first playtest

- Play four players without chef abilities.
- Remove the four Menu Themes that no longer work: Trend Setter, Eclectic Eccentric, Letter Bomb and Alliteration Ally.
- Time each round. Note every rules question that comes up, and every time someone checks a card against a guest and is surprised.

## Building the digital prototype

There are two digital prototypes worth building, and they answer different questions. Build the first one now and the second only after a few human playtests.

|  | Virtual tabletop | Rules-enforced app |
| --- | --- | --- |
| What it is | The board and cards as images on a shared virtual table. Players move pieces by hand | A program that knows the rules, offers legal moves and scores the game |
| Answers | Is it fun? Where do people get confused? | Is it balanced? Can it be played solo, online or against bots? |
| Needs | Card images, board image, token images | Everything in this section |
| Effort | An afternoon once the images are exported | A real software project |
| Rules changes | Free. Just tell the players | Each one is a code change |

### Route 1: virtual tabletop

Any virtual tabletop that accepts custom card sheets will do. Check the platform's current image size limits before exporting.

- **Cards:** one image sheet per deck in a grid, plus one back image. The card builder brief asks for this export. Until it exists, the SVG for each card can be rendered to PNG from `reference/render.py`.
- **Board:** `out/board.svg` or a PNG of `out/board_22x17.pdf`.
- **Pieces:** the platform's stock pawns and cubes in five colors, and eight counter types for ingredients.
- **Setup script:** none needed. Save one table state with the decks shuffled and the supply laid out.

### Route 2: rules-enforced app

The Python simulator in `sim/` is a working rules engine for most of the game and is the reference to port from. It runs with no interface.

&#91;embedded content: game flow · 6 phases, 1 loop\]

The phase loop is the engine's state machine. Serving is skipped in rounds 1 and 2, and scoring follows the Reset of round 7.

**Data model.** Load the same CSVs the card builder uses.

| Entity | Fields |
| --- | --- |
| Recipe | id, name, course, points, station, cost by ingredient, diet, cuisine, fusion, allergens, power, twin |
| Guest | id, name, loves rule, won't-have rule |
| Chef | id, name, ability key, starting ingredients |
| Theme | id, name, condition, points |
| Station | key, action, spaces at 2–3 players, spaces at 4–5 players |

**Game state.** Everything needed to save, load and replay a game.

```text
game:    round (0 = Morning, 1-7), phase, first_player, active_player, rng_seed
shared:  deck[], market[5], guests[n+2], themes[3], station_occupancy{station: [player]}
guest:   markers{player: count}
player:  chef, hand[3], prepared[{recipe, round_prepared}], served[], inventory{ingredient: count},
         chefs_left (0-4), score, sous_used_this_round, loved_this_round[guest]
log:     every action in order
```

**Actions.** The engine exposes two pure functions: `legal_actions(state)` and `apply(state, action)`.

| Action | Parameters | Legal when |
| --- | --- | --- |
| Place chef | station, ingredient choice, recipe to prepare | Cooking phase, a space is free or Skinny Sous applies, any recipe named is affordable and matches the station |
| Extra prepare | recipe | Right after a Quick recipe, or a drink for Spirit Weaver |
| Search choice | card to keep, card to give up | After the Computer or a Shaken drink |
| Serve | prepared recipe | Serving phase, your turn, course open |
| Choose guest | guest | A power asks for a target: Pairing, Icebreaker, Second Helping |
| Choose ingredient | ingredient | Spare Ingredients |
| End serving |  | Serving phase, your turn |

**Resolution order for one served dish:** move the card, add points, apply each guest's reaction in seat order, then the power, then record which guests loved it this round. The rulings in the Interactions section are the test cases.

**Powers and chefs as hooks.** Give each power and chef ability a key and attach small functions to named moments: on gather, on cost, on prepare, on serve, on space check, end of night. Adding a power is then a new row in `powers.csv` and one function.

**Guest rules.** Parse the `loves_rule` and `wont_rule` columns with the small grammar in the card builder brief. Do not hard-code guests.

### What the simulator does not do yet

Port these before trusting a digital version as the rules.

- Starting ingredients from chef cards.
- Menu Theme and Twins scoring.
- The printed Search rule. The simulator swaps automatically.
- Spare Ingredients as a choice of ingredient. The simulator gives a wild.
- Choosing which dishes to hold back. Bots serve everything at once.
- Hidden hands. The simulator has no notion of what a player can see.

### Build order

1. Port the engine and make it replay simulator games move for move.
2. Add the missing rules above, each with a test taken from the rulings.
3. Hot-seat play on one screen: board, your hand, the table, legal moves highlighted.
4. Bots, reusing the simulator's "guest-aware" and "points-only" players.
5. Saved games and a move log, so a playtest can be reviewed afterwards.
6. Online play, only if the game has earned it.

For the interface, reuse the card renderer's SVG output and the board SVG directly so the digital and printed games look the same.

## Dinner Party, the trick-taking game

Dinner Party has a card design and a slot in the card builder, and its rules are where the 2025 design history left them. No rules work has been done on it in this project.

### The game as last played

- 60 recipe cards: four course suits (appetizer, side, main, dessert), ranks 1–15. Each card needs some of five ingredients (grain, vegetable, meat, dairy, spice) and has a star value.
- 2–4 players, 13 cards each.
- There is a shared pot of ingredient tokens. On your turn outside a trick you either add one ingredient to the pot or lead a card whose ingredients are in the pot.
- Players follow suit. The highest on-suit card whose ingredients are in the pot wins. The winner takes the cards and the ingredients their card needed.
- At the end, each player cooks any captured cards they can pay for and scores their stars, plus 4 for a dish in all four courses.

### What the playtest showed

- In a four-player test, the leader won 12 of 13 tricks. The leader chooses the moment the pot suits their own card, so followers rarely can win.
- Low cards were stronger than high cards because they were easier to lead.
- Scoring happens only at the end and is an optimisation puzzle, so players cannot see who is winning.
- Friends who like trick-takers said the pot is a unique mechanic that "has something there".

### Rules still undecided

1. Must a player follow suit with a card that cannot win for lack of ingredients?
2. Does everyone always play a card in every trick?
3. Is the pot frozen during a trick?

### The direction to test first

Two changes aim at the two problems. Neither has been tested.

- **Followers may play a card into the pot as an ingredient** in place of following. That gives later seats a way to change what can win, which attacks the leader advantage.
- **Cook each won dish at once and score it on the table.** That makes the score visible during play and removes the end-game puzzle.

### What it needs

- [ ] The real 60-card file, *Dinner Party Database - recipes.csv*, dropped into `data/`
- [ ] Decisions on the three open rules
- [ ] A simulator with one card per player per trick enforced. The 2025 simulation results were not reliable
- [ ] A one-page rules sheet and a playtest

The card layout is done: rank, suit and required ingredients run down the left edge so a fanned hand is readable. Twelve sample cards are in `out/print_dinner_party_sample.pdf`.

## Open questions and the playtest plan

The biggest unknown is whether the table makes the game fun for people. Everything else is tuning.

### Decisions for the designer

| Question | Options | My lean |
| --- | --- | --- |
| Three rulings marked *proposed* in Interactions | Accept or change | Accept |
| Protein Alchemist's ability | New "take 2 meat", or the 2024 "prepare any number of meat dishes" | New one. A 2024 tester called the old one exploitable |
| Four themes that score removed attributes | Cut, or reprint letters and theme icons | Cut |
| Two themes that need continents | Keep, since cuisine is printed as a word | Keep |
| Seven-round theme thresholds | Lower "5 of a kind" to 4, or leave | Lower after one playtest |
| Shelly's peanut rule, matching 2 cards | Add peanut dishes, or change her won't-have | Change it |
| Hot from the Oven at +2 | Keep, or drop to +1 | Keep until people have played it |
| Age on the box | 8+ or 10+ | 10+ |
| Working title | Gourmet Gatherings, or something else | Open |

### Known risks

- **Serving may still feel automatic.** Bots served every dish the moment its course opened. If people do the same, add a reason to wait or to hurry.
- **Powers may be too mild to notice.** Planning around them gained bots only 53% to 47%.
- **Skinny Sous** wins 29% of five-player simulated games against an even 20%.
- **Guests are a third of the planned set.** Twelve guests give 924 possible tables of six, but the same faces recur.
- **Art.** 142 recipes, 12 guests, 6 chefs and 20 themes have none.
- **Naming.** Some recipe names, a theme and a guest reference existing films, books or people. A publisher will want those cleared or changed.

### Playtest plan

- [ ] Test 1: four players, no chef abilities, themes trimmed to sixteen. Measure time per round and the guest share of each score
- [ ] Test 2: add chef abilities. Watch for a runaway chef
- [ ] Test 3: three players, then five. Watch Skinny Sous and the Oven in round 7
- [ ] After three tests: retune theme thresholds, Hot from the Oven and the 7 and 3 scoring
- [ ] Convert the remaining 24 guests
- [ ] Generate the art, one course at a time
- [ ] Build the card builder from the brief
- [ ] Draft the co-op mode on the same table

### What to record at every playtest

- Minutes per round and total.
- Each player's score split into dishes, powers, guests and themes.
- Markers on each guest at the end.
- Every rules question asked.
- Every moment someone groaned, cheered or changed their plan because of a guest.
