import { useCallback, useEffect, useState } from 'react';

export async function api<T = any>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/v1${path}`, {
      method, credentials: 'same-origin',
      headers: { 'content-type': 'application/json', 'x-gourmet': '1' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("Can't reach the server. Check your connection.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw Object.assign(new Error(typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`), { status: res.status });
  return data as T;
}

/** Load a path once; `reload` fetches it again. */
export function useLoad<T>(path: string | null) {
  const [data, setData] = useState<T | undefined>();
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(() => {
    if (!path) return;
    api<T>('GET', path).then((d) => { setData(d); setError(null); }).catch((e) => setError((e as Error).message));
  }, [path]);
  useEffect(reload, [reload]);
  return { data, error, reload, setData };
}

// ---- shapes (the server's engine types, as the screens need them) ----
export type Token = 'staple' | 'dairy' | 'meat' | 'veg' | 'fruit' | 'spice' | 'alcohol' | 'wild';
export const INGREDIENTS: Token[] = ['staple', 'dairy', 'meat', 'veg', 'fruit', 'spice', 'alcohol'];
export const TOKENS: Token[] = [...INGREDIENTS, 'wild'];
export type Recipe = { id: string; name: string; subtitle: string; course: string; points: number; station: string; cost: Record<string, number>; diet: string; cuisine: string; fusion: boolean; allergens: string[]; power: string; twin: string; quote: string; art: string };
export type Cards = {
  recipes: Record<string, Recipe>;
  guests: Record<string, { id: string; name: string; loves: string; wont: string }>;
  chefs: Record<string, { id: string; name: string; ability: string; start: string[] }>;
  themes: Record<string, { id: string; name: string; condition: string; points: string }>;
  powers: Record<string, { key: string; name: string; timing: string; text: string }>;
};
export type Action = { type: string; seat: number; [k: string]: any };
export type PlayerView = { seat: number; chef: string | null; chefOptions: string[]; inv: Record<Token, number>; hand?: string[]; handCount?: number; prepared: { id: string; round: number }[]; served: { id: string; round: number; lovedBy: string[]; points: number }[]; score: number; chefsPlaced: number };
export type Result = { seat: number; dishes: number; guests: number; themes: number; twins: number; adjust: number; total: number; leftovers: number; served: number; place: number };
export type View = {
  phase: 'draft' | 'morning' | 'cooking' | 'serving' | 'over'; round: number; firstPlayer: number; turn: number; players: PlayerView[];
  deckCount: number; market: string[]; guests: string[]; themes: string[]; spaces: Record<string, number[]>; favor: Record<string, number[]>;
  adjust: number[]; results: Result[] | null;
  ctx: null | { station: string | null; prepares: number; weaverDrink: boolean; canSearch: boolean; choice: null | { kind: string; cards?: string[]; given?: string[]; kept?: string[]; guests?: string[] } };
};
export type SeatInfo = { seat: number; name: string; bot: boolean; picture: string | null; me?: boolean };
export type Table = {
  id: string; name: string; status: 'lobby' | 'playing' | 'finished'; chefs: boolean; n: number; isHost: boolean; mySeat: number | null; reviewed: boolean;
  themeProgress: { id: string; have: number; need: number | null; points: number; recipes: string[] }[];
  seats: SeatInfo[]; view: View | null; legal: Action[]; reactions: Record<string, { loves: string[]; wont: string[]; themes?: { id: string; breaks?: boolean }[] }>;
  feed: { n: number; at: string; seat: number | null; events: { type: string; [k: string]: any }[] }[]; guestPoints: Record<string, number[]>;
};
export type Me = { id: string; role: 'host' | 'player'; name: string; email: string; picture: string | null };
