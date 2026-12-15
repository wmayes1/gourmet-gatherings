# Balance simulation: hard bots, 2026-12-15

4,000 games (1,000 each at 2, 3, 4 and 5 players), every seat a hard bot, chefs dealt at random. Rules as of this
date: Market clears past courses, Twins table-wide, theme points doubled. Re-run with `node sim/hard_bots.ts 1000`.
Bots do not block each other or bluff, so read these as "what the rules reward", not as how people will play.

## Chefs: win rate (a fair share is 50 / 33 / 25 / 20%)
| Chef | 2p | 3p | 4p | 5p | Avg score at 4p |
| --- | --- | --- | --- | --- | --- |
| Spirit Weaver | 68 | 44 | 47 | 38 | 57.7 |
| Dessert Diva | 55 | 46 | 35 | 29 | 55.5 |
| Flavor Renegade | 48 | 32 | 21 | 19 | 51.7 |
| Ice Cream Sorceress | 51 | 29 | 20 | 14 | 50.4 |
| Protein Alchemist | 43 | 27 | 17 | 12 | 49.4 |
| Skinny Sous | 37 | 21 | 11 | 8 | 45.6 |

## Themes: how often a player meets one when it is in play (4 players)
Secret Ingredient 98% · Local Expert 79% · Vintage Virtuoso 75% (any) · Cocktail King 66% (any) · Cultural Purist 43% ·
Match Maker 32% · Side Stacker 21% · Sugar Rush 20% · Global Explorer 17% · Fusion Scientist 7% · Main Maestro 7% ·
Appetizer Blast 6% · Best in Show 2% · Strict Diet 2% · Allergen Free 0.1%.

## Courses: dishes served per player per game (4 players)
Dessert 3.0 · Drink 2.4 · Main 2.4 · Appetizer 1.6 · Side 1.4. The twelve most-served cards are ten desserts and two
1-point beers. Appetizers are the least served food.

## Guests: markers received per game (4 players)
Lolly Cooper 15.0 · Blaise 10.1 · Lazer 9.5 · Shelly 8.7 · Hazel 8.5 · Kimiko 8.3 · Rico 7.9 · Sofia 7.1 · Max 5.8 ·
Herb 4.8 · Alexandra 3.5 · Wilfred 2.6. Alexandra adores 10 of 144 recipes; Wilfred refuses 30; Herb refuses 50.

## Stations: chefs placed per cooking round (4 players)
Fridge 4.0 · Prep 1.9 · Fruit bowl 1.7 · Spice rack 1.7 · Pantry 1.5 · Oven 1.5 · Stove 1.4 · Bar 1.2 · Ice cream 0.55 ·
Fryer 0.4 · Cookbook 0.2.

## Other
- Score per player about 51 at 4 players: dishes 27, guests 15, themes 9, Twins 0.7. Winner about 65, winning by 10.
- Turn order: going first wins 54% at 2 players; the last seat at 5 players wins 17% (fair is 20%). Mild.
- About 12 recipes are cleared from the Market per 4-player game. No cooked dish went unserved.

## Re-run after the Spirit Weaver ruling (same day)
Wade: her extra drink is made when she visits the Bar, not after any chef. Same 4,000 games with that rule.

| Chef | 2p | 3p | 4p | 5p |
| --- | --- | --- | --- | --- |
| Spirit Weaver | 61 | 49 | 44 | 40 |
| Dessert Diva | 58 | 43 | 34 | 30 |
| Flavor Renegade | 48 | 32 | 23 | 17 |
| Ice Cream Sorceress | 52 | 29 | 20 | 12 |
| Protein Alchemist | 43 | 24 | 17 | 13 |
| Skinny Sous | 39 | 22 | 12 | 8 |

She is still on top. At 4 players she serves 13.6 dishes a game against 9 to 12 for the others: one Bar visit gives her
2 alcohol and two drinks, so the Bar pays for itself. Her dish points are average (28.6); the lead is in guests (18.0
against 12.5 to 15.2) and themes (10.6 against 7.9 to 9.3), both of which count dishes rather than their size.
