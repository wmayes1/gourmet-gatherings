# Playtest notes

What the host's reviews said, set against what the move logs show. Newest first. The raw exports are not kept in the
repo (they carry player names).

## 2026-12-15, game 2: host and 2 practice bots (17 minutes, new bot, new rules)
Scores 79 / 42 / 37. Host: Spirit Weaver, 15 dishes served, 8 of them drinks. Themes: Fusion Scientist, Vintage
Virtuoso, Best in Show. Ratings: fun 4, choices 4, guests 5, clarity 3, pace 3; would play again.
- Best moment: collecting three 5-point dishes for Best in Show.
- "Couldn't tell which were fusion recipes." The card never showed it. Fixed on screen the same day (a Fusion tag);
  the printed card and Figma template still do not show it.
- "At the end of the game, there was very little I was able to do." The log agrees: in rounds 6 and 7 the host
  placed 8 chefs and cooked 4 dishes, all drinks. Round 7 only serves desserts and drinks, the host held no dessert
  he could make, and two of his last four placements fetched ingredients he could no longer use. The bots also ended
  turns idle in round 7.
- "Allow me to see what recipes I've served." Built the same day; made more visible afterwards.
- Balance to watch: themes were 24 of the host's 79 points (30%). 14 of those came from Vintage Virtuoso at +2 per
  beer or wine, which the Spirit Weaver's extra drink each turn feeds directly. The bots scored no theme points.
- The bots now compete for guests (17 and 8 guest points) but lost by a wide margin: they serve 9 dishes to a
  person's 15, ignore themes, and do not use the cookbook search.

## 2026-12-15, game 1: host and 1 practice bot (15 minutes, old random bot, old rules)
Scores 42 / 9. Ratings: fun 3, choices 4, guests 4, clarity 2, pace 4; would play again.
- Best: placing influence cubes on guests.
- "Hard to tell what to focus on. Twins felt impossible. Theme felt very unattainable." "Bot needs to be competing
  for the guests too." All three led to changes that day: bot rewritten, Twins count table-wide, theme points doubled,
  theme progress shown on screen.

## Four AI reviewers, 2026-12-15 (text harness `sim/play.ts`, vs hard bots, rules as of commit b19bf01)

Four reviewers with different briefs (euro strategist, family-weight critic, balance breaker, interaction critic) each played
two full games; an earlier group's nine finished games were also read. Marks: 6.5, 6, 6.5, 6.5 out of 10. Humans won 16 of
19 finished games against hard bots, typically by 15-30 points, with six different strategies.

Agreed by all four:
- The Computer (wild + search, one seat) is the best space every round; bots almost never take it.
- Holding dishes is free, so serving in a course's last round with full information is always right. Round 4 often has no serving.
- Late draws and searches return recipes whose course is over; round 7 has dead placements and is desserts/drinks only.
- Themes are all-or-nothing windfalls (0 or 20+); Side Stacker's 16 decided two games; nobody races for them.
- Lone markers and ties overpay: 7 points for 1-2 markers on an unloved guest; ties pay 5 each.
- Wilfred (refuses desserts) strips every dessert player's lead in round 7.
Agreed by three:
- Printed points do not track cost: Honey-cured Egg Yolk, Sweet Corn Soup, Dip of Hearts, Big Salad (5 pts for 3 cheap
  ingredients, 3-4 guests) vs Lobster Risotto, Vermont Chips & Dip (3 pts for 5), Vichyssoise, Full House Cookie.
- Ice Cream Sorceress with discount and +3 is too efficient and never contested (Almond Ice Cream: 1 staple for 5).
- Pairing drinks (1 alcohol from the Bar itself, 1 point + a chosen marker) are the best cards per action.
Split: Spirit Weaver's second drink never fired for one reviewer in 7 rounds; another won with her. Dish points are flat
across seats (30-33); guests and themes decide games. 3 players is loose, 5 is tight but long and harsh (7/3/0/0/0).

Liked: guest cards, serving order around refusals, course windows, pairing drinks, Market snipes, station scarcity,
Hot from the Oven, Skinny Sous.

Changes proposed more than once: Computer gives wild OR search; search/draws skip closed courses; first place needs 2
markers and ties split; reward serving early; two-tier themes and Side Stacker down to 10-12; narrow Wilfred's refusal;
Sorceress discount or bonus, not both; reprice outlier recipes; leftover ingredients score in round 7; show printed cost
and "you pay" separately; chef choice at 4-5 players.

Expert bot (consensus): value a marker by the change in final 7/3 points, projecting rivals' face-up prepared dishes; plan
all four placements and a set of dishes against the action budget and course deadlines; take single-seat stations and the
Computer first; hold dishes to the last open round unless Hot; serve refused dishes first and skip a dish whose refusals
cost more than its points; hold pairing drinks and Icebreakers for the marker that flips a majority; commit to or drop a
theme by round 3; play the chef; deny only when the move is also useful; never park on a station without cooking.
One reviewer suggested determinised rollouts using the hard bot as the playout policy.

Harness and display notes: discounted cost shown unlabelled; wilds spent without a choice; Weaver "extra drink" offered for
the first drink; searched cards need full details; chained move numbers spill across turns; "End your turn" number moves;
Sous shows as 3/2; theme progress counts served only; a bot's random fallback parks chefs on cooking stations.

### "What would take it from 6.5 to 8?" (same four reviewers, 2026-12-15)
First change: reprice recipes so points follow cost (euro strategist, family critic, balance breaker); guest first place
needs a minimum of markers (interaction critic). Proposed by two or more: split the Computer (wild or search); lone
markers and ties pay less; a reason to serve early or a theme race (first to complete scores full, later half); two-tier
themes; fix round 7 (closed-course cards redrawn; sides open, leftovers, or a "toast" that adds markers); Sorceress +2
or no discount; Side Stacker 10-12.
Missing rather than broken, one mechanism each: progression (serving from a cooking station upgrades a linked gather,
max 3); a round-7 "Toast" space or toast-on-dessert that adds a marker in close races; a once-per-game "Send it back"
token cancelling one rival marker; a refusal where you hold no marker removes one from that guest's leader.
Do not change (all four): guest loves/refusals and markers, course windows. Also named: pairing drinks, Hot from the
Oven, open Market, station scarcity, Skinny Sous, 7 rounds and 4 chefs.

### The four reviewers play each other, 2026-12-15 (4 players, no bots, rules as of commit f54a3c1)
Breaker (Renegade) 71 = 25 dishes + 20 guests + 26 themes; Family (Sous) 52 = 24 + 8 + 16 + 4 twins; Storyteller (Diva)
52 = 29 + 13 + 10; Strategist (Alchemist) 42 = 23 + 19 + 0. Themes: Secret Ingredient, Small Plates, Side Stacker.
Marks rose to 7.5, 7, 7, 7 (from 6.5, 6, 6.5, 6.5).
Verdict on the changes: repricing better (no bargain cards) but themes now decide games and many 1-2 point dishes feed
Small Plates and Side Stacker; Computer split better, perhaps slightly weak now; 2-marker rule better (a 3-3 tie leaving a
2-marker third with nothing stings); dead-card redraw better but cards already in hand still go dead.
Still open, named by three or four: holding dishes is free (the one player who served on time lost both guests she led);
Side Stacker 16 is too big (12 suggested); pairing drinks are the strongest cards; round 7 has dead placements; players
park chefs on cooking stations to block without cooking; printed cost vs "you pay" must both show; a dessert-heavy Market
stalls; Secret Ingredient's star marks nearly every card; no way to discard a dead card from hand.


## Richie's playtest (3 players, reported by Wade 2026-12-19)

| Note | What was done |
| --- | --- |
| Draw attention to ingredient counts going up | The count pops with a gold ring and a "+n" floats up from it |
| Clearer how many chefs are left this round | Four pawns by your name and in the "Your turn" line; placed ones are hollow |
| Clearer that the round has changed and what happens in it | A card across the table at the start of each round and each serving half; "+1" on rounds 3 and 5 of the track |
| Minimise a search to see the board | "Look at the table" in the search; "Back to the cards" in the prompt |
| Tooltips on what stations do, with a switch | "Station tips" button; each station says what it does |
| Tutorial: how stations differ | New chapter "The stations" (give / choose / cook only / both / Cookbook) and a search shown in round 1 |
| Tutorial: let the player make the moves, with commentary | Not done yet |
| Morning unclear, and that nothing is blocked | Round card, prompt and a tutorial stop all say it |
| Needed the second Bar space | Rule change: 2 Bar spaces from 3 players |

Rules confirmed the same day: +1 for food (not drinks, not desserts) served in the first round of its course.


## Two 3-player games on 2026-12-19 (exports read the same day)

Both games were played before that afternoon's play-screen changes were deployed.

**Game A: Wade and two practice bots, 26 minutes, 13 undos.** Totals 28 / 52 / 62 (Wade last).
Wade scored 3 from guests against the bots' 19 and 11: only 4 of his 10 dishes were loved by anyone, and he was
no guest's favourite. Lolly Cooper took 13 of the 24 markers placed. The winner's margin was themes (22 of its 62).
Review: fun 4, choices 4, guests 2, clarity 3, pace 4, length about right, would play again.

**Game B: Wade, a friend and a hard bot, 24 minutes, 3 undos.** Totals 62 / 57 / 45 (Wade first).
Wade won on themes (18) and two pairs of Twins (8) with the lowest dish points at the table. Wilfred Bitterman ended
with no markers from anyone. The hard bot cooked 4 dishes it never served.
Review: fun 4, choices 5, guests 2, clarity 3, pace 3, length about right, would play again. Best moment: serving
two sets of Twins.

| Note | Status |
| --- | --- |
| "Ready to serve" sits too close to what is being prepped | Open: layout question for Wade |
| Ice cream machine contention | Open: one space at every player count; Wade's call |
| More visible display of turns per round | Pawns by the name and in the prompt were added the same day; to be judged in the next game |
| Hard to see everything at once; lost track of the guests | Open: layout question for Wade |
| Chef power pulled against a guest at the table (Dessert Diva with Wilfred) | Noted; nothing changed |
| Something to do with leftover chefs in the last round | Open: a rule idea, needs Wade's decision |
| Rival chefs' ingredient icons not centred | Fixed |
| A way to archive past sessions | Built: Archive on each table, "Archive all finished", an Archived list with "Bring back" |

Guests were marked 2 of 5 in both reviews, the lowest mark each time.
