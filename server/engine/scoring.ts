// End-of-night scoring: favourite chef per guest, menu themes, Twins, tiebreaks.
import { INGREDIENTS, TOKENS } from './types.ts';
import type { GameData, Recipe, Result, State } from './types.ts';

/** Points per seat for one guest's markers: most 7, second 3; tie for most 5 each and no second; tie for second 1 each. */
export function guestPoints(markers: number[]): number[] {
  const out = markers.map(() => 0);
  const counts = [...new Set(markers.filter((m) => m > 0))].sort((a, b) => b - a);
  if (!counts.length) return out;
  const top = markers.flatMap((m, i) => (m === counts[0] ? [i] : []));
  if (top.length > 1) { for (const i of top) out[i] = 5; return out; }
  out[top[0]] = 7;
  if (counts.length > 1) {
    const second = markers.flatMap((m, i) => (m === counts[1] ? [i] : []));
    for (const i of second) out[i] = second.length > 1 ? 1 : 3;
  }
  return out;
}

const FOOD = ['appetizer', 'side', 'main'];
const continents = (r: Recipe) => r.cuisine.split('/').map((c) => c.trim()).filter(Boolean);
const mostCommon = (lists: string[][]) => {
  const n = new Map<string, number>();
  for (const l of lists) for (const k of new Set(l)) n.set(k, (n.get(k) ?? 0) + 1);
  return Math.max(0, ...n.values());
};

// Themes the digital game can score. The other five (T07, T11, T12, T18, T19) read attributes that are no longer
// on the cards or have unclear wording (design bible, "Menu themes"), so they are left out of the theme deck.
export const THEME_SCORERS: Record<string, (served: Recipe[]) => number> = {
  T01: (s) => (s.filter((r) => r.course === 'appetizer').length >= 4 ? 5 : 0),
  T02: (s) => (s.filter((r) => r.course === 'side').length >= 3 ? 8 : 0),
  T03: (s) => (s.filter((r) => r.course === 'main').length >= 5 ? 5 : 0),
  T04: (s) => (s.filter((r) => r.course === 'dessert').length >= 5 ? 5 : 0),
  T05: (s) => s.filter((r) => r.subtitle === 'cocktail').length,
  T06: (s) => s.filter((r) => /beer|wine/.test(r.subtitle)).length,
  T08: (s) => (s.filter((r) => FOOD.includes(r.course) && r.points >= 5).length >= 3 ? 5 : 0),
  T09: (s) => (s.filter((r) => r.fusion).length >= 4 ? 6 : 0),
  T10: (s) => (s.length > 0 && !s.some((r) => r.fusion) ? 10 : 0), // needs at least one dish served
  T13: (s) => (mostCommon(s.filter((r) => FOOD.includes(r.course)).map((r) => [r.diet])) >= 5 ? 5 : 0),
  T14: (s) => (s.filter((r) => FOOD.includes(r.course) && r.allergens.length === 0).length >= 5 ? 6 : 0),
  T15: (s) => (mostCommon(s.map(continents)) >= 5 ? 5 : 0),
  T16: (s) => (new Set(s.flatMap(continents)).size >= 5 ? 5 : 0),
  T17: (s) => 4 * completeTwinPairs(s),
  // "5 same ingredient": five dishes that all need the same kind of ingredient.
  T20: (s) => (mostCommon(s.map((r) => INGREDIENTS.filter((k) => r.cost[k] > 0))) >= 5 ? 5 : 0),
};

function completeTwinPairs(served: Recipe[]): number {
  const names = new Set(served.map((r) => r.name));
  return served.filter((r) => r.twin && names.has(r.twin)).length / 2;
}

export function scoreGame(state: State, data: GameData): Result[] {
  const n = state.players.length;
  const guests = Array(n).fill(0);
  for (const g of state.guests) guestPoints(state.favor[g]).forEach((p, i) => (guests[i] += p));
  const rows: Result[] = state.players.map((p) => {
    const served = p.served.map((s) => data.recipes[s.id]);
    const themes = state.themes.reduce((sum, t) => sum + (THEME_SCORERS[t]?.(served) ?? 0), 0);
    const names = new Set(served.map((r) => r.name));
    const twins = 2 * served.filter((r) => r.twin && names.has(r.twin)).length;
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
