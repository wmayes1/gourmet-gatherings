import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AddressInfo } from 'node:net';
import { createApp } from '../main.ts';

async function boot(tc: { after: (f: () => void) => void }) {
  const { server, db } = createApp({ dbFile: ':memory:', webDir: 'web/dist', artDir: 'print/art', hostEmails: ['host@example.com'], googleClientId: null, devLogin: true, secureCookies: false });
  await new Promise<void>((r) => server.listen(0, r));
  tc.after(() => { server.closeAllConnections(); server.close(); db.close(); });
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v1`;
  const client = async (email: string) => {
    const res = await fetch(`${base}/auth/dev`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-gourmet': '1' }, body: JSON.stringify({ email }) });
    const { token } = await res.json() as { token: string };
    return async (method: string, path: string, body?: unknown) => {
      const r = await fetch(base + path, { method, headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
      return { status: r.status, data: await r.json() as any };
    };
  };
  return { base, client };
}

test('sign-in is needed, and only hosts can open a table or invite', async (tc) => {
  const { base, client } = await boot(tc);
  assert.equal((await fetch(`${base}/games`)).status, 401);
  assert.equal((await fetch(`${base}/games`, { method: 'POST', headers: { cookie: 'gg_session=x' } })).status, 401);
  const host = await client('host@example.com');
  const friend = await client('friend@example.com');
  assert.equal((await host('GET', '/me')).data.role, 'host');
  assert.equal((await friend('GET', '/me')).data.role, 'player');
  assert.equal((await friend('POST', '/games', {})).status, 403);
  assert.equal((await friend('GET', '/players')).status, 403);
  assert.equal((await host('POST', '/players', { email: 'new@example.com' })).status, 200);
  assert.equal((await host('POST', '/players', { email: 'nope' })).status, 400);
});

test('a table: join, start, play by the rules, undo, adjust, review, report', async (tc) => {
  const { client } = await boot(tc);
  const host = await client('host@example.com');
  const friend = await client('friend@example.com');
  const stranger = await client('other@example.com');
  const id = (await host('POST', '/games', { name: 'Test table', chefs: false })).data.id as string;
  assert.equal((await host('POST', `/games/${id}/start`, {})).status, 409, 'needs two chefs');
  await host('POST', `/games/${id}/join`);
  await friend('POST', `/games/${id}/join`);
  let t = (await host('POST', `/games/${id}/start`, { firstPlayer: 0 })).data;
  assert.equal(t.status, 'playing');
  assert.equal(t.view.phase, 'morning');
  assert.equal(t.mySeat, 0);
  assert.equal(t.view.players[0].hand.length, 3);
  assert.equal(t.view.players[1].hand, undefined, 'other hands are hidden');
  assert.equal(t.view.deck, undefined);
  assert.ok(t.legal.length > 0);
  assert.ok(Object.keys(t.reactions).length >= 8);

  // Not your turn, not your seat, not seated.
  assert.equal((await friend('POST', `/games/${id}/actions`, { action: { type: 'place', station: 'pantry' } })).status, 409);
  assert.equal((await friend('POST', `/games/${id}/actions`, { action: { type: 'place', station: 'pantry', seat: 0 } })).status, 409, 'the seat comes from the session');
  assert.equal((await stranger('POST', `/games/${id}/actions`, { action: { type: 'place', station: 'pantry' } })).status, 403);
  assert.equal((await friend('POST', `/games/${id}/actions`, { action: { type: 'adjust', what: 'score', delta: 50 } })).status, 400);
  assert.equal((await friend('POST', `/games/${id}/undo`)).status, 403);

  t = (await host('POST', `/games/${id}/actions`, { action: { type: 'place', station: 'pantry' } })).data;
  assert.equal(t.view.players[0].inv.staple, 3);
  assert.equal(t.n, 1);
  t = (await host('POST', `/games/${id}/undo`)).data;
  assert.equal(t.view.players[0].inv.staple, 1);
  assert.equal(t.n, 2, 'undo is logged, nothing is erased');
  t = (await host('POST', `/games/${id}/adjust`, { seat: 1, what: 'inventory', token: 'wild', delta: 2, note: 'test' })).data;
  assert.equal(t.view.players[1].inv.wild, 2);

  // The long poll answers when something changes.
  const waitFor = friend('GET', `/games/${id}/wait?since=${t.n}&seats=2`);
  await host('POST', `/games/${id}/actions`, { action: { type: 'place', station: 'pantry' } });
  assert.equal((await waitFor).data.n, t.n + 1);

  assert.equal((await stranger('POST', `/games/${id}/review`, { fun: 5 })).status, 403);
  assert.equal((await friend('POST', `/games/${id}/review`, { fun: 9 })).status, 400);
  assert.equal((await friend('POST', `/games/${id}/review`, { fun: 4, length: 'about right', again: 'yes', best: 'The table.' })).status, 200);
  assert.equal((await friend('GET', `/games/${id}/review`)).data.fun, 4);
  assert.equal((await friend('GET', `/games/${id}/report`)).status, 403);
  const rep = (await host('GET', `/games/${id}/export`)).data;
  assert.equal(rep.players[1].review.fun, 4);
  assert.equal(rep.undos, 1);
  assert.equal(rep.adjusts, 1);
  assert.equal(rep.log.length, 4);
  assert.ok(rep.log.every((l: any) => typeof l.hash === 'string' && l.hash.length === 16));
});

test('practice bots play a whole game with the host, and the game finishes', async (tc) => {
  const { client } = await boot(tc);
  const host = await client('host@example.com');
  const id = (await host('POST', '/games', {})).data.id as string;
  await host('POST', `/games/${id}/join`);
  await host('POST', `/games/${id}/bots`);
  await host('POST', `/games/${id}/bots`);
  let t = (await host('POST', `/games/${id}/start`, {})).data;
  for (let guard = 0; t.status === 'playing'; guard++) {
    assert.ok(guard < 400, 'the game must end');
    assert.ok(t.legal.length, 'bots have moved, so it is the host to act');
    const keen = t.legal.filter((a: any) => a.type === 'serve' || a.type === 'prepare');
    const res = await host('POST', `/games/${id}/actions`, { action: (keen[0] ?? t.legal[0]) });
    assert.equal(res.status, 200, JSON.stringify(res.data));
    t = res.data;
  }
  assert.equal(t.status, 'finished');
  assert.equal(t.view.results.length, 3);
  const rep = (await host('GET', `/games/${id}/report`)).data;
  assert.equal(rep.players.length, 3);
  assert.ok(rep.players[0].moves > 30);
});

test('card art is public, and answers to a name with or without the card number', async (tc) => {
  const { server } = createApp({ dbFile: ':memory:', webDir: 'web/dist', artDir: 'print/art', hostEmails: [], googleClientId: null, devLogin: true, secureCookies: false });
  await new Promise<void>((r) => server.listen(0, r));
  tc.after(() => server.close());
  const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  const plain = await fetch(`${base}/art/recipes/japanese-lager.png`);
  assert.equal(plain.status, 200);
  assert.equal(plain.headers.get('access-control-allow-origin'), '*');
  await plain.arrayBuffer();
  for (const name of ['R001-japanese-lager.png', 'R001.png', 'R002-an-older-name.png']) {
    const numbered = await fetch(`${base}/art/recipes/${name}`);
    assert.equal(numbered.status, 200, name);
    await numbered.arrayBuffer();
  }
  assert.equal((await fetch(`${base}/art/recipes/nothing-here.png`)).status, 404);
  assert.equal((await fetch(`${base}/art/..%2F..%2Fpackage.json`)).status, 404);
});

test('the tutorial plays a whole evening and stops at every chapter', async () => {
  const { buildTutorial } = await import('../tutorial.ts');
  const { loadData } = await import('../engine/load.ts');
  const steps = buildTutorial(loadData());
  const chapters = [...new Set(steps.map((s) => s.chapter))];
  assert.deepEqual(chapters, ['The goal', 'The room', 'The stations', 'The morning', 'Cooking', 'Serving', 'The end of the night']);
  assert.equal(steps.at(-1)!.table.status, 'finished');
  for (const s of steps) assert.ok(s.title && s.text && s.table.view);
});

test('the small web pictures are served by card number', async (tc) => {
  const { server } = createApp({ dbFile: ':memory:', webDir: 'web/dist', artDir: 'print/art', hostEmails: [], googleClientId: null, devLogin: true, secureCookies: false });
  await new Promise<void>((ok) => server.listen(0, ok)); tc.after(() => server.close());
  const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  const small = await fetch(`${base}/art/small/recipes/R001.webp`);
  assert.equal(small.status, 200); assert.equal(small.headers.get('content-type'), 'image/webp');
  assert.ok((await small.arrayBuffer()).byteLength < 120_000, 'small enough for the game');
  assert.equal((await fetch(`${base}/art/small/guests/G01.webp`)).status, 200);
  assert.equal((await fetch(`${base}/art/guests/G001.png`)).status, 200, 'three-digit card numbers find the same picture');
  assert.equal((await fetch(`${base}/art/guests/G099.png`)).status, 404);
});

test('a host can archive a table and bring it back; nothing is deleted', async (tc) => {
  const { client } = await boot(tc);
  const host = await client('host@example.com');
  const friend = await client('friend@example.com');
  const id = (await host('POST', '/games', { name: 'Old table' })).data.id as string;
  assert.equal((await friend('POST', `/games/${id}/archive`, {})).status, 403);
  assert.equal((await host('POST', '/games/nope/archive', {})).status, 404);
  assert.equal((await host('POST', `/games/${id}/archive`, {})).data.archived, true);
  assert.equal((await host('GET', '/games')).data.length, 0);
  assert.equal((await friend('GET', '/games')).data.length, 0);
  assert.equal((await friend('GET', '/games?archived=1')).data.length, 0, 'the archive is the host\'s');
  assert.deepEqual((await host('GET', '/games?archived=1')).data.map((g: any) => g.id), [id]);
  assert.equal((await host('GET', `/games/${id}`)).status, 200, 'an archived table still opens');
  await host('POST', `/games/${id}/archive`, { archived: false });
  assert.equal((await host('GET', '/games')).data.length, 1);
  assert.deepEqual((await host('POST', '/games/archive-finished', {})).data.ids, [], 'only finished tables are swept');
});
