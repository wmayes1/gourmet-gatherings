// Tables: lobby, seats, play, the action log, host undo and adjust, practice bots, reviews, and the export.
import { randomInt } from 'node:crypto';
import { type DB, all, json, now, one, run, tx, uuid } from './db.ts';
import { botAction, type BotLevel } from './engine/bot.ts';
import { legalActions, setup, step, viewFor } from './engine/engine.ts';
import type { SetupOptions } from './engine/engine.ts';
import { matches } from './engine/guestRules.ts';
import { replay, stateHash } from './engine/replay.ts';
import type { LogEntry } from './engine/replay.ts';
import { guestPoints, themeFits, themeProgress } from './engine/scoring.ts';
import { RuleError } from './engine/types.ts';
import type { Action, GameData, GameEvent, State } from './engine/types.ts';
import { HttpError, type Me, str } from './http.ts';

export const MAX_SEATS = 5;
const FEED = 60;

// Anyone waiting for a table to change (long poll).
const waiting = new Map<string, Set<() => void>>();
function changed(gameId: string) {
  const set = waiting.get(gameId);
  if (!set) return;
  waiting.delete(gameId);
  for (const f of set) f();
}
export function waitForChange(gameId: string, ms: number): Promise<void> {
  return new Promise((resolve) => {
    const set = waiting.get(gameId) ?? new Set();
    waiting.set(gameId, set);
    const done = () => { clearTimeout(timer); set.delete(done); resolve(); };
    const timer = setTimeout(done, ms);
    set.add(done);
  });
}

type Game = { id: string; name: string; status: 'lobby' | 'playing' | 'finished'; created_by: string; chefs: number; setup: string | null; state: string | null; created_at: string; started_at: string | null; finished_at: string | null };

function getGame(db: DB, id: string): Game {
  return (one(db, 'SELECT * FROM game WHERE id = ?', id) as Game | undefined) ?? (() => { throw new HttpError(404, 'No such table'); })();
}
// seat.bot: 0 = a person, 1 = normal bot, 2 = easy, 3 = hard (1 was the only kind before 2026-12-15).
const LEVELS: Record<number, BotLevel> = { 1: 'normal', 2: 'easy', 3: 'hard' };
const LEVEL_CODE: Record<BotLevel, number> = { normal: 1, easy: 2, hard: 3 };
type Seat = { seat: number; bot: boolean; level: BotLevel | null; playerId: string | null; name: string; picture: string | null };
const seatsOf = (db: DB, gameId: string): Seat[] => all(db,
  `SELECT s.seat, s.bot, s.player_id AS playerId, p.name, p.picture FROM seat s LEFT JOIN player p ON p.id = s.player_id
    WHERE s.game_id = ? ORDER BY s.seat`, gameId)
  .map((s) => ({ seat: s.seat, bot: !!s.bot, level: s.bot ? LEVELS[s.bot] ?? 'normal' : null, playerId: s.playerId,
    name: s.bot ? `${{ easy: 'Easy', normal: 'Practice', hard: 'Hard' }[LEVELS[s.bot] ?? 'normal']} bot ${s.seat + 1}` : s.name, picture: s.picture ?? null }));
const version = (db: DB, gameId: string) => Number(one(db, 'SELECT COUNT(*) AS n FROM action_log WHERE game_id = ?', gameId)!.n);
const logOf = (db: DB, gameId: string) => all(db, 'SELECT * FROM action_log WHERE game_id = ? ORDER BY n', gameId);

/** The tables on the Tables page. Archived ones are left out; a host can ask for those instead. */
export function listGames(db: DB, me: Me, archived = false) {
  const rows = me.role === 'host'
    ? all(db, `SELECT * FROM game WHERE archived_at IS ${archived ? 'NOT NULL' : 'NULL'} ORDER BY created_at DESC LIMIT ${archived ? 500 : 100}`)
    : archived ? []
    : all(db, `SELECT g.* FROM game g WHERE g.archived_at IS NULL AND (g.status = 'lobby' OR EXISTS (SELECT 1 FROM seat s WHERE s.game_id = g.id AND s.player_id = ?))
                ORDER BY g.created_at DESC LIMIT 100`, me.id);
  return rows.map((g) => {
    const seats = seatsOf(db, g.id);
    return {
      id: g.id, name: g.name, status: g.status, chefs: !!g.chefs, createdAt: g.created_at, finishedAt: g.finished_at, archived: !!g.archived_at,
      seats: seats.map((s) => ({ seat: s.seat, name: s.name, bot: s.bot, picture: s.picture })),
      mine: seats.some((s) => s.playerId === me.id),
      reviewed: !!one(db, 'SELECT 1 AS x FROM review WHERE game_id = ? AND player_id = ?', g.id, me.id),
    };
  });
}

/** Put a table away, or bring it back. It only changes where the table is listed; its log, reviews and export are kept. */
export function archive(db: DB, gameId: string, on: boolean) {
  if (!one(db, 'SELECT 1 AS x FROM game WHERE id = ?', gameId)) throw new HttpError(404, 'No such table');
  run(db, 'UPDATE game SET archived_at = ? WHERE id = ?', on ? now() : null, gameId);
  return { id: gameId, archived: on };
}
/** Put away every finished table at once. Returns the ids, so it can be undone. */
export function archiveFinished(db: DB) {
  const ids = all(db, `SELECT id FROM game WHERE status = 'finished' AND archived_at IS NULL`).map((g) => g.id as string);
  for (const id of ids) run(db, 'UPDATE game SET archived_at = ? WHERE id = ?', now(), id);
  return { ids };
}

export function createGame(db: DB, me: Me, body: any) {
  const id = uuid();
  const name = str(body.name, 'name', { max: 60 }) || `Dinner on ${new Date().toISOString().slice(0, 10)}`;
  run(db, 'INSERT INTO game (id, name, created_by, chefs, created_at) VALUES (?, ?, ?, ?, ?)', id, name, me.id, body.chefs === false ? 0 : 1, now());
  return { id };
}

export function sit(db: DB, me: Me | null, gameId: string, bot = false, level: BotLevel = 'normal') {
  const g = getGame(db, gameId);
  if (g.status !== 'lobby') throw new HttpError(409, 'That table has already started');
  const seats = seatsOf(db, gameId);
  if (!bot && seats.some((s) => s.playerId === me!.id)) return;
  if (seats.length >= MAX_SEATS) throw new HttpError(409, 'That table is full');
  run(db, 'INSERT INTO seat (game_id, seat, player_id, bot) VALUES (?, ?, ?, ?)', gameId, seats.length, bot ? null : me!.id, bot ? LEVEL_CODE[level] ?? 1 : 0);
  changed(gameId);
}

export function leave(db: DB, gameId: string, seat: number) {
  const g = getGame(db, gameId);
  if (g.status !== 'lobby') throw new HttpError(409, 'That table has already started');
  tx(db, () => {
    run(db, 'DELETE FROM seat WHERE game_id = ? AND seat = ?', gameId, seat);
    // Close the gap so seats stay 0..n-1.
    all(db, 'SELECT seat FROM seat WHERE game_id = ? ORDER BY seat', gameId)
      .forEach((s, i) => { if (s.seat !== i) run(db, 'UPDATE seat SET seat = ? WHERE game_id = ? AND seat = ?', i, gameId, s.seat); });
  });
  changed(gameId);
}

function append(db: DB, gameId: string, playerId: string | null, seat: number | null, entry: LogEntry, events: GameEvent[], state: State) {
  run(db, 'INSERT INTO action_log (game_id, n, at, player_id, seat, action, events, hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    gameId, version(db, gameId) + 1, now(), playerId, seat, JSON.stringify(entry), JSON.stringify(events), stateHash(state));
  const over = state.phase === 'over';
  run(db, `UPDATE game SET state = ?, status = ?, finished_at = ? WHERE id = ?`,
    JSON.stringify(state), over ? 'finished' : 'playing', over ? now() : null, gameId);
}

export function start(db: DB, data: GameData, gameId: string, body: any) {
  const g = getGame(db, gameId);
  if (g.status !== 'lobby') throw new HttpError(409, 'That table has already started');
  const seats = seatsOf(db, gameId);
  if (seats.length < 2) throw new HttpError(409, 'A table needs at least 2 chefs. Add a friend or a practice bot.');
  const first = Number.isInteger(body.firstPlayer) && body.firstPlayer >= 0 && body.firstPlayer < seats.length ? body.firstPlayer : randomInt(seats.length);
  const options: SetupOptions = { players: seats.length, seed: randomInt(2 ** 31), chefs: !!g.chefs, firstPlayer: first };
  const state = setup(data, options);
  tx(db, () => {
    run(db, `UPDATE game SET setup = ?, state = ?, status = 'playing', started_at = ? WHERE id = ?`, JSON.stringify(options), JSON.stringify(state), now(), gameId);
    botsPlay(db, data, gameId);
  });
  changed(gameId);
}

/** One move from a player at the table. The seat always comes from who is signed in, never from the request. */
export function act(db: DB, data: GameData, me: Me, gameId: string, body: any) {
  const g = getGame(db, gameId);
  if (g.status !== 'playing') throw new HttpError(409, g.status === 'lobby' ? 'The table has not started' : 'The game is over');
  const seat = seatsOf(db, gameId).find((s) => s.playerId === me.id)?.seat;
  if (seat === undefined) throw new HttpError(403, 'You are not seated at this table');
  const action = { ...(body.action ?? {}), seat } as Action;
  if (typeof action.type !== 'string' || action.type === 'adjust') throw new HttpError(400, 'Not a move');
  tx(db, () => {
    apply(db, data, gameId, me.id, action);
    botsPlay(db, data, gameId);
  });
  changed(gameId);
}

function apply(db: DB, data: GameData, gameId: string, playerId: string | null, action: Action) {
  const state = json<State | null>(getGame(db, gameId).state, null)!;
  try {
    const out = step(state, action, data);
    append(db, gameId, playerId, action.seat, action, out.events, out.state);
  } catch (e) {
    if (e instanceof RuleError) throw new HttpError(409, e.message);
    throw e;
  }
}

/** Practice bots take their turns straight away: see engine/bot.ts. */
function botsPlay(db: DB, data: GameData, gameId: string) {
  const levels = new Map(seatsOf(db, gameId).filter((s) => s.bot).map((s) => [s.seat, s.level ?? 'normal']));
  const bots = new Set(levels.keys());
  if (!bots.size) return;
  for (let guard = 0; guard < 2000; guard++) {
    const state = json<State | null>(getGame(db, gameId).state, null)!;
    const seat = legalActions(state, data).find((a) => bots.has(a.seat))?.seat;
    if (seat === undefined) return;
    apply(db, data, gameId, null, botAction(state, data, seat, () => randomInt(1 << 30) / (1 << 30), levels.get(seat))!);
  }
}

/** Host: take back the latest move that still stands (bot moves after a person's move go with it). */
export function undo(db: DB, data: GameData, me: Me, gameId: string) {
  const g = getGame(db, gameId);
  if (!g.setup) throw new HttpError(409, 'Nothing to undo yet');
  const bots = new Set(seatsOf(db, gameId).filter((s) => s.bot).map((s) => s.seat));
  tx(db, () => {
    for (let guard = 0; guard < 2000; guard++) {
      const rows = logOf(db, gameId);
      const entries = rows.map((r) => json<LogEntry>(r.action, { type: 'undo', seat: 0 }));
      // Which row is the latest one still standing?
      const stack: number[] = [];
      entries.forEach((e, i) => { if (e.type === 'undo') stack.pop(); else stack.push(i); });
      if (!stack.length) { if (guard === 0) throw new HttpError(409, 'Nothing to undo'); return; }
      const last = rows[stack.at(-1)!];
      const entry: LogEntry = { type: 'undo', seat: last.seat ?? 0 };
      const state = replay(data, json<SetupOptions>(g.setup, {} as SetupOptions), [...entries, entry]);
      append(db, gameId, me.id, last.seat, entry, [{ type: 'undone', seat: last.seat ?? undefined }], state);
      if (last.player_id !== null || !bots.has(last.seat)) return; // stop once a person's move has been taken back
    }
  });
  changed(gameId);
}

/** Host: fix a score, an inventory or a guest's markers by hand. Logged like any move. */
export function adjust(db: DB, data: GameData, me: Me, gameId: string, body: any) {
  const g = getGame(db, gameId);
  if (!g.state) throw new HttpError(409, 'The table has not started');
  const note = str(body.note, 'note', { max: 200 });
  const action = { type: 'adjust', seat: Number(body.seat), what: body.what, delta: Number(body.delta), token: body.token, guest: body.guest, note } as Action;
  tx(db, () => apply(db, data, gameId, me.id, action));
  changed(gameId);
}

// ---------- what a player sees ----------
export function tableFor(db: DB, data: GameData, me: Me, gameId: string) {
  const g = getGame(db, gameId);
  const seats = seatsOf(db, gameId);
  const mySeat = seats.find((s) => s.playerId === me.id)?.seat ?? null;
  const base = {
    id: g.id, name: g.name, status: g.status, chefs: !!g.chefs, n: version(db, gameId), isHost: me.role === 'host', mySeat,
    seats: seats.map((s) => ({ seat: s.seat, name: s.name, bot: s.bot, picture: s.picture, me: s.playerId === me.id })),
    reviewed: !!one(db, 'SELECT 1 AS x FROM review WHERE game_id = ? AND player_id = ?', g.id, me.id),
  };
  const state = json<State | null>(g.state, null);
  if (!state) return { ...base, view: null, legal: [], reactions: {}, feed: [], guestPoints: {}, themeProgress: [] };
  const view = viewFor(state, mySeat);
  // How each guest at the table reacts to every recipe this player can see.
  const visible = new Set<string>([...state.market, ...(mySeat === null ? [] : state.players[mySeat].hand),
    ...state.players.flatMap((p) => [...p.prepared.map((d) => d.id), ...p.served.map((d) => d.id)]),
    ...(state.ctx?.choice?.kind === 'search' && state.turn === mySeat ? state.ctx.choice.cards : [])]);
  const reactions: Record<string, { loves: string[]; wont: string[]; themes: { id: string; breaks?: boolean }[] }> = {};
  for (const id of visible) {
    const r = data.recipes[id];
    const wont = state.guests.filter((gid) => matches(data.guests[gid].wontRule, r));
    reactions[id] = { wont, loves: state.guests.filter((gid) => !wont.includes(gid) && matches(data.guests[gid].lovesRule, r)),
      themes: mySeat === null ? [] : themeFits(state, data, mySeat, r) };
  }
  const feed = all(db, 'SELECT n, at, seat, events FROM action_log WHERE game_id = ? ORDER BY n DESC LIMIT ?', gameId, FEED)
    .reverse().map((r) => ({ n: r.n, at: r.at, seat: r.seat, events: json<GameEvent[]>(r.events, []) }));
  return {
    ...base, view, reactions, feed,
    themeProgress: mySeat === null ? [] : themeProgress(state, data, mySeat),
    legal: mySeat === null ? [] : legalActions(state, data).filter((a) => a.seat === mySeat),
    guestPoints: Object.fromEntries(state.guests.map((gid) => [gid, guestPoints(state.favor[gid])])), // if the night ended now
  };
}

// ---------- reviews ----------
const SCALES = ['fun', 'choices', 'guests', 'clarity', 'pace'] as const;
const PICKS: Record<string, string[]> = { length: ['too short', 'about right', 'too long'], again: ['yes', 'maybe', 'no'] };
const NOTES = ['best', 'confusing', 'change'] as const;

export function saveReview(db: DB, me: Me, gameId: string, body: any) {
  const g = getGame(db, gameId);
  if (g.status === 'lobby') throw new HttpError(409, 'Play first, then review');
  if (!seatsOf(db, gameId).some((s) => s.playerId === me.id)) throw new HttpError(403, 'Only the chefs at this table can review it');
  const a: Record<string, unknown> = {};
  for (const k of SCALES) {
    const v = body[k];
    if (v === undefined || v === null || v === '') continue;
    if (!Number.isInteger(v) || v < 1 || v > 5) throw new HttpError(400, `${k} is a score from 1 to 5`);
    a[k] = v;
  }
  for (const [k, options] of Object.entries(PICKS)) if (options.includes(body[k])) a[k] = body[k];
  for (const k of NOTES) { const s = str(body[k], k, { max: 2000 }); if (s) a[k] = s; }
  run(db, `INSERT INTO review (game_id, player_id, at, answers) VALUES (?, ?, ?, ?)
           ON CONFLICT (game_id, player_id) DO UPDATE SET at = excluded.at, answers = excluded.answers`, gameId, me.id, now(), JSON.stringify(a));
  return a;
}

export const myReview = (db: DB, me: Me, gameId: string) =>
  json(one(db, 'SELECT answers FROM review WHERE game_id = ? AND player_id = ?', gameId, me.id)?.answers, null);

// ---------- the host's comparison: what happened at the table next to what each player said ----------
export function report(db: DB, data: GameData, gameId: string, full = false) {
  const g = getGame(db, gameId);
  const state = json<State | null>(g.state, null);
  const seats = seatsOf(db, gameId);
  const rows = logOf(db, gameId);
  const reviews = Object.fromEntries(all(db, 'SELECT player_id, at, answers FROM review WHERE game_id = ?', gameId).map((r) => [r.player_id, json(r.answers, {})]));
  // Thinking time: the gap before each of a seat's moves, capped so a tea break does not count.
  const think = seats.map(() => ({ moves: 0, ms: 0 }));
  let prev = g.started_at ? Date.parse(g.started_at) : 0;
  let undos = 0, adjusts = 0;
  for (const r of rows) {
    const t = Date.parse(r.at);
    const type = json<{ type?: string }>(r.action, {}).type;
    if (type === 'undo') undos++;
    else if (type === 'adjust') adjusts++;
    else if (r.seat !== null && think[r.seat]) { think[r.seat].moves++; think[r.seat].ms += Math.min(t - prev, 300_000); }
    prev = t;
  }
  const players = seats.map((s) => {
    const p = state?.players[s.seat];
    const result = state?.results?.find((r) => r.seat === s.seat) ?? null;
    return {
      seat: s.seat, name: s.name, bot: s.bot, chef: p?.chef ? data.chefs[p.chef].name : null, result,
      served: p?.served.length ?? 0, wasted: state?.phase === 'over' ? p?.prepared.length ?? 0 : null,
      loved: p?.served.reduce((n, d) => n + d.lovedBy.length, 0) ?? 0,
      markers: state ? state.guests.reduce((n, gid) => n + state.favor[gid][s.seat], 0) : 0,
      favourites: state ? state.guests.filter((gid) => guestPoints(state.favor[gid])[s.seat] >= 5).length : 0,
      moves: think[s.seat].moves, minutesThinking: Math.round(think[s.seat].ms / 6000) / 10,
      review: s.playerId ? reviews[s.playerId] ?? null : null,
    };
  });
  const out = {
    id: g.id, name: g.name, status: g.status, rules: '0.2', chefs: !!g.chefs, startedAt: g.started_at, finishedAt: g.finished_at,
    minutes: g.started_at && g.finished_at ? Math.round((Date.parse(g.finished_at) - Date.parse(g.started_at)) / 60000) : null,
    guests: state?.guests.map((gid) => ({ id: gid, name: data.guests[gid].name, markers: state.favor[gid] })) ?? [],
    themes: state?.themes.map((t) => data.themes[t].name) ?? [],
    undos, adjusts, players,
  };
  if (!full) return out;
  return {
    ...out, setup: json(g.setup, null),
    log: rows.map((r) => ({ n: r.n, at: r.at, seat: r.seat, action: json(r.action, null), hash: r.hash })),
  };
}
