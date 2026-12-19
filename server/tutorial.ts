// The guided tour ("How to play"). It plays one fixed practice evening with the real rules engine and stops at chosen
// moments. Each stop is a picture of the real play screen plus a note pointing at one part of it. Nothing is stored.
import { botAction } from './engine/bot.ts';
import { legalActions, setup, step, viewFor } from './engine/engine.ts';
import { matches } from './engine/guestRules.ts';
import { guestPoints, themeFits, themeProgress } from './engine/scoring.ts';
import type { Action, GameData, GameEvent, State } from './engine/types.ts';

export const TUTORIAL_SEED = 2026;
const ME = 0;
const SEATS = [
  { seat: 0, name: 'You', bot: false, picture: null, me: true },
  { seat: 1, name: 'Rival chef', bot: true, picture: null, me: false },
];
type Feed = { n: number; at: string; seat: number | null; events: GameEvent[] }[];
// `text` is lightly marked up for the screen: a blank line starts a new paragraph, a line starting "- " is a list item,
// and **two stars** make a word bold. `card` puts one recipe up large to point at its parts (targets under .tour-card);
// `info` opens that card's small print; `tuck` slides your counter away so the whole kitchen can be seen.
export type TutorialStep = { title: string; text: string; target: string | null; chapter: string; table: ReturnType<typeof shape>; card?: string; info?: boolean; tuck?: boolean };
type Extra = { table?: ReturnType<typeof shape>; card?: string; info?: boolean; tuck?: boolean };

/** What the play screen needs for one state, as seen from seat 0. */
export function shape(state: State, data: GameData, feed: Feed, n: number) {
  const visible = new Set<string>([...state.market, ...state.players[ME].hand,
    ...state.players.flatMap((p) => [...p.prepared.map((d) => d.id), ...p.served.map((d) => d.id)])]);
  const reactions: Record<string, { loves: string[]; wont: string[]; themes: { id: string; breaks?: boolean }[] }> = {};
  for (const id of visible) {
    const r = data.recipes[id];
    const wont = state.guests.filter((g) => matches(data.guests[g].wontRule, r));
    reactions[id] = { wont, loves: state.guests.filter((g) => !wont.includes(g) && matches(data.guests[g].lovesRule, r)), themes: themeFits(state, data, ME, r) };
  }
  return {
    id: 'tutorial', name: 'How to play', status: state.phase === 'over' ? 'finished' : 'playing', chefs: true, n, isHost: false, mySeat: ME, reviewed: true,
    seats: SEATS, view: viewFor(state, ME), reactions, feed: feed.slice(-40), themeProgress: themeProgress(state, data, ME),
    legal: legalActions(state, data).filter((a) => a.seat === ME),
    guestPoints: Object.fromEntries(state.guests.map((g) => [g, guestPoints(state.favor[g])])),
  };
}

export function buildTutorial(data: GameData): TutorialStep[] {
  let a = TUTORIAL_SEED;
  const rand = () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296);
  let s = setup(data, { players: 2, seed: TUTORIAL_SEED, chefs: true, firstPlayer: ME });
  const feed: Feed = [];
  let n = 0;
  const steps: TutorialStep[] = [];
  const snap = () => shape(s, data, feed, n);
  const say = (chapter: string, title: string, text: string, target: string | null, extra: Extra = {}) => steps.push({ chapter, title, text, target, ...extra, table: extra.table ?? snap() });
  const play = (action: Action) => { const out = step(s, action, data); s = out.state; n++; feed.push({ n, at: '', seat: action.seat, events: out.events }); return out.events; };
  const next = () => { const seat = legalActions(s, data)[0]?.seat; return seat === undefined ? null : botAction(s, data, seat, rand); };
  /** Play on (both seats) until it is my move and `when` holds. Returns the move I am about to make. */
  const until = (when: (mine: Action) => boolean): Action | null => {
    for (let guard = 0; guard < 3000 && s.phase !== 'over'; guard++) {
      const act = next(); if (!act) return null;
      if (act.seat === ME && when(act)) return act;
      play(act);
    }
    return null;
  };
  const me = () => s.players[ME];
  const rname = (id: string) => data.recipes[id].name;
  const tokenName: Record<string, string> = { staple: 'staple', dairy: 'dairy', meat: 'meat', veg: 'vegetable', fruit: 'fruit', spice: 'spice', alcohol: 'alcohol' };
  const courseName: Record<string, string> = { appetizer: 'Appetizer', main: 'Main', side: 'Side', dessert: 'Dessert', drink: 'Drink' };
  const courseWhen: Record<string, string> = { appetizer: 'rounds 3 and 4', main: 'rounds 5 and 6', side: 'rounds 5 and 6', dessert: 'round 7', drink: 'any round from 3 on' };
  const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
  const stationName: Record<string, string> = { pantry: 'Pantry', fridge: 'Refrigerator', fruitbowl: 'Fruit bowl', spicerack: 'Spice rack', prep: 'Prep station', bar: 'Bar', stove: 'Stove', oven: 'Oven', fryer: 'Deep fryer', icecream: 'Ice cream maker', computer: 'Cookbook' };

  // ---- 1. the goal: where points come from ----
  until((x) => x.type === 'chooseChef');
  const chefPick = next()!; play(chefPick); // keep one chef so the room is visible
  until((x) => x.type === 'place');
  const chef = data.chefs[me().chef!];
  say('The goal', 'Welcome to the dinner party', 'You and the other chefs are co-hosting one dinner party.\n\nOver a **Morning** and **seven rounds** you gather ingredients, cook dishes and serve them.\n\nWhoever ends the night with the most points wins.', null);
  say('The goal', 'Points come from three places', '- **Recipes**: the dishes you serve.\n- **Guests**: being a guest\'s favourite chef.\n- **Themes**: meeting tonight\'s goals.\n\nThe next stops take them one at a time.', null);

  // One recipe from the hand, held up large: one with an ability, and the one most guests and themes react to.
  const first0 = snap();
  const weight = (id: string) => (data.recipes[id].power ? 10 : 0) + first0.reactions[id].loves.length + first0.reactions[id].wont.length + first0.reactions[id].themes.length;
  const show = [...me().hand].sort((x, y) => weight(y) - weight(x))[0];
  const sr = data.recipes[show];
  const price = list(Object.entries(sr.cost).filter(([, k]) => k > 0).map(([k, q]) => `${q} ${tokenName[k]}`));
  say('The goal', 'Recipes: reading a card', `This is **${sr.name}**, one of the recipes in your hand. The coloured top tells you:\n\n- **Course** (${courseName[sr.course]}): when it may be served, here ${courseWhen[sr.course]}.\n- **Station** (${stationName[sr.station]}): where a chef must stand to cook it.\n- **Points** (the number): what it scores when you serve it, here ${sr.points}.`, '.tour-card .gc-top', { card: show });
  say('The goal', 'Recipes: what it costs', `The tokens along the bottom are the price: **${price}**.\n\n- You pay when you **cook** the dish, not when you serve it.\n- A wild can stand in for any one ingredient.`, '.tour-card .gc-foot', { card: show });
  say('The goal', 'Recipes: ability and badges', `${sr.power ? 'The band under the picture is this card\'s **ability**, with when it happens: when prepared, when served, or at the end of the night. Not every recipe has one.' : 'Some recipes have an **ability** in a band under the picture, with when it happens. This one has none.'}\n\nThe small badges count reactions at tonight's table:\n\n- **♥** guests who love it\n- **✕** guests who won't have it\n- **★** themes it counts toward`, '.tour-card .gc-body', { card: show });
  say('The goal', 'Recipes: the small print', 'Hover over any card (on a touch screen it is always shown) for the details behind the badges:\n\n- **Which** guests and themes react.\n- Its **diet**, **origin** and **allergens**, which some themes ask about.', '.tour-card .gc-info', { card: show, info: true });
  say('The goal', 'Guests: be their favourite', 'Each guest\'s card says what they **love** and what they **won\'t have**.\n\n- Serve a dish a guest loves: they take one of your markers.\n- Serve one they won\'t have: they hand one back.\n\nAt the end of the night, on each guest:\n\n- **Most markers: 7 points.** You are their favourite chef. It takes at least 2 markers.\n- **Second most: 3 points.** A lone marker only earns this.', '.dining');
  say('The goal', 'Themes: tonight\'s goals', 'Three themes are dealt each night.\n\n- Meet a theme by the end of the night and you score **its points**.\n- Each one shows how far along you are and which of your dishes count.', '.menu-cards');

  // ---- 2. the room ----
  say('The room', 'The evening', 'The night runs left to right:\n\n- **Morning**: stock up.\n- **Rounds 1 and 2**: prep.\n- **Rounds 3 and 4**: appetizers.\n- **Rounds 5 and 6**: mains and sides.\n- **Round 7**: dessert.\n\nA dish can only be served during its own course. **Drinks** go out in any round from 3 on, but only one drink per chef each round.\n\n**Early bonus:** food served in the first round of its course (appetizers in round 3, mains and sides in round 5) scores 1 extra point.', '.evening2');
  say('The room', 'The kitchen', 'Your four chefs go to work here each round.\n\n- **Ingredients**: the refrigerator, pantry, spice rack and fruit bowl.\n- **Cooking**: the stove, oven, deep fryer, ice cream maker, prep station and bar.\n- **The cookbook**: a wild ingredient, or a search for better recipes.\n\nEach station only has room for a few chefs, shown by the circles. The next chapter goes through them.', '.kitchen2', { tuck: true });
  say('The room', 'The recipe box', 'Five recipes **anyone** may cook, plus the deck.\n\n- When one is taken, a new one is dealt.\n- Once a course is over, its recipes are cleared out.\n- You are never dealt a recipe that can no longer be served.', '.box');
  say('The room', 'Your hand', 'Recipes **only you** can cook.\n\n**Your hand is always three cards.**\n\n- Cook one from your hand and you draw a replacement straight away.\n- A search at the Cookbook never adds cards: each recipe you keep takes the place of one you give up.', '.hand');
  say('The room', 'Your counter', `- **Your chef** tonight is the ${chef.name}: "${chef.ability}"\n- **Your ingredients** are below.\n- **Your score** is at the top right of this panel.`, '.counter .mine');
  say('The room', 'The other chefs', 'Everyone else is listed here with their chef, their ingredients, what they have cooked and their score.\n\nYou can open what they have served.', '.rail .rival');

  say('The stations', 'Stations that give ingredients', '- **Pantry**: 2 staples in one visit.\n- **Fruit bowl**: 1 fruit.\n- **Spice rack**: 1 spice.\n\nOne chef, one visit, and you take what the station gives.', '.st-pantry', { tuck: true });
  say('The stations', 'The Refrigerator: you choose', 'The Refrigerator holds **meat** and **dairy**. One visit gets you one of them: tap the one you want.\n\nIt has the most room of any station.', '.st-fridge', { tuck: true });
  say('The stations', 'Stations that only cook', 'The **Stove**, **Oven**, **Deep fryer** and **Ice cream maker** give nothing.\n\nA chef there prepares one recipe that is cooked at that station, paid for with ingredients you already hold.\n\nThe fryer and the ice cream maker have a single space each.', '.st-stove', { tuck: true });
  say('The stations', 'Two that do both', '- **Prep station**: take 1 vegetable.\n- **Bar**: take 1 alcohol.\n\nThen you may prepare a recipe made there, and you can spend what you just picked up.\n\nEvery drink is made at the Bar, so its spaces go quickly.', '.st-bar', { tuck: true });
  say('The stations', 'The Cookbook', 'One chef per round may go to the Cookbook. Choose **one**:\n\n- **A wild ingredient**, which stands in for any other.\n- **A search**: look at five recipes from the deck and swap any of them with cards in your hand. Your hand stays at three.\n\nIt is closed in the Morning.', '.st-computer', { tuck: true });

  // ---- 3. the morning ----
  // A plain stocking-up move makes the clearest first example: the Pantry, if it is free.
  const first = legalActions(s, data).find((x) => x.seat === ME && x.type === 'place' && x.station === 'pantry') ?? next()!;
  say('The morning', 'The Morning is different', 'The Morning happens once, before round 1.\n\n- Everyone places all four chefs to stock up.\n- **No station is ever full**: any number of chefs may share one, so nobody can be blocked.\n- Nothing is served.\n\nFrom round 1 on, each station only has the spaces drawn on it.', '.kitchen2', { tuck: true });
  say('The morning', 'Your turn: place a chef', 'You place your chefs one at a time, taking turns with the others.\n\n- The stations you may use **glow**.\n- The pawns by your name show how many chefs you still have to place.\n\nIn the real game you click a station; here, press Next and watch.', '.say');
  if (first.type === 'place') {
    const ev = play(first);
    const took = ev.filter((e) => e.type === 'took').map((e) => `${e.n} ${e.token}${e.n === 1 ? '' : 's'}`).join(' and ');
    say('The morning', `You went to the ${stationName[first.station]}`, `Your chef pawn now stands on the ${stationName[first.station]}${took ? ` and you took **${took}**` : ''}.\n\nThe ingredient shows up on your counter. What you gather now pays for the dishes you cook later.`, `.st-${first.station}`);
    say('The morning', 'Your ingredients', 'Staples, dairy, meat, vegetables, fruit, spice and alcohol. The star is a **wild**, which stands in for any one of them.\n\nLeftovers are worth nothing at the end, so gather with a dish in mind.', '.larder');
  }

  // ---- 4. cooking ----
  // A look inside the Cookbook: a search, shown and then closed without swapping.
  until((x) => x.type === 'place' && s.phase === 'cooking');
  const look = legalActions(s, data).find((x) => x.seat === ME && x.type === 'place' && x.station === 'computer' && x.noTake);
  if (look) {
    play(look);
    if (s.ctx?.choice?.kind === 'search') {
      say('Cooking', 'A search at the Cookbook', 'You sent a chef to the Cookbook and chose to search. Five recipes come off the deck.\n\n- Tap one to **keep**, then the card in your hand to **give up**.\n- Swap as many as you like, then press Done.\n- The rest go to the bottom of the deck.\n\nA search only swaps: you still hold three cards afterwards.\n\n"Look at the table" lets you check the guests and the kitchen before you decide.', '.moment');
      play({ type: 'searchKeep', seat: ME, keep: null, give: null } as Action);
    }
  }

  const cook = until((x) => x.type === 'prepare' && s.phase === 'cooking');
  if (cook && cook.type === 'prepare') {
    const where = s.ctx?.station ?? data.recipes[cook.recipe].station;
    say('Cooking', `Fast forward: round ${s.round}`, `The Morning is over and the cooking rounds have begun.\n\nEach round every player places four chefs, taking turns one pawn at a time. You have just put a pawn on the **${stationName[where]}**.`, `.st-${where}`);
    say('Cooking', 'Cook a dish', `At a cooking station you may prepare **one** recipe that is cooked there:\n\n- from your hand or the recipe box,\n- if you hold its ingredients.\n\nRecipes you can make right now have a **gold edge**. You are about to prepare ${rname(cook.recipe)}.`, cook.from === 'hand' ? '.hand' : '.box');
    play(cook);
    say('Cooking', 'Ready to serve', `**${rname(cook.recipe)}** is cooked and its ingredients are spent. It waits here until its course comes up.\n\nIf you cooked from your hand you draw a new card straight away, so you hold three again.`, '.pass');
    say('Cooking', 'Planning ahead', 'You can cook a dessert in round 1 and hold it until round 7.\n\nBut a dish that is never served scores nothing, so watch the evening track.', '.evening2');
  }

  // ---- 5. serving ----
  const serve = until((x) => x.type === 'serve');
  if (serve && serve.type === 'serve') {
    const r = data.recipes[serve.recipe];
    const before = snap();
    const fans = before.reactions[r.id];
    const names = (ids: string[]) => ids.map((g) => data.guests[g].name.split(' ')[0]).join(' and ');
    say('Serving', `Fast forward: round ${s.round}, dinner is served`, 'After everyone has placed their chefs, each player in turn serves any cooked dishes whose course is open this round.\n\nYou do not have to serve everything at once:\n\n- **Holding** a dish lets you see where the others put their markers.\n- **Serving early** pays: food served in the first round of its course scores 1 extra.\n- Only **one drink** a round.', '.evening2', { table: before });
    say('Serving', `Serve ${r.name}`, `- **Points:** ${r.points}.\n- **Loves it:** ${fans.loves.length ? `${names(fans.loves)}, so you will gain a marker there.` : 'no guest tonight, so it only scores its points.'}${fans.wont.length ? `\n- **Won't have it:** ${names(fans.wont)}, who would hand back a marker of yours if holding one.` : ''}`, '.pass', { table: before });
    play(serve);
    say('Serving', 'The guests react', 'Your markers sit on the cards of the guests who loved the dish.\n\nThe chef with the most markers on a guest at the end of the night is that guest\'s favourite.', '.dining');
    say('Serving', 'Your score and your menu', '- The dish\'s points are added **at once**.\n- "Your served dishes" opens everything you have put on the table so far.\n- Some dishes have an ability that happens when cooked, when served or at the end of the night; it is written on the card.', '.counter .mine');
  }

  // ---- 6. the end ----
  until(() => false);
  if (s.phase === 'over') {
    say('The end of the night', 'Fast forward: the party is over', 'After round 7 the scores are totalled:\n\n- **Recipes**: the points of every dish you served, plus 2 for each Twin whose partner was also served.\n- **Guests**: on each guest, 7 for the most markers (if that is at least 2) and 3 for second.\n- **Themes**: the points of each theme you met.', '.results');
    say('The end of the night', 'That is the whole game', 'Stock up in the morning, cook toward the courses, serve what the guests love, and keep an eye on the themes.\n\nOpen a table, add a practice bot and try it.', null);
  }
  return steps;
}
