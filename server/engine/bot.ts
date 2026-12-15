// The practice bot. It plays to win in a simple way: pick the dish worth most that it can still serve in time,
// fetch what that dish is missing, cook it, serve it. Pure: the caller supplies the random number.
import { effectiveCost, lastRound, legalActions } from './engine.ts';
import { matches } from './guestRules.ts';
import { themeFits, themeProgress } from './scoring.ts';
import { INGREDIENTS } from './types.ts';
import type { Action, GameData, Ingredient, Player, Recipe, State, Station } from './types.ts';

const GIVES: Partial<Record<Station, Ingredient>> = { pantry: 'staple', fruitbowl: 'fruit', spicerack: 'spice', prep: 'veg', bar: 'alcohol' };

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

export type BotLevel = 'easy' | 'normal' | 'hard';
const RENEGADE = 'C02', WEAVER = 'C03', ALCHEMIST = 'C04', SORCERESS = 'C05';

/** How many chef placements it would take this player to gather what a dish still needs, knowing their chef:
 *  the Pantry gives 2 staples, the Alchemist takes 2 meat, the Weaver 2 alcohol, the Renegade's spare spice
 *  stands in for meat and vegetables. */
function trips(p: Player, r: Recipe): number {
  const lack = missing(p, r);
  const n = (k: Ingredient) => lack.filter((x) => x === k).length;
  let meat = n('meat'), veg = n('veg'), spice = n('spice');
  if (p.chef === RENEGADE) { // spice not needed by this dish can pay for meat or vegetables
    let spare = Math.max(0, p.inv.spice - effectiveCost(p, r).spice);
    const m = Math.min(spare, meat); meat -= m; spare -= m; veg -= Math.min(spare, veg);
  }
  return Math.ceil(n('staple') / 2) + n('dairy') + Math.ceil(meat / (p.chef === ALCHEMIST ? 2 : 1)) + veg + n('fruit') + spice
    + Math.ceil(n('alcohol') / (p.chef === WEAVER ? 2 : 1));
}

/** What a dish is worth to a bot that is trying to win: its table value, plus its share of tonight's themes, plus Twins,
 *  with guests it is fighting over counted for more than guests already won or lost. */
function hardWorth(s: State, r: Recipe, data: GameData, seat: number): number {
  let v = r.points;
  for (const g of s.guests) {
    const guest = data.guests[g];
    const mine = s.favor[g][seat], best = Math.max(0, ...s.favor[g].filter((_, i) => i !== seat));
    const close = Math.abs(mine - best) <= 1 ? 2.2 : mine > best + 2 ? 0.6 : 1.4; // a marker matters most where the race is tight
    if (matches(guest.wontRule, r)) v -= mine > 0 ? close : 0;
    else if (matches(guest.lovesRule, r)) v += close;
  }
  const progress = themeProgress(s, data, seat);
  for (const fit of themeFits(s, data, seat, r)) {
    const pr = progress.find((x) => x.id === fit.id);
    const pts = Number(String(data.themes[fit.id].points).replace('+', '')) || 0;
    if (fit.breaks) v -= pr && pr.have === 0 ? pts / 4 : 0; // do not throw away a theme that is still alive
    else if (pr?.need) v += pr.have >= pr.need ? 0 : (pts / pr.need) * (1 + pr.have / pr.need); // worth more the closer it gets
    else v += pts;
  }
  const chef = s.players[seat].chef;
  if (chef === SORCERESS && r.station === 'icecream') v += 3; // her bonus points
  if (chef === WEAVER && r.course === 'drink') v += 1.5; // her extra drink costs no trip to the bar
  if (r.twin) {
    const out = new Set(s.players.flatMap((p) => [...p.served, ...p.prepared].map((d) => data.recipes[d.id].name)));
    v += out.has(r.twin) ? 4 : 0.5;
  }
  return v;
}

export function botAction(s: State, data: GameData, seat: number, rand: () => number, level: BotLevel = 'normal'): Action | null {
  const options = legalActions(s, data).filter((a) => a.seat === seat);
  if (!options.length) return null;
  const any = <T,>(list: T[]) => list[Math.floor(rand() * list.length)];
  if (level === 'easy') { // the first practice bot: cook or serve when it happens to be able to, otherwise anything
    const keen = options.filter((a) => a.type === 'serve' || a.type === 'prepare');
    return any(keen.length ? keen : options);
  }
  const hard = level === 'hard';
  const value = (r: Recipe) => (hard ? hardWorth(s, r, data, seat) : worth(s, r, data));
  const p = s.players[seat];
  const best = <T extends Action>(list: T[], score: (a: T) => number) => list.reduce((a, b) => (score(b) > score(a) ? b : a));
  const inTime = (r: Recipe) => lastRound(r.course) >= Math.max(s.round, 1);

  if (options[0].type === 'chooseChef') return any(options);
  const guests = options.filter((a) => a.type === 'chooseGuest');
  if (guests.length) {
    if (!hard) return any(guests);
    // put the marker where it changes who is the favourite
    return best(guests, (a) => { const f = s.favor[a.guest]; const lead = Math.max(0, ...f.filter((_, i) => i !== seat)); return -Math.abs(f[seat] + 1 - lead - 0.5); });
  }
  const serves = options.filter((a) => a.type === 'serve');
  if (serves.length) return best(serves, (a) => value(data.recipes[a.recipe]));
  const cooks = options.filter((a) => a.type === 'prepare').filter((a) => inTime(data.recipes[a.recipe]));
  if (cooks.length) return best(cooks, (a) => value(data.recipes[a.recipe]));

  // What to aim for: dishes in hand (and the Market once it opens) that can still be served, nearest to done first.
  const seen = [...p.hand, ...(s.phase === 'morning' ? [] : s.market)].map((id) => data.recipes[id]).filter(inTime);
  const cost = (r: Recipe) => (hard ? trips(p, r) : missing(p, r).length);
  const aims = seen.map((r) => ({ r, lack: missing(p, r), far: cost(r), v: value(r) })).sort((a, b) => b.v / (b.far + 1) - a.v / (a.far + 1));

  const takes = options.filter((a) => a.type === 'takeIngredient');
  if (takes.length) {
    const want = aims.find((a) => a.lack.length)?.lack[0];
    return takes.find((a) => a.ingredient === want) ?? any(takes);
  }
  const keeps = options.filter((a) => a.type === 'searchKeep');
  if (keeps.length) {
    const none = keeps.find((a) => a.keep === null) ?? keeps[0];
    if (!hard) return none;
    // swap the weakest card in hand for the strongest one found, if that is an improvement
    const score = (id: string | null) => (id && inTime(data.recipes[id]) ? value(data.recipes[id]) / (missing(p, data.recipes[id]).length + 1) : -1);
    const swap = best(keeps.filter((a) => a.keep !== null), (a) => score(a.keep) - score(a.give));
    return swap && score(swap.keep) > score(swap.give) + 0.3 ? swap : none;
  }
  if (hard) { const look = options.find((a) => a.type === 'search'); if (look) return look; }

  const places = options.filter((a) => a.type === 'place');
  if (places.length) {
    // The Spirit Weaver makes a drink for free wherever she stands, so a ready drink is no reason to go to the bar.
    const ready = aims.filter((a) => !a.far && !a.lack.length || (hard && p.chef === RENEGADE && !a.far)).filter((a) => !(hard && p.chef === WEAVER && a.r.course === 'drink'));
    const cook = ready.map((a) => places.find((pl) => pl.station === a.r.station)).find(Boolean);
    if (cook) return cook;
    // A hand with nothing servable left in it is worth a trip to the cookbook.
    const desk = places.find((pl) => pl.station === 'computer' && !pl.noTake);
    if (hard && desk && s.phase !== 'morning' && p.hand.every((id) => !inTime(data.recipes[id]))) return desk;
    for (const aim of aims) {
      for (const k of aim.lack) {
        if (hard && p.chef === RENEGADE && (k === 'meat' || k === 'veg')) { const rack = places.find((pl) => pl.station === 'spicerack'); if (rack && !places.some((pl) => (pl.station === 'fridge' ? pl.take === k : GIVES[pl.station] === k))) return rack; }
        const go = places.find((pl) => (pl.station === 'fridge' ? pl.take === k : GIVES[pl.station] === k));
        if (go) return go;
      }
    }
    return desk ?? any(places);
  }
  return options.find((a) => a.type === 'endTurn') ?? any(options);
}
