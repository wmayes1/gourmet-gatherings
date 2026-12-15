// Sign-in: Google for real use, a typed email for local development. Hosts come from HOST_EMAILS; hosts invite players.
import { createHash, createPublicKey, randomBytes, verify } from 'node:crypto';
import { type DB, one, run, now, uuid } from './db.ts';
import { HttpError, type Me } from './http.ts';

const SESSION_DAYS = 180;
const GOOGLE_CERTS = 'https://www.googleapis.com/oauth2/v3/certs';

export const hashToken = (t: string) => createHash('sha256').update(t).digest('hex');
const nameFrom = (email: string) => email.split('@')[0];

export function createSession(db: DB, playerId: string): string {
  const token = randomBytes(32).toString('base64url');
  run(db, 'INSERT INTO session VALUES (?, ?, ?, ?)', hashToken(token), playerId, now(), new Date(Date.now() + SESSION_DAYS * 864e5).toISOString());
  return token;
}

export function callerForToken(db: DB, token: string | null): Me | null {
  if (!token) return null;
  const p = one(db, `SELECT p.* FROM session s JOIN player p ON p.id = s.player_id
                      WHERE s.token_hash = ? AND s.expires_at > ? AND p.role IN ('host', 'player')`, hashToken(token), now());
  return p ? { id: p.id, role: p.role, name: p.name, email: p.email, picture: p.picture ?? null } : null;
}

export function endSession(db: DB, token: string | null) {
  if (token) run(db, 'DELETE FROM session WHERE token_hash = ?', hashToken(token));
}

/** Every email in HOST_EMAILS can sign in and host, from the first start. */
export function bootstrapHosts(db: DB, emails: string[]) {
  for (const raw of emails) {
    const email = raw.trim().toLowerCase();
    if (!email) continue;
    const p = one(db, 'SELECT id, role FROM player WHERE email = ?', email);
    if (!p) run(db, `INSERT INTO player (id, email, name, role, created_at) VALUES (?, ?, ?, 'host', ?)`, uuid(), email, nameFrom(email), now());
    else if (p.role !== 'host') run(db, `UPDATE player SET role = 'host' WHERE id = ?`, p.id);
  }
}

export function invite(db: DB, rawEmail: string, name: string, by: string) {
  const email = rawEmail.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new HttpError(400, 'That does not look like an email address');
  const p = one(db, 'SELECT id, role FROM player WHERE email = ?', email);
  if (p) {
    if (p.role === 'removed') run(db, `UPDATE player SET role = 'player' WHERE id = ?`, p.id);
    return p.id as string;
  }
  const id = uuid();
  run(db, `INSERT INTO player (id, email, name, role, invited_by, created_at) VALUES (?, ?, ?, 'player', ?, ?)`, id, email, name || nameFrom(email), by, now());
  return id;
}

/** Sign in someone who is a host or has been invited. The first Google sign-in fills in their name and picture. */
export function signInEmail(db: DB, rawEmail: string, profile: { name?: string; picture?: string } = {}) {
  const email = rawEmail.toLowerCase();
  const p = one(db, `SELECT * FROM player WHERE email = ? AND role IN ('host', 'player')`, email);
  if (!p) throw new HttpError(403, 'That Google account has not been invited yet. Ask the host to add your email.');
  if (profile.name && p.name === nameFrom(p.email)) run(db, 'UPDATE player SET name = ? WHERE id = ?', profile.name, p.id);
  if (profile.picture) run(db, 'UPDATE player SET picture = ? WHERE id = ?', profile.picture, p.id);
  run(db, 'UPDATE player SET last_seen_at = ? WHERE id = ?', now(), p.id);
  return p.id as string;
}

// ---- Google ID token (from the "Sign in with Google" button) ----
let certCache: { keys: any[]; until: number } | null = null;

async function googleKeys(fetchFn: typeof fetch): Promise<any[]> {
  if (certCache && certCache.until > Date.now()) return certCache.keys;
  const res = await fetchFn(GOOGLE_CERTS);
  if (!res.ok) throw new HttpError(502, 'Could not reach Google to check your sign-in');
  const maxAge = Number(/max-age=(\d+)/.exec(res.headers.get('cache-control') ?? '')?.[1] ?? 3600);
  const { keys } = (await res.json()) as { keys: any[] };
  certCache = { keys, until: Date.now() + maxAge * 1000 };
  return keys;
}

export async function verifyGoogleIdToken(credential: string, clientId: string, fetchFn: typeof fetch = fetch) {
  const parts = credential.split('.');
  if (parts.length !== 3) throw new HttpError(400, 'Malformed Google credential');
  const [h, p, sig] = parts;
  const header = JSON.parse(Buffer.from(h, 'base64url').toString());
  const payload = JSON.parse(Buffer.from(p, 'base64url').toString());
  if (header.alg !== 'RS256') throw new HttpError(401, 'Unexpected token algorithm');
  const jwk = (await googleKeys(fetchFn)).find((k) => k.kid === header.kid);
  if (!jwk) throw new HttpError(401, 'Unknown Google signing key');
  const ok = verify('RSA-SHA256', Buffer.from(`${h}.${p}`), createPublicKey({ key: jwk, format: 'jwk' }), Buffer.from(sig, 'base64url'));
  if (!ok) throw new HttpError(401, 'Google sign-in could not be verified');
  if (payload.aud !== clientId) throw new HttpError(401, 'Sign-in was for a different app');
  if (!['accounts.google.com', 'https://accounts.google.com'].includes(payload.iss)) throw new HttpError(401, 'Bad issuer');
  if (payload.exp * 1000 < Date.now() - 60_000) throw new HttpError(401, 'Sign-in expired, try again');
  if (!payload.email_verified) throw new HttpError(401, 'Google email not verified');
  return { email: String(payload.email).toLowerCase(), name: payload.name as string | undefined, picture: payload.picture as string | undefined };
}
