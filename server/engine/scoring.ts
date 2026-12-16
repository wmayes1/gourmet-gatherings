// End-of-night scoring: favourite chef per guest, menu themes, Twins, tiebreaks.
import { INGREDIENTS, TOKENS } from './types.ts';
import type { GameData, Recipe, Result, State } from './types.ts';

/** Points per seat for one guest's markers: most 7, second 3; tie for most 5 each and no second; tie for second 1 each.
 *  Wade, 2026-12-15: a guest's favourite needs at least 2 markers. If the most anyone has is 1, that chef scores as second
 *  (3, or 1 each if tied) and nobody else scores. */
export function guestPoints(markers: number[]): number[] {
  const out = markers.map(() => 0);
  const counts = [...new Set(markers.filter((m) => m > 0))].sort((a, b) => b - a);
  if (!counts.length) return out;
  const top = markers.flatMap((m, i) => (m === counts[0] ? [i] : []));
  if (counts[0] < 2) { for (const i of top) out[i] = top.length > 1 ? 1 : 3; return out; }
  if (top.length > 1) { for (const i of top) out[i] = 5; return out; }
  out[top[0]] = 7;
  if (counts.length > 1) {
    const second = markers.flatMap((m, i) => (m === counts[1] ? [i] : []));
    for (const i of second) out[i] = second.length > 1 ? 1 : 3;
  }
  return out;
}

const FOOD = ['appetizer', 'side', 'main'];
const COURSES = ['appetizer', 'main', 'side', 'dessert', 'drink'];
const firstOf = (s: Recipe[], key: (r: Recipe) => string) => { const seen = new Set<string>(); return s.filter((r) => !seen.has(key(r)) && seen.add(key(r))); };
const continents = (r: Recipe) => r.cuisine.split('/').map((c) => c.trim()).filter(Boolean);
const mostCommon = (lists: string[][]) => {
  const n = new Map<string, number>();
  for (const l of lists) for (const k of new Set(l)) n.set(k, (n.get(k) ?? 0) + 1);
  return Math.max(0, ...n.values());
};

// Themes the digital game can score. The other five (T07, T11, T12, T18, T19) read attributes that are no longer
// on the cards or have unclear wording (design bible, "Menu themes"), so they are left out of the theme deck.
// Theme points were doubled on 2026-12-15 (Wade: themes felt distant; they were about 7% of a score).
export const THEME_SCORERS: Record<string, (served: Recipe[], table: Recipe[]) => number> = {
  T01: (s) => (s.filter((r) => r.course === 'appetizer').length >= 3 ? 10 : 0),
  T02: (s) => (s.filter((r) => r.course === 'side').length >= 3 ? 12 : 0),
  T03: (s) => (s.filter((r) => r.course === 'main').length >= 4 ? 10 : 0),
  T04: (s) => (s.filter((r) => r.course === 'dessert').length >= 5 ? 10 : 0),
  T05: (s) => 2 * s.filter((r) => r.subtitle === 'cocktail').length,
  T06: (s) => 2 * s.filter((r) => /beer|wine/.test(r.subtitle)).length,
  T08: (s) => (s.filter((r) => FOOD.includes(r.course) && r.points >= 5).length >= 2 ? 10 : 0),
  T09: (s) => (s.filter((r) => r.fusion).length >= 3 ? 12 : 0),
  T10: (s) => (s.length > 0 && !s.some((r) => r.fusion) ? 12 : 0), // needs at least one dish served
  T13: (s) => (mostCommon(s.filter((r) => FOOD.includes(r.course)).map((r) => [r.diet])) >= 4 ? 10 : 0),
  T14: (s) => (s.filter((r) => FOOD.includes(r.course) && r.allergens.length === 0).length >= 3 ? 12 : 0),
  T15: (s) => (mostCommon(s.map(continents)) >= 7 ? 10 : 0),
  T16: (s) => (new Set(s.flatMap(continents)).size >= 5 ? 10 : 0),
  T17: (s, table) => 8 * twinPairs(s, table),
  // "5 same ingredient": five dishes that all need the same kind of ingredient.
  T20: (s) => (mostCommon(s.map((r) => INGREDIENTS.filter((k) => r.cost[k] > 0))) >= 8 ? 10 : 0),
  // Added 2026-12-15 (Wade): four themes sized for a seven-round evening.
  T21: (s) => (COURSES.every((c) => s.some((r) => r.course === c && r.points >= 2)) ? 10 : 0), // a dish worth 2+ in every course
  T22: (s) => (s.filter((r) => r.course === 'drink').length >= 5 ? 10 : 0),
  T23: (s) => (s.filter((r) => r.points <= 2).length >= 9 ? 10 : 0),
  T24: (s) => (new Set(s.map((r) => r.station)).size >= 6 ? 10 : 0),
};

/** Twins count when both halves were served by anyone at the table (Wade, 2026-12-15). */
const twinCards = (served: Recipe[], table: Recipe[]) => {
  const names = new Set(table.map((r) => r.name));
  return served.filter((r) => r.twin && names.has(r.twin));
};
/** Pairs this player had a hand in: serving both halves yourself is still one pair. */
function twinPairs(served: Recipe[], table: Recipe[]): number {
  return new Set(twinCards(served, table).map((r) => [r.name, r.twin].sort().join('|'))).size;
}

export function scoreGame(state: State, data: GameData): Result[] {
  const n = state.players.length;
  const guests = Array(n).fill(0);
  for (const g of state.guests) guestPoints(state.favor[g]).forEach((p, i) => (guests[i] += p));
  const table = state.players.flatMap((p) => p.served.map((d) => data.recipes[d.id]));
  const rows: Result[] = state.players.map((p) => {
    const served = p.served.map((s) => data.recipes[s.id]);
    const themes = state.themes.reduce((sum, t) => sum + (THEME_SCORERS[t]?.(served, table) ?? 0), 0);
    const twins = 2 * twinCards(served, table).length;
    const adjust = state.adjust[p.seat];
    return {
      seat: p.seat, dishes: p.score, guests: guests[p.seat], themes, twins, adjust,
      total: p.score + guests[p.seat] + themes + twins + adjust,
      leftovers: TOKENS.reduce((sum, k) => sum + p.inv[k], 0), served: p.served.length, place: 0,
    };
  });
  // Highest total; then fewest leftover ingredients; then most dishes served.
  const order = [...rows].sort((a, b) => b.total - a.total || a.leftovers - b.leftovers || b.served - a.served);
  order.forEach((r, i) => {
    const prev = order[i - 1];
    r.place = prev && prev.total === r.total && prev.leftovers === r.leftovers && prev.served === r.served ? prev.place : i + 1;
  });
  return rows;
}

// ---------- how a player stands on each theme (for the play screen) ----------
export type ThemeProgress = { id: string; have: number; need: number | null; points: number; recipes: string[] };
const biggest = (served: Recipe[], keys: (r: Recipe) => string[]) => {
  const groups = new Map<string, Recipe[]>();
  for (const r of served) for (const k of new Set(keys(r))) groups.set(k, [...(groups.get(k) ?? []), r]);
  return [...groups.values()].sort((a, b) => b.length - a.length)[0] ?? [];
};
/** Which served dishes count toward a theme, and how many are needed (null = scores per dish or pair). */
const THEME_COUNTS: Record<string, (s: Recipe[], table: Recipe[]) => [Recipe[], number | null]> = {
  T01: (s) => [s.filter((r) => r.course === 'appetizer'), 3],
  T02: (s) => [s.filter((r) => r.course === 'side'), 3],
  T03: (s) => [s.filter((r) => r.course === 'main'), 4],
  T04: (s) => [s.filter((r) => r.course === 'dessert'), 5],
  T05: (s) => [s.filter((r) => r.subtitle === 'cocktail'), null],
  T06: (s) => [s.filter((r) => /beer|wine/.test(r.subtitle)), null],
  T08: (s) => [s.filter((r) => FOOD.includes(r.course) && r.points >= 5), 2],
  T09: (s) => [s.filter((r) => r.fusion), 3],
  T10: (s) => [s.filter((r) => r.fusion), 0], // these are the dishes that break it
  T13: (s) => [biggest(s.filter((r) => FOOD.includes(r.course)), (r) => [r.diet]), 4],
  T14: (s) => [s.filter((r) => FOOD.includes(r.course) && r.allergens.length === 0), 3],
  T15: (s) => [biggest(s, continents), 7],
  T16: (s) => { const seen = new Set<string>(); return [s.filter((r) => continents(r).some((c) => !seen.has(c) && seen.add(c))), 5]; },
  T17: (s, table) => [twinCards(s, table), null],
  T20: (s) => [biggest(s, (r) => INGREDIENTS.filter((k) => r.cost[k] > 0)), 8],
  T21: (s) => [firstOf(s.filter((r) => r.points >= 2), (r) => r.course), 5],
  T22: (s) => [s.filter((r) => r.course === 'drink'), 5],
  T23: (s) => [s.filter((r) => r.points <= 2), 9],
  T24: (s) => [firstOf(s, (r) => r.station), 6],
};
export function themeProgress(state: State, data: GameData, seat: number): ThemeProgress[] {
  const table = state.players.flatMap((p) => p.served.map((d) => data.recipes[d.id]));
  const served = state.players[seat].served.map((d) => data.recipes[d.id]);
  return state.themes.map((id) => {
    const [list, need] = THEME_COUNTS[id]?.(served, table) ?? [[], null];
    const have = id === 'T16' ? new Set(served.flatMap(continents)).size : list.length;
    return { id, have, need, points: THEME_SCORERS[id]?.(served, table) ?? 0, recipes: list.map((r) => r.id) };
  });
}

// ---------- would this recipe help with tonight's themes? (for the play screen) ----------
export type ThemeFit = { id: string; breaks?: boolean };
const top = (served: Recipe[], keys: (r: Recipe) => string[]) => {
  const n = new Map<string, number>();
  for (const r of served) for (const k of new Set(keys(r))) n.set(k, (n.get(k) ?? 0) + 1);
  const best = Math.max(0, ...n.values());
  return new Set([...n].filter(([, v]) => v === best).map(([k]) => k));
};
const shares = (r: Recipe, served: Recipe[], keys: (r: Recipe) => string[]) => {
  const mine = keys(r); if (!mine.length) return false;
  const lead = top(served, keys); return mine.some((k) => lead.has(k)); // nothing served yet: no lead, so no mark on every card
};
const THEME_FITS: Record<string, (r: Recipe, served: Recipe[], data: GameData) => boolean> = {
  T01: (r) => r.course === 'appetizer', T02: (r) => r.course === 'side', T03: (r) => r.course === 'main', T04: (r) => r.course === 'dessert',
  T05: (r) => r.subtitle === 'cocktail', T06: (r) => /beer|wine/.test(r.subtitle),
  T08: (r) => FOOD.includes(r.course) && r.points >= 5,
  T09: (r) => r.fusion, T10: (r) => r.fusion, // for T10 a fusion dish breaks the theme
  T13: (r, s) => FOOD.includes(r.course) && shares(r, s.filter((x) => FOOD.includes(x.course)), (x) => [x.diet]),
  T14: (r) => FOOD.includes(r.course) && r.allergens.length === 0,
  T15: (r, s) => shares(r, s, continents),
  T16: (r, s) => { const have = new Set(s.flatMap(continents)); return have.size > 0 && continents(r).some((c) => !have.has(c)); },
  T17: (r) => !!r.twin,
  T20: (r, s) => shares(r, s, (x) => INGREDIENTS.filter((k) => x.cost[k] > 0)),
  T21: (r, s) => r.points >= 2 && !s.some((x) => x.course === r.course && x.points >= 2),
  T22: (r) => r.course === 'drink',
  T23: (r) => r.points <= 2,
  T24: (r, s) => !s.some((x) => x.station === r.station),
};
/** Which of tonight's themes this recipe would count toward for this player, given what they have served so far. */
export function themeFits(state: State, data: GameData, seat: number, recipe: Recipe): ThemeFit[] {
  const served = state.players[seat].served.map((d) => data.recipes[d.id]);
  return state.themes.filter((id) => THEME_FITS[id]?.(recipe, served, data)).map((id) => (id === 'T10' ? { id, breaks: true } : { id }));
}
