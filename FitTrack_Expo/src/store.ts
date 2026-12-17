import { create } from 'zustand';
import { EXERCISES } from './data/exercises';
import { createRepo } from './db/repo';
import type { Repo } from './db/repo.types';
import { emptySnapshot } from './db/repo.types';
import * as E from './engine';
import { cancelScheduled, scheduleRestEnd, tick, buzz } from './notify';
import type { ActiveWorkout, CircuitCfg, Exercise, Profile, Routine, Session, SessionEx, Snapshot } from './types';

let repo: Repo | null = null;
const uid = (p: string) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export type Summary = { s: Session; prs: string[]; m: Record<string, number>; min: number; sets: number; vol: number };

type State = Snapshot & {
  ready: boolean; restEnd: number; restId: string | null; toastMsg: string | null; summary: Summary | null;
  init(): Promise<void>;
  patchProfile(p: Partial<Profile>): void;
  toggleFav(id: string): void;
  addCustom(e: Omit<Exercise, 'id' | 'custom' | 'timed'> & { timed?: boolean }): void;
  startWorkout(ids: string[], name: string, opt?: { plan?: boolean; deload?: boolean }): void;
  patchActive(fn: (a: ActiveWorkout) => ActiveWorkout): void;
  setSetVal(ei: number, si: number, k: 'w' | 'r', v: number): void;
  toggleSet(ei: number, si: number): string | null;
  addSet(ei: number): void; removeEx(ei: number): void; addExercises(ids: string[]): void;
  addWarmup(ei: number): void; toggleSS(ei: number): void; setFb(ei: number, v: 'easy' | 'ok' | 'hard'): void;
  finishWorkout(): Summary | null; cancelWorkout(): void; clearSummary(): void;
  logCircuit(name: string, ids: string[], cf: CircuitCfg, start: number, doneUpTo?: number): Summary | null;
  updateSession(s: Session): void; deleteSession(id: string): void;
  saveRoutine(name: string, ids: string[], cf?: CircuitCfg | null): void; deleteRoutine(id: string): void;
  saveCheckin(sleep: number, sore: number, energy: number): void;
  addMeas(k: string, v: number): void; addWeight(w: number): void;
  addPhoto(uri: string): void; deletePhoto(id: string): void;
  useFreeze(): void; planSkip(): void; makePlan(): void; removePlan(): void;
  startRest(sec: number): void; adjustRest(d: number): void; clearRest(): void;
  toast(m: string): void; resetAll(): void;
};

export const useStore = create<State>((set, get) => ({
  ...emptySnapshot(), ready: false, restEnd: 0, restId: null, toastMsg: null, summary: null,
  async init() {
    repo = createRepo();
    const snap = await repo.load();
    set({ ...snap, ready: true });
  },
  patchProfile(p) { const profile = { ...get().profile, ...p }; set({ profile }); repo?.kv('profile', profile); },
  toggleFav(id) { const f = get().fav, fav = f.includes(id) ? f.filter((x) => x !== id) : [...f, id]; set({ fav }); repo?.kv('fav', fav); },
  addCustom(e) { const c: Exercise = { ...e, id: uid('c'), custom: true, timed: !!e.timed }; const custom = [...get().custom, c]; set({ custom }); repo?.kv('custom', custom); },
  startWorkout(ids, name, opt = {}) {
    const c = ctx(), rd = E.readiness(c), low = !!rd?.low, f = opt.deload ? 0.9 : low ? 0.95 : 1, n = opt.deload || low ? 2 : 3;
    const a: ActiveWorkout = { start: Date.now(), name, plan: !!opt.plan, ex: ids.map((id) => mkEx(c, id, n, f)) };
    set({ active: a }); repo?.kv('active', a);
    if (opt.deload) get().toast('Deload week: lighter and shorter'); else if (low) get().toast('Low readiness: eased today');
  },
  patchActive(fn) { const a = get().active; if (!a) return; const n = fn(structuredClone(a)); set({ active: n }); repo?.kv('active', n); },
  setSetVal(ei, si, k, v) { get().patchActive((a) => { a.ex[ei].sets[si][k] = v; return a; }); },
  toggleSet(ei, si) {
    const a = get().active; if (!a) return null;
    const x = a.ex[ei], t = x.sets[si], now = !t.done, e = byId(x.id), c = ctx();
    let msg: string | null = null;
    if (now && !t.wu && !e.timed) { const b = E.bestPR(c, x.id); if (b > 0 && E.e1rm(t.w, t.r) > b + 0.01) msg = '🏆 New personal record!'; }
    get().patchActive((w) => { w.ex[ei].sets[si].done = now; return w; });
    if (now) { tick(); get().startRest(x.ss ? 15 : t.wu ? 45 : 90); }
    return msg;
  },
  addSet(ei) { get().patchActive((a) => { const s = a.ex[ei].sets, l = s[s.length - 1] ?? { w: 0, r: 10 }; s.push({ w: l.w, r: l.r, done: false }); return a; }); },
  removeEx(ei) { get().patchActive((a) => { a.ex.splice(ei, 1); return a; }); },
  addExercises(ids) { const c = ctx(); get().patchActive((a) => { ids.forEach((id) => a.ex.push(mkEx(c, id, 3, 1))); return a; }); },
  addWarmup(ei) {
    get().patchActive((a) => { const x = a.ex[ei]; if (x.sets.some((t) => t.wu)) return a; const top = x.sets[0]?.w ?? 0; if (!(top > 0)) return a;
      const [w1, w2] = E.warmups(top); x.sets.unshift({ w: w1[0], r: w1[1], done: false, wu: true }, { w: w2[0], r: w2[1], done: false, wu: true }); return a; });
  },
  toggleSS(ei) { get().patchActive((a) => { a.ex[ei].ss = !a.ex[ei].ss; return a; }); },
  setFb(ei, v) {
    const a = get().active; if (!a) return; const id = a.ex[ei].id, fb = { ...get().fb, [id]: v }; set({ fb }); repo?.kv('fb', fb);
    get().patchActive((w) => { w.ex[ei].fb = v; return w; });
  },
  finishWorkout() {
    const a = get().active; if (!a) return null; const c = ctx();
    const ex: SessionEx[] = a.ex.map((x) => ({ ...x, sets: x.sets.filter((t) => t.done) })).filter((x) => x.sets.some((t) => !t.wu));
    if (!ex.length) { get().toast('Complete at least one set'); return null; }
    const s: Session = { id: uid('s'), start: a.start, end: Date.now(), name: a.name, ex, plan: !!a.plan };
    const prs: string[] = [], m: Record<string, number> = {};
    ex.forEach((x) => { const e = byId(x.id), w = E.working(x.sets), b = E.bestPR(c, x.id), n = Math.max(...w.map((t) => E.e1rm(t.w, t.r)));
      if (b > 0 && n > b + 0.01 && !e.timed) prs.push(`${e.name}: ${Math.round(n)} kg e1RM (was ${Math.round(b)})`); m[e.p] = (m[e.p] ?? 0) + w.length; });
    repo?.putSession(s);
    const profile = a.plan ? { ...get().profile, planDone: get().profile.planDone + 1 } : get().profile;
    if (a.plan) repo?.kv('profile', profile);
    set({ sessions: [...get().sessions, s], active: null, profile, restEnd: 0 }); repo?.kv('active', null); get().clearRest();
    const sum: Summary = { s, prs, m, min: Math.max(1, Math.round((s.end - s.start) / 60000)), sets: E.doneSets(s).length, vol: E.vol(s) };
    set({ summary: sum }); buzz(); checkChallenge(); return sum;
  },
  cancelWorkout() { set({ active: null, restEnd: 0 }); repo?.kv('active', null); get().clearRest(); },
  clearSummary() { set({ summary: null }); },
  logCircuit(name, ids, cf, start, doneUpTo) {
    const rounds = doneUpTo ?? cf.rounds; if (rounds <= 0) return null;
    const s: Session = { id: uid('s'), start, end: Date.now(), name, circuit: true, cf, ex: ids.map((id) => ({ id, sets: Array.from({ length: rounds }, () => ({ w: 0, r: cf.work, done: true })) })) };
    const m: Record<string, number> = {}; ids.forEach((id) => { const p = byId(id).p; m[p] = (m[p] ?? 0) + rounds; });
    repo?.putSession(s); set({ sessions: [...get().sessions, s] });
    const sum: Summary = { s, prs: [], m, min: Math.max(1, Math.round((s.end - s.start) / 60000)), sets: E.doneSets(s).length, vol: 0 };
    set({ summary: sum }); buzz(); checkChallenge(); return sum;
  },
  updateSession(s) { repo?.putSession(s); set({ sessions: get().sessions.map((x) => (x.id === s.id ? s : x)) }); },
  deleteSession(id) { repo?.delSession(id); set({ sessions: get().sessions.filter((x) => x.id !== id) }); },
  saveRoutine(name, ids, cf) { const r: Routine = { id: uid('r'), name: name || 'My routine', ids, cf: cf ?? null }; repo?.putRoutine(r); set({ routines: [...get().routines, r] }); },
  deleteRoutine(id) { repo?.delRoutine(id); set({ routines: get().routines.filter((r) => r.id !== id) }); },
  saveCheckin(sleep, sore, energy) { const c = { d: new Date().toDateString(), t: Date.now(), sleep, sore, energy }; repo?.putCheckin(c); set({ checkins: get().checkins.filter((x) => x.d !== c.d).concat(c) }); },
  addMeas(k, v) { const m = { id: uid('m'), t: Date.now(), k, v }; repo?.putMeas(m); set({ meas: [...get().meas, m] }); },
  addWeight(w) { const weights = [...get().weights, { t: Date.now(), w }]; set({ weights }); repo?.kv('weights', weights); get().patchProfile({ weightKg: w }); },
  addPhoto(uri) { const p = { id: uid('p'), t: Date.now(), uri }; repo?.putPhoto(p); set({ photos: [...get().photos, p] }); },
  deletePhoto(id) { repo?.delPhoto(id); set({ photos: get().photos.filter((p) => p.id !== id) }); },
  useFreeze() { const freezes = [...get().freezes, Date.now()]; set({ freezes }); repo?.kv('freezes', freezes); get().toast('❄ Streak protected for today'); },
  planSkip() { get().patchProfile({ planDone: get().profile.planDone + 1 }); },
  makePlan() { get().patchProfile({ planOn: true, planDone: 0 }); get().toast('Plan created'); },
  removePlan() { get().patchProfile({ planOn: false }); },
  startRest(sec) {
    const prev = get().restId; cancelScheduled(prev);
    set({ restEnd: Date.now() + sec * 1000, restId: null });
    scheduleRestEnd(sec).then((id) => set({ restId: id }));
  },
  adjustRest(d) { const e = get().restEnd; if (!e) return; const n = Math.max(Date.now() + 1000, e + d * 1000); cancelScheduled(get().restId); set({ restEnd: n }); scheduleRestEnd((n - Date.now()) / 1000).then((id) => set({ restId: id })); },
  clearRest() { cancelScheduled(get().restId); set({ restEnd: 0, restId: null }); },
  toast(m) { set({ toastMsg: m }); setTimeout(() => { if (get().toastMsg === m) set({ toastMsg: null }); }, 2400); },
  resetAll() { repo?.reset(); get().clearRest(); set({ ...emptySnapshot(), summary: null }); },
}));

// ---------- helpers (outside the store so engine code stays pure) ----------
export const allExercises = (): Exercise[] => EXERCISES.concat(useStore.getState().custom);
export const byId = (id: string): Exercise => allExercises().find((e) => e.id === id) ?? { id, name: 'Unknown', p: 'Core', s: [], eq: '', d: '', f: '', timed: false };
export function ctx(): E.Ctx {
  const s = useStore.getState();
  return { sessions: s.sessions, byId, all: allExercises(), profile: s.profile, fb: s.fb, weights: s.weights, checkins: s.checkins, freezes: s.freezes, chalDone: s.chalDone, now: Date.now() };
}
export function mkEx(c: E.Ctx, id: string, n: number, f: number): SessionEx {
  const e = c.byId(id), tg = E.nextTarget(c, id);
  let w = tg ? tg.w : E.estStart(c, e); const r = e.timed ? 30 : tg ? tg.r : 10;
  if (w > 0 && f !== 1) w = Math.max(2.5, Math.round((w * f) / 2.5) * 2.5);
  return { id, sets: Array.from({ length: n }, () => ({ w, r, done: false })) };
}
function checkChallenge() {
  const s = useStore.getState(), ch = E.challenge(ctx());
  if (ch.done && !s.chalDone.includes(ch.key)) { const chalDone = [...s.chalDone, ch.key]; useStore.setState({ chalDone }); repo?.kv('chalDone', chalDone); setTimeout(() => s.toast('🏅 Weekly challenge complete!'), 400); }
}
export function hydrateOnly(snap: Snapshot) { useStore.setState({ ...snap, ready: true }); }
