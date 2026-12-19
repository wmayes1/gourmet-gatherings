import assert from 'node:assert/strict';
import { test } from 'node:test';
import { apply, capacity, defaultPayment, effectiveCost, legalActions, markersLeft, setup, step, validPayment, viewFor } from '../engine/engine.ts';
import { matches } from '../engine/guestRules.ts';
import { loadData } from '../engine/load.ts';
import { replay, standing, stateHash } from '../engine/replay.ts';
import type { LogEntry } from '../engine/replay.ts';
import { guestPoints, scoreGame, THEME_SCORERS, themeFits } from '../engine/scoring.ts';
import { RuleError, TOKENS } from '../engine/types.ts';
import type { Action, Recipe, State } from '../engine/types.ts';

const data = loadData();
const recipes = Object.values(data.recipes);
const byName = (name: string) => recipes.find((r) => r.name === name)!;

test('the card data loads', () => {
  assert.equal(recipes.length, 144);
  assert.equal(Object.keys(data.guests).length, 12);
  assert.equal(Object.keys(data.chefs).length, 6);
  assert.equal(recipes.filter((r) => r.power).length, 94);
});

test('guest rules match the counts in the design bible', () => {
  const count = (rule: string) => recipes.filter((r) => matches(rule, r)).length;
  const expected: Record<string, [number, number]> = {
    G01: [30, 0], G02: [27, 30], G03: [32, 0], G04: [17, 0], G05: [20, 0], G06: [19, 0],
    G07: [29, 13], G08: [29, 50], G09: [31, 0], G10: [27, 2], G11: [21, 11], G12: [37, 19],
  };
  for (const [id, [loves, wont]] of Object.entries(expected)) {
    const g = data.guests[id];
    assert.equal(count(g.lovesRule), loves, `${id} loves`);
    assert.equal(count(g.wontRule), wont, `${id} won't have`);
  }
});

test('favourite chef: 7 and 3, ties 5 each with no second, tie for second 1 each', () => {
  assert.deepEqual(guestPoints([3, 1, 0, 0]), [7, 3, 0, 0]);
  assert.deepEqual(guestPoints([2, 2, 1, 0]), [5, 5, 0, 0]);
  assert.deepEqual(guestPoints([4, 1, 1, 0]), [7, 1, 1, 0]);
  assert.deepEqual(guestPoints([0, 0, 0]), [0, 0, 0]);
  assert.deepEqual(guestPoints([0, 2]), [0, 7]);
  assert.deepEqual(guestPoints([1, 1, 1]), [1, 1, 1], 'a favourite needs 2 markers');
  assert.deepEqual(guestPoints([1, 0, 0]), [3, 0, 0]);
  assert.deepEqual(guestPoints([2, 1, 0]), [7, 3, 0]);
});

test('station spaces by player count', () => {
  const total = (n: number) => Object.keys(setup(data, { players: n, seed: 1 }).spaces).reduce((t, s) => t + capacity(s as never, n), 0);
  assert.equal(total(2), 17);
  assert.equal(total(3), 18, 'the Bar has its second space from 3 players');
  assert.equal(capacity('bar', 2), 1); assert.equal(capacity('bar', 3), 2);
  assert.equal(total(5), 23);
});

// ----- helpers for hand-built situations -----
function fresh(players = 3, chefs = false): State {
  return setup(data, { players, seed: 7, chefs });
}
function give(s: State, seat: number, r: Recipe, where: 'hand' | 'prepared', round = s.round) {
  const p = s.players[seat];
  if (where === 'hand') p.hand[0] = r.id; else p.prepared.push({ id: r.id, round });
}
function stock(s: State, seat: number) { for (const t of TOKENS) s.players[seat].inv[t] = 9; }
function serving(round: number, guests: string[], players = 3): State {
  const s = fresh(players);
  s.phase = 'serving'; s.round = round; s.turn = 0; s.firstPlayer = 0;
  s.guests = guests;
  s.favor = Object.fromEntries(guests.map((g) => [g, Array(players).fill(0)]));
  s.ctx = { station: null, prepares: 0, weaverDrink: false, canSearch: false, choice: null, lovedThisTurn: [] };
  return s;
}

test('the Morning: four chefs each, Computer closed, hand only, then round 1 with the same first player', () => {
  let s = fresh(2);
  assert.equal(s.phase, 'morning');
  assert.ok(!legalActions(s, data).some((a) => a.type === 'place' && a.station === 'computer'));
  for (let i = 0; i < 8; i++) {
    assert.equal(s.turn, i < 4 ? 0 : 1);
    s = apply(s, { type: 'place', seat: s.turn, station: 'pantry' }, data); // unlimited spaces in the Morning
  }
  assert.equal(s.phase, 'cooking');
  assert.equal(s.round, 1);
  assert.equal(s.firstPlayer, 0);
  assert.equal(s.players[0].inv.staple, 1 + 8);
  assert.deepEqual(s.spaces.pantry, []);
});

test('a full station refuses a chef; Skinny Sous gets in once per round', () => {
  let s = fresh(2);
  s.phase = 'cooking'; s.round = 1;
  s = apply(s, { type: 'place', seat: 0, station: 'pantry' }, data);
  assert.throws(() => apply(s, { type: 'place', seat: 1, station: 'pantry' }, data), RuleError);
  s.players[1].chef = 'C06';
  s = apply(s, { type: 'place', seat: 1, station: 'pantry' }, data);
  assert.equal(s.players[1].sousUsed, true);
  s = apply(s, { type: 'place', seat: 0, station: 'spicerack' }, data);
  assert.throws(() => apply(s, { type: 'place', seat: 1, station: 'spicerack' }, data), RuleError);
});

test('Skinny Sous may squeeze onto a full cooking station or the Bar too', () => {
  let s = fresh(2);
  s.phase = 'cooking'; s.round = 1; s.players[1].chef = 'C06';
  s = apply(s, { type: 'place', seat: 0, station: 'bar' }, data);
  s = apply(s, { type: 'endTurn', seat: 0 }, data);
  s.spaces.bar = Array(capacity('bar', 2)).fill(0);
  s = apply(s, { type: 'place', seat: 1, station: 'bar' }, data);
  assert.equal(s.players[1].sousUsed, true);
  assert.equal(s.players[1].inv.alcohol >= 1, true);
});

test('Spirit Weaver takes one alcohol at the Bar like anyone else; Dessert Diva saves dairy only', () => {
  let s = fresh(2);
  s.phase = 'cooking'; s.round = 1; s.players[0].chef = 'C03';
  const before = s.players[0].inv.alcohol;
  s = apply(s, { type: 'place', seat: 0, station: 'bar' }, data);
  assert.equal(s.players[0].inv.alcohol, before + 1);
  const dessert = recipes.find((r) => r.course === 'dessert' && r.cost.staple > 0 && r.cost.dairy > 0)!;
  s.players[1].chef = 'C01';
  const c = effectiveCost(s.players[1], dessert);
  assert.equal(c.staple, dessert.cost.staple); assert.equal(c.dairy, dessert.cost.dairy - 1);
});

test('Protein Alchemist takes 2 dairy too; the Sorceress saves a dairy on ice cream', () => {
  let s = fresh(2);
  s.phase = 'cooking'; s.round = 1; s.players[0].chef = 'C04';
  const before = s.players[0].inv.dairy;
  s = apply(s, { type: 'place', seat: 0, station: 'fridge', take: 'dairy' }, data);
  assert.equal(s.players[0].inv.dairy, before + 2);
  const ice = recipes.find((r) => r.station === 'icecream' && r.cost.dairy > 0)!;
  s.players[1].chef = 'C05';
  assert.equal(effectiveCost(s.players[1], ice).dairy, ice.cost.dairy - 1);
});

test('the four new themes score', () => {
  const pick = (f: (r: typeof recipes[number]) => boolean, n: number) => recipes.filter(f).slice(0, n);
  const one = ['appetizer', 'main', 'side', 'dessert', 'drink'].map((c) => recipes.find((r) => r.course === c && r.points >= 2)!);
  assert.equal(THEME_SCORERS.T21(one, one), 10); assert.equal(THEME_SCORERS.T21(one.slice(1), one), 0);
  assert.equal(THEME_SCORERS.T22(pick((r) => r.course === 'drink', 4), []), 10); assert.equal(THEME_SCORERS.T22(pick((r) => r.course === 'drink', 3), []), 0);
  assert.equal(THEME_SCORERS.T23(pick((r) => r.points <= 2, 9), []), 10); assert.equal(THEME_SCORERS.T23(pick((r) => r.points >= 3, 6), []), 0);
});

test('preparing: pays, draws back to three, Market refills, wrong station refused', () => {
  let s = fresh(2);
  s.phase = 'cooking'; s.round = 1;
  const stove = recipes.find((r) => r.station === 'stove' && !r.power)!;
  const oven = recipes.find((r) => r.station === 'oven')!;
  give(s, 0, stove, 'hand'); stock(s, 0);
  s.market[0] = oven.id;
  s = apply(s, { type: 'place', seat: 0, station: 'stove' }, data);
  assert.throws(() => apply(s, { type: 'prepare', seat: 0, recipe: oven.id, from: 'market' }, data), RuleError);
  const cost = Object.values(stove.cost).reduce((a, b) => a + b, 0);
  const deck = s.deck.length;
  s = apply(s, { type: 'prepare', seat: 0, recipe: stove.id, from: 'hand' }, data);
  const p = s.players[0];
  assert.equal(TOKENS.reduce((n, t) => n + p.inv[t], 0), 9 * 8 - cost);
  assert.equal(p.hand.length, 3);
  assert.equal(s.deck.length, deck - 1);
  assert.deepEqual(p.prepared.map((d) => d.id), [stove.id]);
  assert.equal(s.turn, 1, 'nothing left to do, so the turn passed');
});

test('chef abilities change what a recipe costs', () => {
  const s = fresh(2);
  const p = s.players[0];
  const dessert = recipes.find((r) => r.course === 'dessert' && r.cost.staple > 0 && r.cost.dairy > 0)!;
  p.chef = 'C01';
  const c = effectiveCost(p, dessert);
  assert.equal(c.staple, dessert.cost.staple);
  assert.equal(c.dairy, dessert.cost.dairy - 1);
  // Flavor Renegade: spice for meat or vegetables, nothing else
  const meaty = { cost: { staple: 1, dairy: 0, meat: 1, veg: 0, fruit: 0, spice: 0, alcohol: 0 } };
  for (const t of TOKENS) p.inv[t] = 0;
  p.inv.spice = 2; p.inv.staple = 1;
  p.chef = null;
  assert.equal(defaultPayment(p, meaty.cost), null);
  p.chef = 'C02';
  assert.deepEqual(defaultPayment(p, meaty.cost), { staple: 1, dairy: 0, meat: 0, veg: 0, fruit: 0, spice: 1, alcohol: 0, wild: 0 });
  assert.equal(validPayment(p, meaty.cost, { spice: 2 }), false, 'spice cannot stand in for a staple');
  p.inv.wild = 1;
  assert.equal(validPayment(p, meaty.cost, { staple: 1, wild: 1 }), true);
  assert.equal(validPayment(p, meaty.cost, { staple: 1, wild: 1, spice: 1 }), false, 'no overpaying');
});

test('Protein Alchemist takes 2 meat; Spirit Weaver may prepare a second drink at the Bar', () => {
  let s = fresh(2);
  s.phase = 'cooking'; s.round = 1;
  s.players[0].chef = 'C04'; s.players[1].chef = 'C03';
  s = apply(s, { type: 'place', seat: 0, station: 'fridge', take: 'meat' }, data);
  assert.equal(s.players[0].inv.meat, 2);
  const drink = recipes.find((r) => r.course === 'drink' && !r.power)!;
  const second = recipes.find((r) => r.course === 'drink' && r.id !== drink.id && r.power !== 'shaken')!;
  give(s, 1, drink, 'hand'); s.players[1].hand[1] = second.id; stock(s, 1);
  s = apply(s, { type: 'place', seat: 1, station: 'bar' }, data);
  s = apply(s, { type: 'prepare', seat: 1, recipe: drink.id, from: 'hand' }, data);
  assert.equal(s.turn, 1, 'the Weaver still has her second drink to decide on');
  s = apply(s, { type: 'prepare', seat: 1, recipe: second.id, from: 'hand', weaver: true }, data);
  assert.deepEqual(s.players[1].prepared.map((d) => d.id), [drink.id, second.id]);
  s.turn = 1; s.ctx = null; s.players[1].chefsPlaced = 0; s.spaces.fruitbowl = [];
  const away = apply(s, { type: 'place', seat: 1, station: 'fruitbowl' }, data);
  assert.ok(!legalActions(away, data).some((a) => a.type === 'prepare'), 'no extra drink away from the Bar');
});

test('Quick allows a second recipe at the station; Spare Ingredients gives one of the seven', () => {
  let s = fresh(2);
  s.phase = 'cooking'; s.round = 1;
  const quick = recipes.find((r) => r.power === 'quick')!;
  const other = recipes.find((r) => r.station === quick.station && r.power === 'spare')
    ?? recipes.find((r) => r.station === quick.station && !r.power)!;
  s.players[0].hand = [quick.id, other.id, s.players[0].hand[2]];
  stock(s, 0);
  s = apply(s, { type: 'place', seat: 0, station: quick.station }, data);
  s = apply(s, { type: 'prepare', seat: 0, recipe: quick.id, from: 'hand' }, data);
  assert.equal(s.ctx?.prepares, 1);
  s = apply(s, { type: 'prepare', seat: 0, recipe: other.id, from: 'hand' }, data);
  if (other.power === 'spare') {
    assert.equal(s.ctx?.choice?.kind, 'spare');
    assert.throws(() => apply(s, { type: 'takeIngredient', seat: 0, ingredient: 'wild' as never }, data), RuleError);
    s = apply(s, { type: 'takeIngredient', seat: 0, ingredient: 'fruit' }, data);
  }
  assert.equal(s.players[0].prepared.length, 2);
});

test('Search: draw 5, swap any number with the hand, the rest go to the bottom', () => {
  let s = fresh(2);
  s.phase = 'cooking'; s.round = 1;
  const top = s.deck.slice(0, 5);
  const size = s.deck.length;
  s = apply(s, { type: 'place', seat: 0, station: 'computer', noTake: true }, data);
  assert.equal(s.players[0].inv.wild, 0, 'the Computer gives a wild or a search, not both');
  assert.equal(viewFor(s, 1).ctx?.choice && (viewFor(s, 1).ctx!.choice as { cards: string[] }).cards.length, 0, 'others do not see the cards');
  const [a, b] = s.players[0].hand;
  s = apply(s, { type: 'searchKeep', seat: 0, keep: top[2], give: a }, data);
  assert.equal(s.ctx?.choice?.kind, 'search', 'still searching after one swap');
  assert.throws(() => apply(s, { type: 'searchKeep', seat: 0, keep: a, give: b }, data), RuleError, 'a card just given up cannot be taken back');
  s = apply(s, { type: 'searchKeep', seat: 0, keep: top[4], give: b }, data);
  s = apply(s, { type: 'searchKeep', seat: 0, keep: null, give: null }, data);
  assert.ok(s.players[0].hand.includes(top[2]) && s.players[0].hand.includes(top[4]));
  assert.equal(s.players[0].hand.length, 3);
  assert.deepEqual(s.deck.slice(-5), [top[0], top[1], a, top[3], b]);
  assert.equal(s.deck.length, size);
});

test('food served in the first round of its course scores 1 more; drinks never do', () => {
  const serveIn = (round: number, course: string) => {
    let s = fresh(2); s.phase = 'serving'; s.round = round; s.turn = 0; s.guests = [];
    const r = recipes.find((x) => x.course === course && !x.power)!;
    s.players[0].prepared = [{ id: r.id, round: 1 }];
    s.ctx = { station: null, prepares: 0, weaverDrink: false, canSearch: false, choice: null, lovedThisTurn: [] };
    s = apply(s, { type: 'serve', seat: 0, recipe: r.id }, data);
    return s.players[0].served[0].points - r.points;
  };
  assert.equal(serveIn(3, 'appetizer'), 1); assert.equal(serveIn(4, 'appetizer'), 0);
  assert.equal(serveIn(5, 'main'), 1); assert.equal(serveIn(6, 'side'), 0);
  assert.equal(serveIn(3, 'drink'), 0); assert.equal(serveIn(5, 'drink'), 0);
});

test('serving: points, then every guest reacts; won\'t-have beats love and takes a marker back', () => {
  // Alexandra (G11) loves pescatarian and fish, refuses shellfish. Lolly (G01) loves desserts.
  const both = recipes.find((r) => matches(data.guests.G11.lovesRule, r) && matches(data.guests.G11.wontRule, r) && ['main', 'side'].includes(r.course))!;
  const fish = recipes.find((r) => matches(data.guests.G11.lovesRule, r) && !matches(data.guests.G11.wontRule, r) && ['main', 'side'].includes(r.course) && !['pairing', 'ice', 'second', 'search'].includes(r.power))!;
  let s = serving(5, ['G11', 'G01']);
  give(s, 0, fish, 'prepared', 4); give(s, 0, both, 'prepared', 4);
  const r1 = step(s, { type: 'serve', seat: 0, recipe: fish.id }, data);
  s = r1.state;
  assert.equal(s.favor.G11[0], 1);
  assert.ok(s.players[0].score >= fish.points);
  if (s.ctx?.choice) s = apply(s, legalActions(s, data)[0], data);
  s.turn = 0; s.phase = 'serving'; s.ctx ??= { station: null, prepares: 0, weaverDrink: false, canSearch: false, choice: null, lovedThisTurn: [] };
  s.players[0].prepared = [{ id: both.id, round: 4 }];
  s = apply(s, { type: 'serve', seat: 0, recipe: both.id }, data);
  assert.equal(s.favor.G11[0], 0, 'she handed the marker back');
  assert.deepEqual(s.players[0].served.at(-1)?.lovedBy.includes('G11'), false);
});

test('a refusal with no marker there costs nothing; a closed course cannot be served', () => {
  const dessert = recipes.find((r) => r.course === 'dessert' && !r.power)!;
  let s = serving(7, ['G02', 'G03']); // Wilfred refuses desserts
  give(s, 0, dessert, 'prepared', 6);
  s = apply(s, { type: 'serve', seat: 0, recipe: dessert.id }, data);
  assert.equal(s.favor.G02[0], 0);
  assert.equal(s.players[0].score, dessert.points);
  const t = serving(5, ['G02', 'G03']);
  give(t, 0, dessert, 'prepared', 4);
  assert.throws(() => apply(t, { type: 'serve', seat: 0, recipe: dessert.id }, data), RuleError);
  assert.ok(!legalActions(t, data).some((a) => a.type === 'serve'));
});

test('served powers: Hot from the Oven, Crowd-Pleaser, Icebreaker, Second Helping, Pairing, Sorceress', () => {
  const hot = recipes.find((r) => r.power === 'hot' && r.course === 'main')!;
  let s = serving(6, ['G01', 'G03']); // round 6: no first-round bonus on top
  give(s, 0, hot, 'prepared', 6); give(s, 1, hot, 'prepared', 5);
  s = apply(s, { type: 'serve', seat: 0, recipe: hot.id }, data);
  assert.equal(s.players[0].served[0].points, hot.points + 2);
  s.turn = 1; s.ctx = { station: null, prepares: 0, weaverDrink: false, canSearch: false, choice: null, lovedThisTurn: [] };
  s = apply(s, { type: 'serve', seat: 1, recipe: hot.id }, data);
  assert.equal(s.players[1].served[0].points, hot.points, 'prepared in an earlier round');

  const crowd = recipes.find((r) => r.power === 'crowd')!;
  const fans = Object.values(data.guests).filter((g) => matches(g.lovesRule, crowd) && !matches(g.wontRule, crowd)).map((g) => g.id);
  assert.ok(fans.length >= 2, 'test needs a crowd-pleaser two guests love');
  s = serving(6, fans.slice(0, 2));
  give(s, 0, crowd, 'prepared', 4);
  s = apply(s, { type: 'serve', seat: 0, recipe: crowd.id }, data);
  assert.equal(s.players[0].served[0].points, crowd.points + 2);

  const ice = recipes.find((r) => r.power === 'ice')!;
  const cold = Object.values(data.guests).filter((g) => !matches(g.lovesRule, ice)).map((g) => g.id).slice(0, 2);
  s = serving(3, cold);
  give(s, 0, ice, 'prepared', 2);
  s = apply(s, { type: 'serve', seat: 0, recipe: ice.id }, data);
  assert.equal(s.ctx?.choice?.kind, 'ice');
  s = apply(s, { type: 'chooseGuest', seat: 0, guest: cold[1] }, data);
  assert.equal(s.favor[cold[1]][0], 1);

  const second = recipes.find((r) => r.power === 'second')!;
  const lover = Object.values(data.guests).find((g) => matches(g.lovesRule, second) && !matches(g.wontRule, second))!.id;
  const meh = Object.values(data.guests).find((g) => !matches(g.lovesRule, second) && !matches(g.wontRule, second))!.id;
  s = serving(second.course === 'dessert' ? 7 : 5, [lover, meh]);
  give(s, 0, second, 'prepared', 2);
  s = apply(s, { type: 'serve', seat: 0, recipe: second.id }, data);
  assert.equal(s.favor[lover][0], 2);

  // Pairing: the wine adds a marker to a guest who loved an earlier dish this turn; alone it does nothing.
  const wine = recipes.find((r) => r.power === 'pairing')!;
  const app = recipes.find((r) => r.course === 'appetizer' && !r.power)!;
  const g = ['G03', 'G01']; // Rico loves appetizers
  s = serving(3, g);
  give(s, 0, wine, 'prepared', 2);
  s = apply(s, { type: 'serve', seat: 0, recipe: wine.id }, data);
  assert.equal(s.favor.G03[0], 0);
  s = serving(3, g);
  give(s, 0, app, 'prepared', 2); give(s, 0, wine, 'prepared', 2);
  s = apply(s, { type: 'serve', seat: 0, recipe: app.id }, data);
  s = apply(s, { type: 'serve', seat: 0, recipe: wine.id }, data);
  assert.equal(s.favor.G03[0], 2);

  const cream = recipes.find((r) => r.station === 'icecream' && r.course === 'dessert' && r.power !== 'hot' && r.power !== 'crowd')!;
  s = serving(7, ['G03', 'G04']);
  s.players[0].chef = 'C05';
  give(s, 0, cream, 'prepared', 6);
  s = apply(s, { type: 'serve', seat: 0, recipe: cream.id }, data);
  assert.equal(s.players[0].served[0].points, cream.points + 3);
});

test('themes and Twins score at the end; ties break on leftovers, then dishes served', () => {
  const s = fresh(2);
  s.phase = 'over';
  s.themes = ['T17', 'T02', 'T10'];
  const a = byName('Tuna Poke'), b = byName('Tako Poke');
  s.players[0].served = [a, b].map((r) => ({ id: r.id, round: 3, lovedBy: [], points: r.points }));
  s.players[0].score = a.points + b.points;
  s.players[1].score = a.points + b.points + 4 + 8 + (a.fusion || b.fusion ? 0 : 12);
  for (const t of TOKENS) { s.players[0].inv[t] = 0; s.players[1].inv[t] = 0; }
  s.players[1].inv.staple = 1;
  const [r0, r1] = scoreGame(s, data);
  assert.equal(r0.twins, 4);
  assert.equal(r0.themes, 8 + (a.fusion || b.fusion ? 0 : 12));
  assert.equal(r0.total, r1.total);
  assert.equal(r0.place, 1);
  assert.equal(r1.place, 2, 'more leftovers loses the tie');
  assert.equal(Object.keys(THEME_SCORERS).length, 19);
});

test('host adjustments are actions and cannot go below nothing', () => {
  let s = fresh(2);
  s = apply(s, { type: 'adjust', seat: 1, what: 'score', delta: -2, note: 'miscount' }, data);
  assert.equal(s.adjust[1], -2);
  s = apply(s, { type: 'adjust', seat: 0, what: 'inventory', token: 'wild', delta: 1 }, data);
  assert.equal(s.players[0].inv.wild, 1);
  assert.throws(() => apply(s, { type: 'adjust', seat: 0, what: 'inventory', token: 'meat', delta: -1 }, data), RuleError);
  assert.throws(() => apply(s, { type: 'adjust', seat: 0, what: 'favor', guest: s.guests[0], delta: -1 }, data), RuleError);
});

test('Twins count when the two halves are served by different players', () => {
  const s = fresh(2);
  s.phase = 'over';
  s.themes = ['T17'];
  const a = byName('Tuna Poke'), b = byName('Tako Poke');
  s.players[0].served = [{ id: a.id, round: 5, lovedBy: [], points: a.points }];
  s.players[1].served = [{ id: b.id, round: 5, lovedBy: [], points: b.points }];
  const [r0, r1] = scoreGame(s, data);
  assert.deepEqual([r0.twins, r1.twins], [2, 2]);
  assert.deepEqual([r0.themes, r1.themes], [8, 8]);
});

test('a recipe whose course is over leaves the Market, and none is dealt into it afterwards', () => {
  let s = setup(data, { players: 2, seed: 5, chefs: false });
  const pick = rng(99);
  for (let g = 0; s.phase !== 'over' && g < 5000; g++) {
    s = apply(s, bot(s, pick), data);
    if (s.round >= 5) assert.ok(s.market.every((id) => data.recipes[id].course !== 'appetizer'), `appetizer in the Market in round ${s.round}`);
    if (s.round >= 7) assert.ok(s.market.every((id) => ['dessert', 'drink'].includes(data.recipes[id].course)));
  }
  assert.equal(s.phase, 'over');
});

test('a card says which of tonight\'s themes it would count toward', () => {
  const s = fresh(2);
  s.themes = ['T06', 'T10', 'T09'];
  const beer = byName('Japanese Lager');
  assert.deepEqual(themeFits(s, data, 0, beer), [{ id: 'T06' }]);
  const fusion = Object.values(data.recipes).find((r) => r.fusion)!;
  assert.deepEqual(themeFits(s, data, 0, fusion).filter((t) => t.id !== 'T06'), [{ id: 'T10', breaks: true }, { id: 'T09' }]);
});

// ----- whole games -----
function bot(s: State, pick: () => number): Action {
  const options = legalActions(s, data);
  const eager = options.filter((a) => a.type === 'prepare' || a.type === 'serve');
  const pool = eager.length && pick() < 0.85 ? eager : options;
  return pool[Math.floor(pick() * pool.length)];
}
function rng(seed: number) { let a = seed; return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296); }

function playOut(players: number, seed: number, chefs: boolean) {
  const options = { players, seed, chefs };
  const pick = rng(seed * 31 + players);
  const log: Action[] = [];
  let s = setup(data, options);
  for (let guard = 0; s.phase !== 'over'; guard++) {
    assert.ok(guard < 5000, 'the game must end');
    const a = bot(s, pick);
    assert.ok(a, `nothing legal in ${s.phase} round ${s.round}`);
    s = apply(s, a, data);
    log.push(a);
    for (const p of s.players) {
      for (const t of TOKENS) assert.ok(p.inv[t] >= 0);
      assert.ok(markersLeft(s, p.seat) >= 0);
      if (s.ctx?.choice?.kind !== 'search') assert.equal(p.hand.length, 3);
      assert.ok(p.chefsPlaced <= 4);
    }
    for (const [st, seats] of Object.entries(s.spaces)) {
      const sous = s.players.filter((p) => p.sousUsed).length;
      if (s.phase !== 'morning') assert.ok(seats.length <= capacity(st as never, players) + sous);
    }
    const ids = [...s.deck, ...s.market, ...s.discard, ...s.players.flatMap((p) => [...p.hand, ...p.prepared.map((d) => d.id), ...p.served.map((d) => d.id)]),
      ...(s.ctx?.choice?.kind === 'search' ? s.ctx.choice.cards : [])];
    assert.equal(new Set(ids).size, 144, 'every recipe is in exactly one place');
    assert.equal(ids.length, 144);
  }
  return { s, log, options };
}

test('random games finish at every player count, and replaying the log gives the same state', () => {
  let served = 0, games = 0;
  for (const players of [2, 3, 4, 5]) {
    for (let seed = 1; seed <= 25; seed++) {
      const { s, log, options } = playOut(players, seed, seed % 5 !== 0);
      assert.equal(s.round, 7);
      assert.equal(s.results?.length, players);
      for (const r of s.results!) assert.equal(r.total, r.dishes + r.guests + r.themes + r.twins + r.adjust);
      assert.equal(s.results!.filter((r) => r.place === 1).length >= 1, true);
      assert.equal(stateHash(replay(data, options, log)), stateHash(s));
      served += s.players.reduce((n, p) => n + p.served.length, 0);
      games += players;
    }
  }
  assert.ok(served / games > 3, `bots should serve a few dishes each (got ${(served / games).toFixed(1)})`);
});

test('undo is a log entry that cancels the latest standing action', () => {
  const { log, options } = playOut(3, 4, true);
  const cut = log.slice(0, 40);
  const withUndo: LogEntry[] = [...cut, { type: 'undo', seat: 0 }, { type: 'undo', seat: 0 }];
  assert.equal(standing(withUndo).length, 38);
  assert.equal(stateHash(replay(data, options, withUndo)), stateHash(replay(data, options, cut.slice(0, 38))));
});

test('it is never someone else\'s turn, and the finished game refuses moves', () => {
  let s = fresh(2);
  assert.throws(() => apply(s, { type: 'place', seat: 1, station: 'pantry' }, data), /not your turn/);
  s = playOut(2, 9, false).s;
  assert.throws(() => apply(s, { type: 'endTurn', seat: 0 }, data), /over/);
});

test('the Computer gives a wild with no search; cards whose course is over are never dealt or searched', () => {
  let s = fresh(2);
  s.phase = 'cooking'; s.round = 1;
  const offered = legalActions(s, data).filter((a) => a.type === 'place' && a.station === 'computer');
  assert.equal(offered.length, 2);
  const w = apply(s, { type: 'place', seat: 0, station: 'computer' }, data);
  assert.equal(w.players[0].inv.wild, 1);
  assert.notEqual(w.ctx?.choice?.kind, 'search');
  s.round = 7;
  const deadOnes = s.deck.filter((id) => !['dessert', 'drink'].includes(data.recipes[id].course)).length;
  const before = s.deck.length;
  s = apply(s, { type: 'place', seat: 0, station: 'computer', noTake: true }, data);
  const cards = (s.ctx!.choice as { cards: string[] }).cards;
  assert.ok(cards.every((id) => ['dessert', 'drink'].includes(data.recipes[id].course)));
  assert.ok(deadOnes > 0 && s.discard.length > 0 && s.deck.length + s.discard.length + cards.length === before);
});

test('a chef serves at most one drink a round', () => {
  let s = fresh(2); s.phase = 'serving'; s.round = 4; s.turn = 0; s.guests = [];
  const [a, b] = recipes.filter((x) => x.course === 'drink');
  s.players[0].prepared = [{ id: a.id, round: 1 }, { id: b.id, round: 1 }];
  s.ctx = { station: null, prepares: 0, weaverDrink: false, canSearch: false, choice: null, lovedThisTurn: [] };
  s = apply(s, { type: 'serve', seat: 0, recipe: a.id }, data);
  assert.ok(!legalActions(s, data).some((x) => x.type === 'serve'));
  assert.equal(s.players[0].prepared.length, 1, 'the second drink waits for the next round');
});
