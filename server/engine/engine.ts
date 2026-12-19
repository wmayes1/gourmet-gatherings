// The rules of Gourmet Gatherings v0.2 (docs/DESIGN_BIBLE.md, "Rules" and "Interactions and rulings").
// Pure: no I/O, no clock, no Math.random. Randomness is one seeded shuffle at setup.
import { matches } from './guestRules.ts';
import { scoreGame, THEME_SCORERS } from './scoring.ts';
import { INGREDIENTS, RuleError, STATIONS, TOKENS } from './types.ts';
import type {
  Action, Course, GameData, GameEvent, Ingredient, Inventory, Payment, Player, Recipe, State, Station, Token, TurnCtx,
} from './types.ts';

export const ROUNDS = 7;
export const HAND = 3;
export const MARKET = 5;
export const CHEFS_PER_PLAYER = 4;
export const MARKERS = 20;
/** Has this chef already served a drink this round? Each chef serves at most one drink a round. */
export const drinkServed = (p: Player, round: number, data: GameData) => p.served.some((d) => d.round === round && data.recipes[d.id].course === 'drink');
export const SEARCH = 5; // cards seen in a search (Computer or Shaken)

// Chef cards by id (print/data/chefs.csv). Their abilities are rules, so they live here.
const DIVA = 'C01', RENEGADE = 'C02', WEAVER = 'C03', ALCHEMIST = 'C04', SORCERESS = 'C05', SOUS = 'C06';

const SPACES: Record<Station, [number, number]> = { // [2-3 players, 4-5 players]
  pantry: [1, 2], fridge: [3, 5], fruitbowl: [2, 2], spicerack: [1, 2], prep: [2, 3], bar: [1, 2],
  stove: [2, 2], oven: [2, 2], fryer: [1, 1], icecream: [1, 1], computer: [1, 1],
};
const COOKS_AT: Station[] = ['prep', 'bar', 'stove', 'oven', 'fryer', 'icecream'];
// Skinny Sous may squeeze onto any full station once per round (Wade, 2026-12-15; it used to be the four ingredient stations only).
const FIRST_GAME_START: Ingredient[] = ['staple', 'dairy', 'veg'];

// The Bar has its second space from 3 players (Wade, 2026-12-19, after a 3-player playtest: one space was not enough).
export const capacity = (station: Station, players: number) => (station === 'bar' && players === 3 ? 2 : SPACES[station][players >= 4 ? 1 : 0]);

export function openCourses(round: number): Course[] {
  if (round === 3 || round === 4) return ['appetizer', 'drink'];
  if (round === 5 || round === 6) return ['main', 'side', 'drink'];
  if (round === 7) return ['dessert', 'drink'];
  return [];
}

// ---------- randomness ----------
function shuffled<T>(items: T[], seed: number): T[] {
  let a = seed >>> 0;
  const next = () => { // mulberry32
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// ---------- setup ----------
export type SetupOptions = { players: number; seed: number; chefs?: boolean; firstPlayer?: number };

export function setup(data: GameData, opt: SetupOptions): State {
  const n = opt.players;
  if (!Number.isInteger(n) || n < 2 || n > 5) throw new RuleError('The game is for 2 to 5 players.');
  const chefs = opt.chefs !== false;
  const sorted = (o: Record<string, unknown>) => Object.keys(o).sort();
  const deck = shuffled(sorted(data.recipes), opt.seed);
  const guests = shuffled(sorted(data.guests), opt.seed + 1).slice(0, n + 2);
  const themes = shuffled(sorted(data.themes).filter((t) => t in THEME_SCORERS), opt.seed + 2).slice(0, 3);
  const chefDeck = shuffled(sorted(data.chefs), opt.seed + 3);
  // The rulebook deals 2 chef cards each, but there are only 6. Until Wade rules on it: when there are not enough
  // for 2 each (4 or 5 players), everyone is dealt 1 and keeps it.
  const dealt = chefs ? (chefDeck.length >= 2 * n ? 2 : 1) : 0;
  const players: Player[] = [];
  for (let seat = 0; seat < n; seat++) {
    const inv = Object.fromEntries(TOKENS.map((t) => [t, 0])) as Inventory;
    if (!chefs) for (const k of FIRST_GAME_START) inv[k]++;
    players.push({
      seat, chef: null, chefOptions: chefDeck.splice(0, dealt), inv,
      hand: deck.splice(0, HAND), prepared: [], served: [], score: 0, chefsPlaced: 0, sousUsed: false,
    });
  }
  const firstPlayer = opt.firstPlayer ?? 0;
  if (firstPlayer < 0 || firstPlayer >= n) throw new RuleError('No such seat for the first player.');
  if (dealt === 1) {
    for (const p of players) {
      p.chef = p.chefOptions[0];
      p.chefOptions = [];
      for (const k of data.chefs[p.chef].start) p.inv[k]++;
    }
  }
  return {
    v: 1, seed: opt.seed, options: { chefs }, phase: dealt === 2 ? 'draft' : 'morning', round: 0, firstPlayer, turn: firstPlayer,
    players, deck, market: deck.splice(0, MARKET), discard: [], guests, themes,
    spaces: Object.fromEntries(STATIONS.map((s) => [s, []])) as unknown as State['spaces'],
    favor: Object.fromEntries(guests.map((g) => [g, Array(n).fill(0)])),
    adjust: Array(n).fill(0), ctx: null, results: null,
  };
}

// ---------- paying ----------
export function effectiveCost(p: Player, r: Recipe): Record<Ingredient, number> {
  const c = { ...r.cost };
  if (p.chef === SORCERESS && r.station === 'icecream') c.dairy = Math.max(0, c.dairy - 1); // Wade, 2026-12-15
  if (p.chef === DIVA && r.course === 'dessert') {
    c.dairy = Math.max(0, c.dairy - 1);
  }
  return c;
}

/** Real ingredients first, then (Flavor Renegade) spare spice for meat and vegetables, then wilds. Null if unaffordable. */
export function defaultPayment(p: Player, cost: Record<Ingredient, number>): Payment | null {
  const pay = Object.fromEntries(TOKENS.map((t) => [t, 0])) as Inventory;
  const short = { ...cost };
  for (const k of INGREDIENTS) { pay[k] = Math.min(p.inv[k], cost[k]); short[k] -= pay[k]; }
  if (p.chef === RENEGADE) {
    let spare = p.inv.spice - pay.spice;
    for (const k of ['meat', 'veg'] as const) {
      const s = Math.min(spare, short[k]);
      pay.spice += s; spare -= s; short[k] -= s;
    }
  }
  const need = INGREDIENTS.reduce((sum, k) => sum + short[k], 0);
  if (need > p.inv.wild) return null;
  pay.wild = need;
  return pay;
}

export function validPayment(p: Player, cost: Record<Ingredient, number>, payment: Payment): boolean {
  const pay = Object.fromEntries(TOKENS.map((t) => [t, payment[t] ?? 0])) as Inventory;
  for (const t of TOKENS) if (!Number.isInteger(pay[t]) || pay[t] < 0 || pay[t] > p.inv[t]) return false;
  let short = 0;
  for (const k of INGREDIENTS) {
    if (k === 'spice') continue;
    if (pay[k] > cost[k]) return false;
    short += cost[k] - pay[k];
  }
  const extraSpice = pay.spice - cost.spice;
  if (extraSpice < 0) short += -extraSpice;
  if (extraSpice > 0) {
    // Only the Renegade may overpay spice, and only to stand in for meat or vegetables.
    if (p.chef !== RENEGADE) return false;
    if (extraSpice > cost.meat - pay.meat + (cost.veg - pay.veg)) return false;
    short -= extraSpice;
  }
  return pay.wild === short;
}

// ---------- small helpers ----------
const sumMarkers = (s: State, seat: number) => s.guests.reduce((n, g) => n + s.favor[g][seat], 0);
export const markersLeft = (s: State, seat: number) => MARKERS - sumMarkers(s, seat);
const servingCtx = (): TurnCtx => ({ station: null, prepares: 0, weaverDrink: false, canSearch: false, choice: null, lovedThisTurn: [] });

/** A recipe that can no longer be cooked and served tonight (Wade, 2026-12-15: such cards are never dealt or searched). */
const dead = (s: State, data: GameData, id: string) => { const last = lastRound(data.recipes[id].course); return last < s.round || (last === s.round && s.phase === 'serving'); };
function live(s: State, data: GameData): string | undefined {
  while (s.deck.length) { const id = s.deck.shift()!; if (!dead(s, data, id)) return id; (s.discard ??= []).push(id); }
  return undefined;
}
function drawTo(s: State, p: Player, data: GameData) {
  while (p.hand.length < HAND) { const id = live(s, data); if (!id) break; p.hand.push(id); }
}

function affordable(p: Player, r: Recipe) {
  return defaultPayment(p, effectiveCost(p, r)) !== null;
}

/** The last round in which a course can be served. */
export const lastRound = (c: Course) => { let last = 0; for (let r = 1; r <= ROUNDS; r++) if (openCourses(r).includes(c)) last = r; return last; };

/** Wade, 2026-12-15: a recipe whose course is over leaves the Market at once, and one turned up from the deck
 *  after its course is over is discarded and replaced. Discards leave the game. */
function fillMarket(s: State, data: GameData, say: Say, at?: number) {
  const over = (id: string) => lastRound(data.recipes[id].course) < s.round;
  const gone = s.market.filter(over);
  s.market = s.market.filter((id) => !over(id));
  while (s.market.length < MARKET && s.deck.length) {
    const id = s.deck.shift()!;
    if (over(id)) { gone.push(id); continue; }
    if (at !== undefined && at <= s.market.length) { s.market.splice(at, 0, id); at = undefined; } else s.market.push(id);
  }
  if (gone.length) { (s.discard ??= []).push(...gone); // ??=: tables opened before 2026-12-15 have no pile yet
    say('marketCleared', { recipes: gone }); }
}

// ---------- what may be done now ----------
export function legalActions(s: State, data: GameData): Action[] {
  const out: Action[] = [];
  if (s.phase === 'over') return out;
  if (s.phase === 'draft') {
    for (const p of s.players) if (!p.chef) for (const chef of p.chefOptions) out.push({ type: 'chooseChef', seat: p.seat, chef });
    return out;
  }
  const p = s.players[s.turn];
  const seat = p.seat;
  const ctx = s.ctx;
  if (!ctx) {
    const morning = s.phase === 'morning';
    for (const station of STATIONS) {
      if (morning && station === 'computer') continue;
      const full = !morning && s.spaces[station].length >= capacity(station, s.players.length);
      if (full && !(p.chef === SOUS && !p.sousUsed)) continue;
      if (station === 'fridge') {
        out.push({ type: 'place', seat, station, take: 'meat' }, { type: 'place', seat, station, take: 'dairy' });
      } else if (station === 'computer') {
        out.push({ type: 'place', seat, station }, { type: 'place', seat, station, noTake: true });
      } else out.push({ type: 'place', seat, station });
    }
    return out;
  }
  const choice = ctx.choice;
  if (choice?.kind === 'spare') {
    for (const ingredient of INGREDIENTS) out.push({ type: 'takeIngredient', seat, ingredient });
    return out;
  }
  if (choice?.kind === 'search') {
    out.push({ type: 'searchKeep', seat, keep: null, give: null });
    for (const keep of choice.cards) if (!choice.given?.includes(keep)) for (const give of p.hand) if (!choice.kept?.includes(give)) out.push({ type: 'searchKeep', seat, keep, give });
    return out;
  }
  if (choice) {
    for (const guest of choice.guests) out.push({ type: 'chooseGuest', seat, guest });
    return out;
  }
  if (s.phase === 'serving') {
    const open = openCourses(s.round);
    const poured = drinkServed(p, s.round, data); // Wade, 2026-12-16: one drink per chef per round
    for (const d of p.prepared) { const c = data.recipes[d.id].course; if (open.includes(c) && !(c === 'drink' && poured)) out.push({ type: 'serve', seat, recipe: d.id }); }
  } else {
    const sources: ['hand' | 'market', string[]][] = [['hand', p.hand]];
    if (s.phase !== 'morning') sources.push(['market', s.market]);
    for (const [from, cards] of sources) {
      for (const id of cards) {
        const r = data.recipes[id];
        if (!affordable(p, r)) continue;
        if (ctx.prepares > 0 && r.station === ctx.station) out.push({ type: 'prepare', seat, recipe: id, from });
        if (ctx.weaverDrink && r.course === 'drink') out.push({ type: 'prepare', seat, recipe: id, from, weaver: true });
      }
    }
    if (ctx.canSearch && s.deck.length) out.push({ type: 'search', seat });
  }
  out.push({ type: 'endTurn', seat });
  return out;
}

// ---------- doing it ----------
export function step(state: State, action: Action, data: GameData): { state: State; events: GameEvent[] } {
  const s: State = structuredClone(state);
  const events: GameEvent[] = [];
  const say = (type: string, more: Record<string, unknown> = {}) => events.push({ type, ...more });
  const no = (why: string): never => { throw new RuleError(why); };

  if (action.type === 'adjust') {
    host(s, action, no);
    say('adjusted', { seat: action.seat, what: action.what, delta: action.delta });
    if (s.phase === 'over') s.results = scoreGame(s, data);
    return { state: s, events };
  }
  if (s.phase === 'over') no('The game is over.');
  const p = s.players[action.seat] ?? no('No such seat.');

  if (action.type === 'chooseChef') {
    if (s.phase !== 'draft') no('Chefs are already chosen.');
    if (p.chef) no('You have already chosen a chef.');
    if (!p.chefOptions.includes(action.chef)) no('That chef was not dealt to you.');
    p.chef = action.chef;
    p.chefOptions = [];
    for (const k of data.chefs[action.chef].start) p.inv[k]++;
    say('choseChef', { seat: p.seat, chef: action.chef });
    if (s.players.every((x) => x.chef)) { s.phase = 'morning'; s.turn = s.firstPlayer; say('phase', { phase: 'morning', round: 0 }); }
    return { state: s, events };
  }

  if (s.phase === 'draft') no('Choose a chef first.');
  if (action.seat !== s.turn) no('It is not your turn.');
  one(s, p, action, data, say, no);

  // When ending the turn is the only thing left, end it. Saves a click and keeps the log honest.
  for (;;) {
    if (s.phase === 'over' || !s.ctx) break;
    const options = legalActions(s, data);
    if (options.length !== 1 || options[0].type !== 'endTurn') break;
    endTurn(s, data, say);
  }
  return { state: s, events };
}

export const apply = (state: State, action: Action, data: GameData): State => step(state, action, data).state;

type Say = (type: string, more?: Record<string, unknown>) => void;
type No = (why: string) => never;

function one(s: State, p: Player, action: Exclude<Action, { type: 'adjust' | 'chooseChef' }>, data: GameData, say: Say, no: No) {
  const seat = p.seat;
  const ctx = s.ctx;
  switch (action.type) {
    case 'place': {
      if (s.phase !== 'morning' && s.phase !== 'cooking') no('Chefs are placed in the Morning and the Cooking phase.');
      if (ctx) no('Finish this chef\'s action first.');
      if (p.chefsPlaced >= CHEFS_PER_PLAYER) no('All four of your chefs are placed.');
      const station = action.station;
      if (!STATIONS.includes(station)) no('No such station.');
      const morning = s.phase === 'morning';
      if (morning && station === 'computer') no('The Computer is closed in the Morning.');
      if (!morning && s.spaces[station].length >= capacity(station, s.players.length)) {
        if (!(p.chef === SOUS && !p.sousUsed)) no('That station is full.');
        p.sousUsed = true;
        say('sous', { seat, station });
        say('chef', { seat, chef: p.chef, what: 'a place at a full station' });
      }
      s.spaces[station].push(seat);
      p.chefsPlaced++;
      const gain = (t: Token, n: number) => { p.inv[t] += n; say('took', { seat, token: t, n }); };
      if (station === 'pantry') gain('staple', 2);
      else if (station === 'fridge') {
        if (action.take !== 'meat' && action.take !== 'dairy') no('Choose meat or dairy at the Refrigerator.');
        gain(action.take!, p.chef === ALCHEMIST ? 2 : 1); // Wade, 2026-12-15: 2 of either, not meat only
        if (p.chef === ALCHEMIST) say('chef', { seat, chef: p.chef, what: `a second ${action.take} from the Refrigerator` });
      } else if (station === 'fruitbowl') gain('fruit', 1);
      else if (station === 'spicerack') gain('spice', 1);
      else if (station === 'prep') gain('veg', 1);
      else if (station === 'bar') gain('alcohol', 1);
      else if (station === 'computer' && !action.noTake) gain('wild', 1); // Wade, 2026-12-15: the wild OR a search, not both
      s.ctx = {
        station, prepares: COOKS_AT.includes(station) ? 1 : 0, weaverDrink: p.chef === WEAVER && station === 'bar', // Wade, 2026-12-15: the extra drink is made at the Bar, not after any chef
        canSearch: false, choice: null, lovedThisTurn: [],
      };
      say('placed', { seat, station });
      if (station === 'computer' && action.noTake) beginSearch(s, seat, say, data);
      return;
    }
    case 'prepare': {
      if (!ctx || s.phase === 'serving') no('Place a chef first.');
      if (ctx!.choice) no('Finish your choice first.');
      const r = data.recipes[action.recipe] ?? no('No such recipe.');
      if (action.weaver) {
        if (!ctx!.weaverDrink) no('The extra drink is not available.');
        if (r.course !== 'drink') no('The extra recipe must be a drink.');
      } else {
        if (ctx!.prepares < 1) no('This chef cannot prepare a recipe now.');
        if (r.station !== ctx!.station) no('That recipe needs a different station.');
      }
      const pile = action.from === 'hand' ? p.hand : action.from === 'market' ? s.market : no('Prepare from your hand or the Market.');
      if (action.from === 'market' && s.phase === 'morning') no('The Market is closed in the Morning.');
      const at = pile.indexOf(r.id);
      if (at < 0) no('That recipe is not there.');
      const cost = effectiveCost(p, r);
      const pay = action.pay ?? defaultPayment(p, cost) ?? no('You do not have the ingredients.');
      if (!validPayment(p, cost, pay)) no('Those ingredients do not pay for this recipe.');
      for (const t of TOKENS) p.inv[t] -= pay[t] ?? 0;
      if ((p.chef === DIVA || p.chef === SORCERESS) && INGREDIENTS.some((k) => cost[k] < r.cost[k])) say('chef', { seat, chef: p.chef, what: p.chef === DIVA ? 'this dessert cost less' : 'this ice cream cost less' });
      if (p.chef === RENEGADE && (pay.spice ?? 0) > cost.spice) say('chef', { seat, chef: p.chef, what: 'spice stood in for meat or vegetables' });
      if (action.weaver) say('chef', { seat, chef: p.chef, what: 'a second drink at the Bar' });
      p.prepared.push({ id: r.id, round: s.round });
      if (action.from === 'hand') { p.hand.splice(at, 1); drawTo(s, p, data); }
      else { s.market.splice(at, 1); fillMarket(s, data, say, at); }
      if (action.weaver) ctx!.weaverDrink = false; else ctx!.prepares--;
      say('prepared', { seat, recipe: r.id, from: action.from });
      if (r.power === 'spare') ctx!.choice = { kind: 'spare' };
      if (r.power === 'quick' && !action.weaver) { ctx!.prepares++; say('power', { seat, power: 'quick', recipe: r.id }); }
      return;
    }
    case 'takeIngredient': {
      if (ctx?.choice?.kind !== 'spare') no('There is no ingredient to take.');
      if (!INGREDIENTS.includes(action.ingredient)) no('Choose one of the seven ingredients.');
      p.inv[action.ingredient]++;
      ctx!.choice = null;
      say('power', { seat, power: 'spare', token: action.ingredient });
      return;
    }
    case 'search': {
      if (!ctx || ctx.choice || !ctx.canSearch) no('You cannot Search now.');
      ctx!.canSearch = false;
      beginSearch(s, seat, say, data);
      return;
    }
    case 'searchKeep': {
      const choice = ctx?.choice;
      if (choice?.kind !== 'search') return no('You are not searching.');
      // Wade, 2026-12-16: a search draws 5 and any number may be swapped with the hand, one swap at a time, until "done".
      if (action.keep !== null) {
        const k = choice.cards.indexOf(action.keep);
        const h = action.give === null ? -1 : p.hand.indexOf(action.give);
        if (k < 0 || choice.given?.includes(action.keep)) no('That card was not drawn.');
        if (h < 0 || choice.kept?.includes(action.give!)) no('Swap it with a card from your hand.');
        choice.cards[k] = p.hand[h];
        (choice.given ??= []).push(p.hand[h]);
        (choice.kept ??= []).push(action.keep);
        p.hand[h] = action.keep;
        say('swapped', { seat });
        if (choice.cards.some((id) => !choice.given!.includes(id)) && p.hand.some((id) => !choice.kept!.includes(id))) return;
      } else if (action.give !== null) no('Choose the card to keep.');
      s.deck.push(...choice.cards);
      ctx!.choice = null;
      say('searched', { seat, kept: choice.kept?.length ?? 0 });
      return;
    }
    case 'serve': {
      if (s.phase !== 'serving' || !ctx) no('Dishes are served in the Serving phase.');
      if (ctx!.choice) no('Finish your choice first.');
      const at = p.prepared.findIndex((d) => d.id === action.recipe);
      if (at < 0) no('You have not prepared that dish.');
      const r = data.recipes[action.recipe];
      if (!openCourses(s.round).includes(r.course)) no('That course is not being served this round.');
      if (r.course === 'drink' && drinkServed(p, s.round, data)) no('You have already served a drink this round.');
      const [dish] = p.prepared.splice(at, 1);
      let points = r.points;
      const lovedBy: string[] = [];
      for (const g of s.guests) {
        const guest = data.guests[g];
        if (matches(guest.wontRule, r)) { // won't-have overrides love
          if (s.favor[g][seat] > 0) { s.favor[g][seat]--; say('refused', { seat, guest: g, recipe: r.id, lost: true }); }
          else say('refused', { seat, guest: g, recipe: r.id, lost: false });
        } else if (matches(guest.lovesRule, r) && markersLeft(s, seat) > 0) {
          s.favor[g][seat]++;
          lovedBy.push(g);
          say('loved', { seat, guest: g, recipe: r.id });
        }
      }
      const bonus = (n: number, why: string) => { points += n; say('bonus', { seat, recipe: r.id, n, why }); };
      // Wade, 2026-12-16: food served in the first round its course is open scores 1 more (drinks and desserts never do).
      if (r.course !== 'drink' && (s.round === 3 || s.round === 5)) bonus(1, 'early');
      if (r.power === 'crowd' && lovedBy.length >= 2) bonus(2, 'crowd');
      if (r.power === 'hot' && s.round > 0 && dish.round === s.round) bonus(2, 'hot');
      if (p.chef === SORCERESS && r.station === 'icecream') { bonus(3, 'sorceress'); say('chef', { seat, chef: p.chef, what: '3 extra points for ice cream' }); }
      p.score += points;
      p.served.push({ id: r.id, round: s.round, lovedBy, points });
      say('served', { seat, recipe: r.id, points });
      const have = markersLeft(s, seat) > 0;
      if (r.power === 'search') beginSearch(s, seat, say, data);
      if (r.power === 'pairing' && have) offer(s, seat, 'pairing', [...ctx!.lovedThisTurn], say);
      if (r.power === 'ice' && have) offer(s, seat, 'ice', s.guests.filter((g) => s.favor[g][seat] === 0), say);
      if (r.power === 'second' && have) offer(s, seat, 'second', lovedBy, say);
      for (const g of lovedBy) if (!ctx!.lovedThisTurn.includes(g)) ctx!.lovedThisTurn.push(g);
      return;
    }
    case 'chooseGuest': {
      const choice = ctx?.choice;
      if (!choice || choice.kind === 'spare' || choice.kind === 'search') return no('There is no guest to choose.');
      if (!choice.guests.includes(action.guest)) no('That guest cannot be chosen.');
      s.favor[action.guest][seat]++;
      say('power', { seat, power: choice.kind, guest: action.guest });
      ctx!.choice = null;
      return;
    }
    case 'endTurn': {
      if (!ctx) no('Place a chef first.');
      if (ctx!.choice) no('Finish your choice first.');
      endTurn(s, data, say);
      return;
    }
  }
}

function beginSearch(s: State, seat: number, say: Say, data: GameData) {
  const cards: string[] = [];
  while (cards.length < SEARCH) { const id = live(s, data); if (!id) break; cards.push(id); }
  if (cards.length) s.ctx!.choice = { kind: 'search', cards };
  say('searching', { seat, n: cards.length });
}

/** A marker power: with one possible guest it just happens, with several the player chooses. */
function offer(s: State, seat: number, kind: 'pairing' | 'ice' | 'second', guests: string[], say: Say) {
  if (guests.length === 1) { s.favor[guests[0]][seat]++; say('power', { seat, power: kind, guest: guests[0] }); }
  else if (guests.length > 1) s.ctx!.choice = { kind, guests };
}

function endTurn(s: State, data: GameData, say: Say) {
  const n = s.players.length;
  const p = s.players[s.turn];
  say('endTurn', { seat: p.seat });
  if (s.phase === 'morning') {
    s.ctx = null;
    if (p.chefsPlaced < CHEFS_PER_PLAYER) return; // the same player places the next chef
    s.turn = (s.turn + 1) % n;
    if (s.turn === s.firstPlayer) reset(s, data, say, false);
    return;
  }
  if (s.phase === 'cooking') {
    s.ctx = null;
    s.turn = (s.turn + 1) % n;
    if (s.players.every((x) => x.chefsPlaced >= CHEFS_PER_PLAYER)) {
      if (openCourses(s.round).length) { s.phase = 'serving'; s.turn = s.firstPlayer; s.ctx = servingCtx(); say('phase', { phase: 'serving', round: s.round }); }
      else reset(s, data, say, true);
    }
    return;
  }
  // serving
  s.turn = (s.turn + 1) % n;
  if (s.turn === s.firstPlayer) reset(s, data, say, true);
  else s.ctx = servingCtx();
}

function reset(s: State, data: GameData, say: Say, passToken: boolean) {
  for (const p of s.players) { p.chefsPlaced = 0; p.sousUsed = false; }
  for (const st of STATIONS) s.spaces[st] = [];
  s.ctx = null;
  if (s.round >= ROUNDS) {
    s.phase = 'over';
    s.results = scoreGame(s, data);
    say('phase', { phase: 'over' });
    return;
  }
  if (passToken) s.firstPlayer = (s.firstPlayer + 1) % s.players.length;
  s.round++;
  s.phase = 'cooking';
  s.turn = s.firstPlayer;
  say('phase', { phase: 'cooking', round: s.round });
  fillMarket(s, data, say);
}

function host(s: State, a: Extract<Action, { type: 'adjust' }>, no: No) {
  const p = s.players[a.seat] ?? no('No such seat.');
  if (!Number.isInteger(a.delta) || a.delta === 0) no('Give a whole number to add or take away.');
  if (a.what === 'score') s.adjust[a.seat] += a.delta;
  else if (a.what === 'inventory') {
    if (!TOKENS.includes(a.token)) no('No such ingredient.');
    if (p.inv[a.token] + a.delta < 0) no('That would leave fewer than none.');
    p.inv[a.token] += a.delta;
  } else if (a.what === 'favor') {
    const row = s.favor[a.guest] ?? no('That guest is not at the table.');
    if (row[a.seat] + a.delta < 0) no('That would leave fewer than none.');
    if (a.delta > markersLeft(s, a.seat)) no('That chef has no markers left.');
    row[a.seat] += a.delta;
  } else no('Nothing to adjust.');
}

// ---------- what one player may see ----------
export function viewFor(s: State, seat: number | null) {
  return {
    ...s,
    seed: undefined,
    deck: undefined,
    deckCount: s.deck.length,
    players: s.players.map((p) => (p.seat === seat ? p : { ...p, hand: undefined, handCount: p.hand.length, chefOptions: [] })),
    ctx: s.ctx && s.ctx.choice?.kind === 'search' && s.turn !== seat
      ? { ...s.ctx, choice: { kind: 'search', cards: [], count: s.ctx.choice.cards.length } }
      : s.ctx,
  };
}
