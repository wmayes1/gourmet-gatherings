// A game is its setup plus its action log. Undo is a log entry too: it cancels the latest entry not yet cancelled.
import { createHash } from 'node:crypto';
import { setup, step } from './engine.ts';
import type { SetupOptions } from './engine.ts';
import type { Action, GameData, State } from './types.ts';

export type LogEntry = Action | { type: 'undo'; seat: number; note?: string };

/** The actions that still stand once every undo has been taken into account. */
export function standing(log: LogEntry[]): Action[] {
  const out: Action[] = [];
  for (const e of log) {
    if (e.type === 'undo') out.pop();
    else out.push(e);
  }
  return out;
}

export function replay(data: GameData, options: SetupOptions, log: LogEntry[]): State {
  let s = setup(data, options);
  for (const a of standing(log)) s = step(s, a, data).state;
  return s;
}

export const stateHash = (s: State) => createHash('sha256').update(JSON.stringify(s)).digest('hex').slice(0, 16);
