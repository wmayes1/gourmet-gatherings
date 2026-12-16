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

## Chef and theme experiments (2026-12-15, hard bots, scratch copy of the engine; nothing here is in the rules yet)

Win share per chef, 1,200 games per row, 3 / 4 players (an even share is 33% / 25%).

| Change | Weaver | Diva | Sous |
|---|---|---|---|
| Today | 49 / 44 | 45 / 35 | 21 / 12 |
| Weaver 1: extra alcohol at the Bar only | 37 / 36 | | |
| Weaver 2: second drink at the Bar only | 37 / 30 | | |
| Weaver 3: 1 free alcohol each round, nothing at the Bar | 41 / 37 | | |
| Weaver 4: second drink once per round, no extra alcohol | 37 / 30 (same as 2) | | |
| Diva: desserts cost 1 less staple only | | 31 / 20 | |
| Diva: desserts cost 1 less dairy only | | 35 / 26 | |
| Diva: both discounts, one dessert per round | | 38 / 29 | |
| Sous: any full station, once per round | | | 27 / 17 |
| Sous: twice per round, same four stations | | | 22 / 11 |
| Sous: gains a wild when he squeezes in | | | 39 / 21 |
| Sous: any full station + starts with meat and fruit too | | | 35 / 25 |

Package (Sous any station + 5 starting ingredients, Diva dairy only), win share at 2 / 3 / 4 / 5 players:
- with Weaver 1: Weaver 55/38/38/31, Sous 56/39/26/23, Diva 49/33/23/17, Renegade 49/33/25/22, Sorceress 50/32/20/16, Alchemist 41/24/18/11.
- with Weaver 2: Weaver 56/35/30/22, Sous 57/41/28/25, Diva 50/37/25/19, Renegade 49/33/27/24, Sorceress 48/30/20/18, Alchemist 41/25/21/12.

Theme counts reached when the theme is in play (share of players, 2 to 5 players pooled): appetizers 3+ 28%, 4+ 8%; mains 4+ 20%,
5+ 6%; sides 3+ 23%; desserts 5+ 21%; fusions 3+ 21%, 4+ 6%, none 42%; 5-point dishes 2+ 14%, 3+ 2%; same diet 4+ 15%, 5+ 3%;
no-allergen dishes 3+ 11%, 5+ 0%; same continent 5+ 73%, 6+ 43%, 7+ 20%; continents 4+ 83%, 5+ 17%; same ingredient 5+ 98%,
7+ 52%, 8+ 29%.

Strategies, 2,000 four-player games, one bot of each kind at the table (win share, total, dish points, guests, themes, dishes served):
- usual hard bot 30%, 52.9, 27.4, 15.6, 9.1, 10.5 dishes
- biggest dishes first 18%, 48.7, 27.9, 12.9, 7.2, 9.8 dishes
- most dishes 30%, 53.0, 27.5, 15.3, 9.4, 12.8 dishes (4.5 of them drinks)
- even spread across courses 22%, 50.6, 26.9, 14.5, 8.4, 10.9 dishes
Every style serves about 3 desserts and about 1.6 appetizers.

## After the changes of 2026-12-15 (in the rules now)
Weaver second drink only; Diva 1 less dairy; Sous any full station + meat and fruit at the start; resized and new themes.
Win share at 2 / 3 / 4 / 5 players (1,200 games each): Sous 59/45/28/25, Renegade 56/36/28/22, Weaver 51/34/30/22,
Diva 50/31/26/21, Sorceress 43/28/18/17, Alchemist 43/25/18/14.
Themes met when in play: Appetizer Blast 30%, Main Maestro 25%, Side Stacker 22%, Sugar Rush 19%, Fusion Scientist 23%,
Cultural Purist 34%, Best in Show 16%, Strict Diet 16%, Allergen Free 14%, Local Expert 18%, Global Explorer 18%,
Secret Ingredient 18%, Match Maker 34%, Full Service 25%, Happy Hour 19%, Small Plates 26%, Station Master 19%.
Per-dish themes: Vintage Virtuoso averages 3.3 points a player, Cocktail King 2.3.

## With the Alchemist and Sorceress changes (2026-12-15, in the rules now)
Alchemist takes 2 of either at the Refrigerator; Sorceress's ice cream recipes cost 1 less dairy.
Win share at 2 / 3 / 4 / 5 players (1,200 games each): Sous 54/40/27/22, Alchemist 51/32/26/20, Sorceress 50/35/26/22,
Weaver 47/35/26/20, Renegade 52/29/22/18, Diva 45/30/23/17.

Show Stopper candidates (powerless, 4-5 points, 5 ingredients) and the guests who adore them, of 12 guests (average recipe: 2.1):
Lamb and Labneh Dumpling 5, Jambalaya Kimbap 4, Breakfast Dumpling 3, Pumpkin Veloute 3, Big Salad 3, Gumbo 3, Muffuletta Pinwheels 2.
