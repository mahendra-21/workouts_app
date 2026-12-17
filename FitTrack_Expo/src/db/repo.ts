// Web / fallback implementation: one JSON blob in localStorage. Native uses repo.native.ts (SQLite).
import type { Snapshot } from '../types';
import { emptySnapshot, type KvKey, type Repo } from './repo.types';

const KEY = 'fittrack.snapshot.v1';
const ls = (): Storage | null => { try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; } };

export function createRepo(): Repo {
  let snap: Snapshot = emptySnapshot();
  const flush = () => { try { ls()?.setItem(KEY, JSON.stringify(snap)); } catch { /* quota */ } };
  const upsert = <T extends { id: string }>(arr: T[], x: T) => { const i = arr.findIndex((y) => y.id === x.id); if (i < 0) arr.push(x); else arr[i] = x; };
  return {
    async load() {
      try { const raw = ls()?.getItem(KEY); if (raw) snap = { ...emptySnapshot(), ...JSON.parse(raw) }; } catch { /* corrupt */ }
      return snap;
    },
    putSession(s) { upsert(snap.sessions, s); snap.sessions.sort((a, b) => a.end - b.end); flush(); },
    delSession(id) { snap.sessions = snap.sessions.filter((s) => s.id !== id); flush(); },
    putRoutine(r) { upsert(snap.routines, r); flush(); },
    delRoutine(id) { snap.routines = snap.routines.filter((r) => r.id !== id); flush(); },
    putCheckin(c) { snap.checkins = snap.checkins.filter((x) => x.d !== c.d).concat(c); flush(); },
    putMeas(m) { upsert(snap.meas, m); flush(); },
    putPhoto(p) { upsert(snap.photos, p); flush(); },
    delPhoto(id) { snap.photos = snap.photos.filter((p) => p.id !== id); flush(); },
    kv(key: KvKey, value) { (snap as unknown as Record<string, unknown>)[key] = value; flush(); },
    reset() { snap = emptySnapshot(); flush(); },
  };
}
