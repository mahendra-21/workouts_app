// Native implementation: SQLite with versioned migrations (PRAGMA user_version).
import * as SQLite from 'expo-sqlite';
import type { Checkin, Measurement, Photo, Routine, Session, Snapshot } from '../types';
import { emptySnapshot, type KvKey, type Repo } from './repo.types';

const MIGRATIONS: string[] = [
  `CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
   CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY NOT NULL, start INTEGER NOT NULL, end INTEGER NOT NULL, name TEXT, circuit INTEGER DEFAULT 0, plan INTEGER DEFAULT 0, cf TEXT, ex TEXT NOT NULL);
   CREATE INDEX IF NOT EXISTS idx_sessions_end ON sessions(end);
   CREATE TABLE IF NOT EXISTS routines (id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, ids TEXT NOT NULL, cf TEXT);
   CREATE TABLE IF NOT EXISTS checkins (d TEXT PRIMARY KEY NOT NULL, t INTEGER NOT NULL, sleep INTEGER, sore INTEGER, energy INTEGER);
   CREATE TABLE IF NOT EXISTS measurements (id TEXT PRIMARY KEY NOT NULL, t INTEGER NOT NULL, k TEXT NOT NULL, v REAL NOT NULL);
   CREATE TABLE IF NOT EXISTS photos (id TEXT PRIMARY KEY NOT NULL, t INTEGER NOT NULL, uri TEXT NOT NULL);`,
];
const j = <T,>(s: string | null | undefined, d: T): T => { try { return s ? (JSON.parse(s) as T) : d; } catch { return d; } };

export function createRepo(): Repo {
  const db = SQLite.openDatabaseSync('fittrack.db');
  const ver = (db.getFirstSync<{ user_version: number }>('PRAGMA user_version')?.user_version) ?? 0;
  for (let v = ver; v < MIGRATIONS.length; v++) { db.execSync(MIGRATIONS[v]); db.execSync(`PRAGMA user_version = ${v + 1}`); }
  const run = (sql: string, ...p: (string | number | null)[]) => { try { db.runSync(sql, p); } catch (e) { console.warn('db', e); } };
  return {
    async load() {
      const s = emptySnapshot();
      const kv = Object.fromEntries(db.getAllSync<{ key: string; value: string }>('SELECT key, value FROM kv').map((r) => [r.key, r.value]));
      s.profile = { ...s.profile, ...j(kv.profile, {}) };
      s.fav = j(kv.fav, []); s.custom = j(kv.custom, []); s.weights = j(kv.weights, []); s.fb = j(kv.fb, {});
      s.freezes = j(kv.freezes, []); s.chalDone = j(kv.chalDone, []); s.active = j(kv.active, null);
      s.sessions = db.getAllSync<any>('SELECT * FROM sessions ORDER BY end').map((r): Session => ({ id: r.id, start: r.start, end: r.end, name: r.name ?? '', circuit: !!r.circuit, plan: !!r.plan, cf: j(r.cf, null), ex: j(r.ex, []) }));
      s.routines = db.getAllSync<any>('SELECT * FROM routines').map((r): Routine => ({ id: r.id, name: r.name, ids: j(r.ids, []), cf: j(r.cf, null) }));
      s.checkins = db.getAllSync<Checkin>('SELECT d, t, sleep, sore, energy FROM checkins ORDER BY t');
      s.meas = db.getAllSync<Measurement>('SELECT id, t, k, v FROM measurements ORDER BY t');
      s.photos = db.getAllSync<Photo>('SELECT id, t, uri FROM photos ORDER BY t');
      return s as Snapshot;
    },
    putSession: (s) => run('INSERT OR REPLACE INTO sessions (id,start,end,name,circuit,plan,cf,ex) VALUES (?,?,?,?,?,?,?,?)', s.id, s.start, s.end, s.name, s.circuit ? 1 : 0, s.plan ? 1 : 0, s.cf ? JSON.stringify(s.cf) : null, JSON.stringify(s.ex)),
    delSession: (id) => run('DELETE FROM sessions WHERE id=?', id),
    putRoutine: (r) => run('INSERT OR REPLACE INTO routines (id,name,ids,cf) VALUES (?,?,?,?)', r.id, r.name, JSON.stringify(r.ids), r.cf ? JSON.stringify(r.cf) : null),
    delRoutine: (id) => run('DELETE FROM routines WHERE id=?', id),
    putCheckin: (c) => run('INSERT OR REPLACE INTO checkins (d,t,sleep,sore,energy) VALUES (?,?,?,?,?)', c.d, c.t, c.sleep, c.sore, c.energy),
    putMeas: (m) => run('INSERT OR REPLACE INTO measurements (id,t,k,v) VALUES (?,?,?,?)', m.id, m.t, m.k, m.v),
    putPhoto: (p) => run('INSERT OR REPLACE INTO photos (id,t,uri) VALUES (?,?,?)', p.id, p.t, p.uri),
    delPhoto: (id) => run('DELETE FROM photos WHERE id=?', id),
    kv: (key: KvKey, value) => run('INSERT OR REPLACE INTO kv (key,value) VALUES (?,?)', key, JSON.stringify(value)),
    reset() { ['kv', 'sessions', 'routines', 'checkins', 'measurements', 'photos'].forEach((t) => db.execSync(`DELETE FROM ${t}`)); },
  };
}
