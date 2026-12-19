// Every route. Screens talk only to /api/v1.
import { type DB, all, one, run, now } from './db.ts';
import { callerForToken, createSession, endSession, invite, signInEmail, verifyGoogleIdToken } from './auth.ts';
import { parseCsv } from './engine/data.ts';
import type { GameData } from './engine/types.ts';
import { buildTutorial } from './tutorial.ts';
import { act, adjust, archive, archiveFinished, createGame, leave, listGames, myReview, report, saveReview, sit, start, tableFor, undo, waitForChange } from './games.ts';
import { type Ctx, HttpError, Router, str } from './http.ts';

export type ApiOptions = { data: GameData; powersCsv: string; googleClientId: string | null; devLogin: boolean; secureCookies: boolean };
export const COOKIE = 'gg_session';

export function buildApi(db: DB, opts: ApiOptions): Router {
  const r = new Router();
  const { data } = opts;
  const cards = { ...data, powers: Object.fromEntries(parseCsv(opts.powersCsv).map((p) => [p.key, p])) };

  const signedIn = (ctx: Ctx, playerId: string) => {
    const token = createSession(db, playerId);
    ctx.res.setHeader('set-cookie', `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${180 * 86400}${opts.secureCookies ? '; Secure' : ''}`);
    return { token, me: callerForToken(db, token) }; // the token is also returned for a future native app
  };

  r.get('/api/v1/config', () => ({ googleClientId: opts.googleClientId, devLogin: opts.devLogin }), 'none');
  r.post('/api/v1/auth/google', async (ctx) => {
    if (!opts.googleClientId) throw new HttpError(503, 'Google sign-in is not set up on the server');
    const who = await verifyGoogleIdToken(str(ctx.body.credential, 'credential', { required: true, max: 5000 }), opts.googleClientId);
    return signedIn(ctx, signInEmail(db, who.email, who));
  }, 'none');
  r.post('/api/v1/auth/dev', (ctx) => {
    if (!opts.devLogin) throw new HttpError(404, 'Not found');
    const email = str(ctx.body.email, 'email', { required: true, max: 200 }).toLowerCase();
    if (!one(db, 'SELECT 1 AS x FROM player WHERE email = ?', email)) invite(db, email, '', 'dev'); // local testing only
    return signedIn(ctx, signInEmail(db, email));
  }, 'none');
  r.post('/api/v1/auth/signout', (ctx) => {
    endSession(db, ctx.token);
    ctx.res.setHeader('set-cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
    return { ok: true };
  }, 'none');
  r.get('/api/v1/me', (ctx) => ctx.me);
  r.get('/api/v1/cards', () => cards);
  let tour: ReturnType<typeof buildTutorial> | null = null; // the same for everyone, so built once
  r.get('/api/v1/tutorial', () => (tour ??= buildTutorial(data)));

  // Hosts invite players by email.
  r.get('/api/v1/players', () => all(db, `SELECT id, email, name, picture, role, last_seen_at AS lastSeenAt FROM player WHERE role <> 'removed' ORDER BY role, name`), 'host');
  r.post('/api/v1/players', (ctx) => ({ id: invite(db, str(ctx.body.email, 'email', { required: true, max: 200 }), str(ctx.body.name, 'name', { max: 60 }), ctx.me!.id) }), 'host');
  r.del('/api/v1/players/:id', (ctx) => {
    const p = one(db, 'SELECT role FROM player WHERE id = ?', ctx.params.id);
    if (!p) throw new HttpError(404, 'No such player');
    if (p.role === 'host') throw new HttpError(409, 'Hosts are set on the server (HOST_EMAILS)');
    run(db, `UPDATE player SET role = 'removed' WHERE id = ?`, ctx.params.id);
    run(db, 'DELETE FROM session WHERE player_id = ?', ctx.params.id);
    return { ok: true, at: now() };
  }, 'host');

  r.get('/api/v1/games', (ctx) => listGames(db, ctx.me!, ctx.query.get('archived') === '1'));
  r.post('/api/v1/games/archive-finished', () => archiveFinished(db), 'host');
  r.post('/api/v1/games/:id/archive', (ctx) => archive(db, ctx.params.id, ctx.body?.archived !== false), 'host');
  r.post('/api/v1/games', (ctx) => createGame(db, ctx.me!, ctx.body), 'host');
  r.get('/api/v1/games/:id', (ctx) => tableFor(db, data, ctx.me!, ctx.params.id));
  // Long poll: answers as soon as the table changes, or after 25 seconds.
  r.get('/api/v1/games/:id/wait', async (ctx) => {
    const since = Number(ctx.query.get('since') ?? -1);
    const key = ctx.query.get('seats') ?? '';
    const t = tableFor(db, data, ctx.me!, ctx.params.id);
    if (t.n === since && String(t.seats.length) === key) await waitForChange(ctx.params.id, 25_000);
    return tableFor(db, data, ctx.me!, ctx.params.id);
  });
  r.post('/api/v1/games/:id/join', (ctx) => { sit(db, ctx.me, ctx.params.id); return tableFor(db, data, ctx.me!, ctx.params.id); });
  r.post('/api/v1/games/:id/bots', (ctx) => { sit(db, null, ctx.params.id, true, (['easy', 'normal', 'hard'] as const).find((l) => l === ctx.body.level) ?? 'normal'); return tableFor(db, data, ctx.me!, ctx.params.id); }, 'host');
  r.post('/api/v1/games/:id/leave', (ctx) => {
    const t = tableFor(db, data, ctx.me!, ctx.params.id);
    const seat = ctx.me!.role === 'host' && Number.isInteger(ctx.body.seat) ? ctx.body.seat : t.mySeat;
    if (seat !== null) leave(db, ctx.params.id, seat);
    return tableFor(db, data, ctx.me!, ctx.params.id);
  });
  r.post('/api/v1/games/:id/start', (ctx) => { start(db, data, ctx.params.id, ctx.body); return tableFor(db, data, ctx.me!, ctx.params.id); }, 'host');
  r.post('/api/v1/games/:id/actions', (ctx) => { act(db, data, ctx.me!, ctx.params.id, ctx.body); return tableFor(db, data, ctx.me!, ctx.params.id); });
  r.post('/api/v1/games/:id/undo', (ctx) => { undo(db, data, ctx.me!, ctx.params.id); return tableFor(db, data, ctx.me!, ctx.params.id); }, 'host');
  r.post('/api/v1/games/:id/adjust', (ctx) => { adjust(db, data, ctx.me!, ctx.params.id, ctx.body); return tableFor(db, data, ctx.me!, ctx.params.id); }, 'host');
  r.get('/api/v1/games/:id/review', (ctx) => myReview(db, ctx.me!, ctx.params.id));
  r.post('/api/v1/games/:id/review', (ctx) => saveReview(db, ctx.me!, ctx.params.id, ctx.body));
  r.get('/api/v1/games/:id/report', (ctx) => report(db, data, ctx.params.id), 'host');
  r.get('/api/v1/games/:id/export', (ctx) => report(db, data, ctx.params.id, true), 'host');
  return r;
}
