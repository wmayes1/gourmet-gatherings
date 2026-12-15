// The practice bot. It plays to win in a simple way: pick the dish worth most that it can still serve in time,
// fetch what that dish is missing, cook it, serve it. Pure: the caller supplies the random number.
import { effectiveCost, legalActions, openCourses, ROUNDS } from './engine.ts';
import { matches } from './guestRules.ts';
import { INGREDIENTS } from './types.ts';
import type { Action, Course, GameData, Ingredient, Player, Recipe, State, Station } from './types.ts';

const GIVES: Partial<Record<Station, Ingredient>> = { pantry: 'staple', fruitbowl: 'fruit', spicerack: 'spice', prep: 'veg', bar: 'alcohol' };
const lastRound = (c: Course) => { let last = 0; for (let r = 1; r <= ROUNDS; r++) if (openCourses(r).includes(c)) last = r; return last; };

/** How much a dish is worth to this table: its points, plus a marker for each guest who loves it, less for each who won't have it. */
export function worth(s: State, r: Recipe, data: GameData): number {
  let v = r.points;
  for (const g of s.guests) {
    const guest = data.guests[g];
    if (matches(guest.wontRule, r)) v -= 1;
    else if (matches(guest.lovesRule, r)) v += 1.5;
  }
  return v;
}

function missing(p: Player, r: Recipe): Ingredient[] {
  const cost = effectiveCost(p, r);
  const out: Ingredient[] = [];
  let wild = p.inv.wild;
  for (const k of INGREDIENTS) for (let n = p.inv[k]; n < cost[k]; n++) { if (wild > 0) wild--; else out.push(k); }
  return out;
}

export function botAction(s: State, data: GameData, seat: number, rand: () => number): Action | null {
  const options = legalActions(s, data).filter((a) => a.seat === seat);
  if (!options.length) return null;
  const any = <T,>(list: T[]) => list[Math.floor(rand() * list.length)];
  const p = s.players[seat];
  const best = <T extends Action>(list: T[], score: (a: T) => number) => list.reduce((a, b) => (score(b) > score(a) ? b : a));
  const inTime = (r: Recipe) => lastRound(r.course) >= Math.max(s.round, 1);

  if (options[0].type === 'chooseChef' || options[0].type === 'chooseGuest') return any(options);
  const serves = options.filter((a) => a.type === 'serve');
  if (serves.length) return best(serves, (a) => worth(s, data.recipes[a.recipe], data));
  const cooks = options.filter((a) => a.type === 'prepare').filter((a) => inTime(data.recipes[a.recipe]));
  if (cooks.length) return best(cooks, (a) => worth(s, data.recipes[a.recipe], data));

  // What to aim for: dishes in hand (and the Market once it opens) that can still be served, nearest to done first.
  const seen = [...p.hand, ...(s.phase === 'morning' ? [] : s.market)].map((id) => data.recipes[id]).filter(inTime);
  const aims = seen.map((r) => ({ r, lack: missing(p, r), v: worth(s, r, data) })).sort((a, b) => b.v / (b.lack.length + 1) - a.v / (a.lack.length + 1));

  const takes = options.filter((a) => a.type === 'takeIngredient');
  if (takes.length) {
    const want = aims.find((a) => a.lack.length)?.lack[0];
    return takes.find((a) => a.ingredient === want) ?? any(takes);
  }
  const keeps = options.filter((a) => a.type === 'searchKeep');
  if (keeps.length) return keeps.find((a) => a.keep === null) ?? keeps[0];

  const places = options.filter((a) => a.type === 'place');
  if (places.length) {
    const ready = aims.filter((a) => !a.lack.length);
    const cook = ready.map((a) => places.find((pl) => pl.station === a.r.station)).find(Boolean);
    if (cook) return cook;
    for (const aim of aims) {
      for (const k of aim.lack) {
        const go = places.find((pl) => (pl.station === 'fridge' ? pl.take === k : GIVES[pl.station] === k));
        if (go) return go;
      }
    }
    const wild = places.find((pl) => pl.station === 'computer' && !pl.noTake);
    return wild ?? any(places);
  }
  return options.find((a) => a.type === 'endTurn') ?? any(options);
}
