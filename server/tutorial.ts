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
export type TutorialStep = { title: string; text: string; target: string | null; chapter: string; table: ReturnType<typeof shape> };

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
  const say = (chapter: string, title: string, text: string, target: string | null, table = snap()) => steps.push({ chapter, title, text, target, table });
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
  const stationName: Record<string, string> = { pantry: 'Pantry', fridge: 'Refrigerator', fruitbowl: 'Fruit bowl', spicerack: 'Spice rack', prep: 'Prep station', bar: 'Bar', stove: 'Stove', oven: 'Oven', fryer: 'Deep fryer', icecream: 'Ice cream maker', computer: 'Cookbook' };

  // ---- 1. the goal and the room ----
  until((x) => x.type === 'chooseChef');
  const chefPick = next()!; play(chefPick); // keep one chef so the room is visible
  until((x) => x.type === 'place');
  const chef = data.chefs[me().chef!];
  say('The goal', 'Welcome to the dinner party', 'You and the other chefs are co-hosting one dinner party. Over a morning and seven rounds you gather ingredients, cook dishes and serve them. Whoever ends the night with the most points wins.', null);
  say('The goal', 'Points come from three places', 'Recipes: every dish you serve scores the number on its card, plus anything its ability adds. Guests: each guest ends the night with a favourite chef. The chef with the most markers on a guest scores 7 and second place scores 3; a favourite needs at least 2 markers, and a lone marker only earns the 3. Themes: three are dealt each night, and you score the points of each one you meet. Guests are usually worth as much as the food, and a theme or two often decides the night.', null);
  say('The room', 'The evening', 'The night runs left to right: a Morning to stock up, two Prep rounds, then Appetizers (rounds 3 and 4), Mains and sides (5 and 6) and Dessert (7). A dish can only be served during its own course. Serve food in the first round of its course (appetizers in round 3, mains and sides in round 5) and it scores 1 extra point. Drinks can be served in any round from 3 on, but only one drink per chef each round.', '.evening2');
  say('The room', 'The guests', 'Each guest has a place card saying what they adore and what they will not have. Serve something a guest adores and they take one of your markers. Serve something they refuse and they hand one back.', '.dining');
  say('The room', "Tonight's themes", 'Three themes are dealt each night. Meet one by the end and you score its points. Each theme shows how far along you are and which of your dishes count.', '.menu-cards');
  say('The room', 'The kitchen', 'This is where your four chefs go to work each round. The back wall and the fruit bowl give ingredients. The stove, oven, fryer, ice cream maker, prep station and bar are where dishes get cooked. Each station only has room for a few chefs, shown by the circles. At the cookbook you choose one of two things: a wild ingredient, or a search of five recipes from the deck, swapping as many as you like with your hand.', '.kitchen2');
  say('The room', 'The recipe box', 'Five recipes anyone may cook, plus the deck. When one is taken, a new one is dealt. Once a course is over, its recipes are cleared out, and you are never dealt a recipe that can no longer be served.', '.box');
  say('The room', 'Your hand', 'Three recipes only you can cook. Each card shows its points (top right), its course, where it is cooked, and along the bottom the ingredients it costs. The small ♥ ✕ ★ badges count the guests who adore it, the guests who refuse it, and the themes it helps. Hover a card for the names.', '.hand');
  say('The room', 'Your counter', `Your chef tonight is the ${chef.name}: "${chef.ability}" Below are the ingredients you hold. Your score is at the top right of this panel.`, '.counter .mine');
  say('The room', 'The other chefs', 'Everyone else is listed here with their chef, their ingredients, what they have cooked and their score. You can open what they have served.', '.rail .rival');

  say('The stations', 'Stations that give ingredients', 'The Pantry gives 2 staples in one visit. The Fruit bowl gives 1 fruit and the Spice rack 1 spice. One chef, one visit, and you take what the station gives.', '.st-pantry');
  say('The stations', 'The Refrigerator: you choose', 'The Refrigerator holds meat and dairy, and one visit gets you one of them. Tap the one you want. It has the most room of any station.', '.st-fridge');
  say('The stations', 'Stations that only cook', 'The Stove, Oven, Deep fryer and Ice cream maker give nothing. A chef there prepares one recipe that is cooked at that station, paid for with ingredients you already hold. The fryer and the ice cream maker have a single space each.', '.st-stove');
  say('The stations', 'Two that do both', 'At the Prep station you take 1 vegetable, and at the Bar 1 alcohol, and then you may prepare a recipe made there. You can spend what you just picked up. Every drink is made at the Bar, so its spaces go quickly.', '.st-bar');
  say('The stations', 'The Cookbook', 'One chef per round may go to the Cookbook. Choose one: take a wild ingredient, which stands in for any other, or search the deck for better recipes. It is closed in the Morning.', '.st-computer');

  // ---- 2. the morning ----
  // A plain stocking-up move makes the clearest first example: the Pantry, if it is free.
  const first = legalActions(s, data).find((x) => x.seat === ME && x.type === 'place' && x.station === 'pantry') ?? next()!;
  say('The morning', 'The Morning is different', 'The Morning happens once, before round 1. Everyone places all four chefs to stock up, and no station is ever full: any number of chefs may share one, so nobody can be blocked. From round 1 on, each station only has the spaces drawn on it. Nothing is served in the Morning.', '.kitchen2');
  say('The morning', 'Your turn: place a chef', 'You place your chefs one at a time, taking turns with the others. The stations you may use glow, and the pawns by your name show how many chefs you still have to place. In the real game you click a station; here, press Next and watch.', '.kitchen2');
  if (first.type === 'place') {
    const ev = play(first);
    const took = ev.filter((e) => e.type === 'took').map((e) => `${e.n} ${e.token}${e.n === 1 ? '' : 's'}`).join(' and ');
    say('The morning', `You went to the ${stationName[first.station]}`, `Your chef pawn now stands on the ${stationName[first.station]}${took ? ` and you took ${took}` : ''}. The ingredient shows up on your counter. What you gather now pays for the dishes you cook later.`, `.st-${first.station}`);
    say('The morning', 'Your ingredients', 'Staples, dairy, meat, vegetables, fruit, spice and alcohol. The star is a wild, which stands in for any one of them. Leftovers are worth nothing at the end, so gather with a dish in mind.', '.larder');
  }

  // ---- 3. cooking ----
  // A look inside the Cookbook: a search, shown and then closed without swapping.
  until((x) => x.type === 'place' && s.phase === 'cooking');
  const look = legalActions(s, data).find((x) => x.seat === ME && x.type === 'place' && x.station === 'computer' && x.noTake);
  if (look) {
    play(look);
    if (s.ctx?.choice?.kind === 'search') {
      say('Cooking', 'A search at the Cookbook', 'You sent a chef to the Cookbook and chose to search. Five recipes come off the deck. Tap one to keep, then the card in your hand to give up; swap as many as you like and press Done. The rest go to the bottom of the deck. "Look at the table" lets you check the guests and the kitchen before you decide.', '.moment');
      play({ type: 'searchKeep', seat: ME, keep: null, give: null } as Action);
    }
  }

  const cook = until((x) => x.type === 'prepare' && s.phase === 'cooking');
  if (cook && cook.type === 'prepare') {
    const where = s.ctx?.station ?? data.recipes[cook.recipe].station;
    say('Cooking', `Fast forward: round ${s.round}`, `The Morning is over and the cooking rounds have begun. Each round every chef places four pawns, taking turns one pawn at a time. You have just put a pawn on the ${stationName[where]}.`, `.st-${where}`);
    say('Cooking', 'Cook a dish', `At a cooking station you may prepare one recipe that is cooked there, from your hand or the recipe box, if you hold its ingredients. Recipes you can make right now have a gold edge. You are about to prepare ${rname(cook.recipe)}.`, cook.from === 'hand' ? '.hand' : '.box');
    play(cook);
    say('Cooking', 'Ready to serve', `${rname(cook.recipe)} is cooked and its ingredients are spent. It waits here until its course comes up. If you cooked from your hand you draw a new card straight away.`, '.pass');
    say('Cooking', 'Planning ahead', 'You can cook a dessert in round 1 and hold it until round 7. But a dish that is never served scores nothing, so watch the evening track.', '.evening2');
  }

  // ---- 4. serving ----
  const serve = until((x) => x.type === 'serve');
  if (serve && serve.type === 'serve') {
    const r = data.recipes[serve.recipe];
    const before = snap();
    const fans = before.reactions[r.id];
    const names = (ids: string[]) => ids.map((g) => data.guests[g].name.split(' ')[0]).join(' and ');
    say('Serving', `Fast forward: round ${s.round}, dinner is served`, 'After everyone has placed their chefs, each player in turn serves any cooked dishes whose course is open this round. You do not have to serve everything at once: holding a dish lets you see where the others put their markers, but food served in the first round of its course scores 1 extra, and you may only serve one drink a round.', '.evening2', before);
    say('Serving', `Serve ${r.name}`, `It is worth ${r.points} point${r.points === 1 ? '' : 's'}. ${fans.loves.length ? `${names(fans.loves)} adore${fans.loves.length === 1 ? 's' : ''} it, so you will gain a marker there.` : 'No guest adores it, so it only scores its points.'}${fans.wont.length ? ` ${names(fans.wont)} will not have it, and would hand back a marker of yours if holding one.` : ''}`, '.pass', before);
    play(serve);
    say('Serving', 'The guests react', 'Your markers sit on the cards of the guests who adored the dish. The chef with the most markers on a guest at the end of the night is that guest\'s favourite.', '.dining');
    say('Serving', 'Your score and your menu', 'The dish\'s points are added at once. "Your served dishes" opens everything you have put on the table so far. Some dishes also have an ability that happens when cooked, when served or at the end of the night; it is written on the card.', '.counter .mine');
  }

  // ---- 5. the end ----
  until(() => false);
  if (s.phase === 'over') {
    say('The end of the night', 'Fast forward: the party is over', 'After round 7 the scores are totalled: points from dishes, favourite-chef points from each guest (7 for the most markers if that is at least 2, 3 for second), themes you met, and 2 for each Twin whose partner was also served.', '.results');
    say('The end of the night', 'That is the whole game', 'Stock up in the morning, cook toward the courses, serve what the guests adore, and keep an eye on the themes. Open a table, add a practice bot and try it.', null);
  }
  return steps;
}
