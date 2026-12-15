import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { randomUUID } from 'node:crypto';

const MIGRATIONS = join(import.meta.dirname, 'migrations');

export type DB = DatabaseSync;
export type Row = Record<string, any>;

/** Open (or create) the database and apply any migrations not yet applied. */
export function openDb(file: string): DB {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  db.exec('CREATE TABLE IF NOT EXISTS schema_migration (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)');
  const done = new Set(db.prepare('SELECT name FROM schema_migration').all().map((r: Row) => r.name));
  for (const name of readdirSync(MIGRATIONS).filter((f) => f.endsWith('.sql')).sort()) {
    if (done.has(name)) continue;
    tx(db, () => {
      db.exec(readFileSync(join(MIGRATIONS, name), 'utf8'));
      db.prepare('INSERT INTO schema_migration VALUES (?, ?)').run(name, now());
    });
  }
  return db;
}

let depth = 0;
/** Run fn in one transaction (nested calls join the outer one). */
export function tx<T>(db: DB, fn: () => T): T {
  if (depth) return fn();
  db.exec('BEGIN IMMEDIATE');
  depth++;
  try {
    const out = fn();
    db.exec('COMMIT');
    return out;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  } finally { depth--; }
}

export const now = () => new Date().toISOString();
export const uuid = () => randomUUID();
export const all = (db: DB, sql: string, ...params: any[]) => db.prepare(sql).all(...params) as Row[];
export const one = (db: DB, sql: string, ...params: any[]) => db.prepare(sql).get(...params) as Row | undefined;
export const run = (db: DB, sql: string, ...params: any[]) => db.prepare(sql).run(...params);
export const json = <T>(s: string | null | undefined, fallback: T): T => {
  try { return s ? JSON.parse(s) : fallback; } catch { return fallback; }
};
