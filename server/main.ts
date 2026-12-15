import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { openDb, type DB } from './db.ts';
import { buildApi, COOKIE, type ApiOptions } from './api.ts';
import { bootstrapHosts, callerForToken } from './auth.ts';
import { loadData } from './engine/load.ts';
import { HttpError, parseCookies, readJson, sendJson, type Router } from './http.ts';

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webp': 'image/webp', '.woff2': 'font/woff2',
};

export type AppOptions = Omit<ApiOptions, 'data' | 'powersCsv'> & { dbFile: string; webDir: string; artDir: string; dataDir?: string; hostEmails: string[] };

export function createApp(opts: AppOptions) {
  const db = openDb(opts.dbFile);
  bootstrapHosts(db, opts.hostEmails);
  const cardDir = opts.dataDir ?? join(import.meta.dirname, '..', 'print', 'data');
  const api = buildApi(db, { ...opts, data: loadData(cardDir), powersCsv: readFileSync(join(cardDir, 'powers.csv'), 'utf8') });

  // Simple per-IP limiter for sign-in attempts: 20 per 10 minutes.
  const attempts = new Map<string, number[]>();
  const limited = (ip: string) => {
    const t = Date.now();
    const list = (attempts.get(ip) ?? []).filter((x) => t - x < 600_000);
    list.push(t);
    attempts.set(ip, list);
    return list.length > 20;
  };

  const server = createServer(async (req, res) => {
    res.setHeader('x-content-type-options', 'nosniff');
    res.setHeader('referrer-policy', 'strict-origin-when-cross-origin');
    const url = new URL(req.url ?? '/', 'http://local');
    try {
      if (url.pathname.startsWith('/api/')) return await handleApi(api, req, res, url, db, limited);
      // Card art (print/art/<deck>/<file>), the same files the print tool uses.
      if (url.pathname.startsWith('/art/')) return void serveFile(res, resolve(opts.artDir), url.pathname.slice(5), 'public, max-age=3600');
      return serveWeb(res, opts.webDir, url.pathname);
    } catch (e) {
      const status = e instanceof HttpError ? e.status : 500;
      if (status === 500) console.error(e);
      if (!res.headersSent) sendJson(res, status, { error: status === 500 ? 'Something went wrong on the server' : (e as Error).message });
    }
  });
  return { server, db };
}

async function handleApi(api: Router, req: IncomingMessage, res: ServerResponse, url: URL, db: DB, limited: (ip: string) => boolean) {
  const m = api.match(req.method ?? 'GET', url.pathname);
  if (!m) throw new HttpError(404, 'Not found');
  const bearer = /^Bearer (.+)$/.exec(req.headers.authorization ?? '')?.[1] ?? null;
  const token = bearer ?? parseCookies(req.headers.cookie)[COOKIE] ?? null;
  const me = callerForToken(db, token);
  if (m.route.auth !== 'none') {
    if (!me) throw new HttpError(401, 'Please sign in');
    if (m.route.auth === 'host' && me.role !== 'host') throw new HttpError(403, 'That is only for the host');
  }
  if (url.pathname.startsWith('/api/v1/auth/') && limited(String(req.headers['x-forwarded-for'] ?? req.socket.remoteAddress))) {
    throw new HttpError(429, 'Too many sign-in attempts. Wait a few minutes.');
  }
  // Cookie-authenticated writes must come from our own pages (CSRF guard). Bearer clients are exempt.
  if (req.method !== 'GET' && !bearer && req.headers['x-gourmet'] !== '1') throw new HttpError(403, 'Missing request header');
  const body = req.method === 'GET' || req.method === 'DELETE' ? {} : await readJson(req);
  sendJson(res, 200, await m.route.handler({ req, res, params: m.params, query: url.searchParams, body, me, token }));
}

function serveFile(res: ServerResponse, root: string, rel: string, cache: string): boolean {
  const file = normalize(join(root, decodeURIComponent(rel)));
  if (!file.startsWith(root + '/') || !existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404).end('Not found');
    return false;
  }
  res.writeHead(200, { 'content-type': MIME[extname(file).toLowerCase()] ?? 'application/octet-stream', 'cache-control': cache });
  createReadStream(file).pipe(res);
  return true;
}

function serveWeb(res: ServerResponse, webDir: string, path: string) {
  const root = resolve(webDir);
  const rel = path === '/' ? 'index.html' : path.slice(1);
  const file = normalize(join(root, rel));
  if (file.startsWith(root + '/') && existsSync(file) && statSync(file).isFile()) {
    return serveFile(res, root, rel, rel.startsWith('assets/') ? 'public, max-age=31536000, immutable' : 'no-cache');
  }
  if (existsSync(join(root, 'index.html'))) return serveFile(res, root, 'index.html', 'no-cache'); // single-page app
  res.writeHead(503, { 'content-type': 'text/plain' }).end('Web app not built yet. Run: npm run build');
}

if (process.argv[1] === import.meta.filename) {
  const env = process.env;
  const dataDir = resolve(env.DATA_DIR ?? 'data');
  const devLogin = env.DEV_LOGIN === '1';
  const { server, db } = createApp({
    dbFile: join(dataDir, 'gourmet.db'),
    webDir: env.WEB_DIR ?? 'web/dist',
    artDir: env.ART_DIR ?? 'print/art',
    hostEmails: (env.HOST_EMAILS ?? '').split(','),
    googleClientId: env.GOOGLE_CLIENT_ID || null,
    devLogin,
    secureCookies: env.SECURE_COOKIES !== '0' && !devLogin,
  });
  // A consistent copy of the database in data/backups, one per day, keeping the last 30.
  const backup = () => {
    try {
      const dir = join(dataDir, 'backups');
      mkdirSync(dir, { recursive: true });
      const file = join(dir, `gourmet-${new Date().toISOString().slice(0, 10)}.db`);
      if (!existsSync(file)) db.exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
      for (const old of readdirSync(dir).filter((f) => f.endsWith('.db')).sort().slice(0, -30)) rmSync(join(dir, old));
    } catch (e) { console.error('Backup failed', e); }
  };
  backup();
  setInterval(backup, 3600_000).unref();
  const port = Number(env.PORT ?? 8787);
  server.listen(port, () => {
    console.log(`Gourmet Gatherings listening on http://localhost:${port}${devLogin ? ' (dev sign-in enabled)' : ''}`);
    console.log(`Data folder: ${dataDir}`);
    if (!env.GOOGLE_CLIENT_ID && !devLogin) console.warn('WARNING: GOOGLE_CLIENT_ID is not set, so nobody can sign in.');
    if (!(env.HOST_EMAILS ?? '').trim() && !devLogin) console.warn('WARNING: HOST_EMAILS is not set. Add your Gmail address so you can sign in and host.');
  });
}
