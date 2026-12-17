import type { Checkin, CircuitCfg, Exercise, FbMap, Profile, Session, SetRec } from '../types';
import { MUSCLES, MUSCLES2 } from '../data/exercises';

export const DAY = 864e5;
export type Ctx = {
  sessions: Session[]; byId: (id: string) => Exercise; all: Exercise[]; profile: Profile; fb: FbMap;
  weights: { t: number; w: number }[]; checkins: Checkin[]; freezes: number[]; chalDone: string[]; now: number;
};

export const e1rm = (w: number, r: number) => (r <= 1 ? w : w * (1 + r / 30));
export const working = (sets: SetRec[]) => sets.filter((t) => t.done && !t.wu);
export const doneSets = (s: Session) => s.ex.flatMap((x) => working(x.sets).map((t) => ({ ex: x.id, ...t })));
export const vol = (s: Session) => doneSets(s).reduce((a, t) => a + t.w * t.r, 0);
export const dayStr = (t: number) => new Date(t).toDateString();

export function history(c: Ctx, id: string) {
  return c.sessions
    .filter((s) => s.ex.some((x) => x.id === id))
    .map((s) => ({ t: s.end, sets: working(s.ex.find((x) => x.id === id)!.sets) }))
    .filter((h) => h.sets.length);
}
export function bestPR(c: Ctx, id: string, before?: number) {
  let b = 0;
  for (const s of c.sessions) {
    if (before && s.end >= before) continue;
    const x = s.ex.find((y) => y.id === id);
    if (x) for (const t of working(x.sets)) b = Math.max(b, e1rm(t.w, t.r));
  }
  return b;
}
export function fatigue(c: Ctx) {
  const f: Record<string, number> = {};
  MUSCLES2.forEach((m) => (f[m] = 0));
  for (const s of c.sessions) {
    const age = (c.now - s.end) / DAY;
    if (age > 3) continue;
    const k = 1 - age / 3;
    for (const x of s.ex) {
      const e = c.byId(x.id), n = working(x.sets).length;
      f[e.p] = (f[e.p] ?? 0) + n * 0.12 * k;
      e.s.forEach((m) => { if (f[m] !== undefined) f[m] += n * 0.04 * k; });
    }
  }
  MUSCLES2.forEach((m) => (f[m] = Math.min(1, f[m])));
  return f;
}
export function weekVol(c: Ctx, weeksAgo: number) {
  const a = c.now - (weeksAgo + 1) * 7 * DAY, b = c.now - weeksAgo * 7 * DAY;
  const v: Record<string, number> = {};
  MUSCLES2.forEach((m) => (v[m] = 0));
  c.sessions.filter((s) => s.end >= a && s.end < b).forEach((s) => s.ex.forEach((x) => { const p = c.byId(x.id).p; v[p] = (v[p] ?? 0) + working(x.sets).length; }));
  return v;
}
export function streak(c: Ctx) {
  const days = new Set([...c.sessions.map((s) => dayStr(s.end)), ...c.freezes.map(dayStr)]);
  let n = 0, d = new Date(c.now);
  if (!days.has(d.toDateString())) d = new Date(c.now - DAY);
  while (days.has(d.toDateString())) { n++; d = new Date(d.getTime() - DAY); }
  return n;
}

export type Target = { w: number; r: number; why: string };
function baseTarget(c: Ctx, id: string): Target | null {
  const h = history(c, id);
  if (!h.length) return null;
  const e = c.byId(id), last = h[h.length - 1].sets;
  const w = Math.max(...last.map((t) => t.w)), top = last.filter((t) => t.w === w), reps = Math.min(...top.map((t) => t.r));
  const step = e.eq === 'Barbell' ? 2.5 : 2.5;
  if (e.timed) return { w: 0, r: Math.max(...last.map((t) => t.r)) + 5, why: 'Hold 5 seconds longer than last time.' };
  if (w === 0) return { w: 0, r: reps + 1, why: `Bodyweight: aim for ${reps + 1} reps (+1 vs last time).` };
  if (reps >= 10 && top.length >= 2) return { w: w + step, r: 8, why: `You hit ${reps}+ reps on all top sets, so add ${step} kg.` };
  if (reps < 5) return { w, r: reps + 1, why: `Reps fell to ${reps} last time, so hold the weight and add a rep.` };
  return { w, r: reps + 1, why: `Build to 10 reps at ${w} kg before adding weight.` };
}
export function nextTarget(c: Ctx, id: string): Target | null {
  const t = baseTarget(c, id);
  if (!t) return null;
  const fb = c.fb[id];
  if (fb === 'easy' && t.w > 0) return { ...t, w: t.w + 2.5, why: t.why + ' You said it felt easy, so a bit more.' };
  if (fb === 'hard' && t.w > 0) {
    const l = history(c, id).slice(-1)[0].sets, w = Math.max(...l.map((x) => x.w));
    return { w, r: Math.max(5, Math.min(...l.filter((x) => x.w === w).map((x) => x.r))), why: 'You said last time felt hard, so repeat the same load.' };
  }
  return t;
}
export function estStart(c: Ctx, e: Exercise) {
  if (e.timed || e.eq === 'Bodyweight' || e.eq === 'Band') return 0;
  const bw = c.profile.weightKg || 70;
  const base = ({ Barbell: 0.45, Dumbbell: 0.14, Machine: 0.3, Cable: 0.25, Kettlebell: 0.18 } as Record<string, number>)[e.eq] ?? 0.2;
  const lv = { Beginner: 0.8, Intermediate: 1, Advanced: 1.2 }[c.profile.level] ?? 1;
  const k = /curl|raise|fly|kickback|extension|pushdown|crossover|shrug|face pull/i.test(e.name) ? 0.55 : e.f === 'Legs' ? 1.3 : 1;
  return Math.max(2.5, Math.round((bw * base * lv * k) / 2.5) * 2.5);
}
export function todayCheckin(c: Ctx) { return c.checkins.find((x) => x.d === dayStr(c.now)); }
export function readiness(c: Ctx) {
  const k = todayCheckin(c);
  if (!k) return null;
  const score = Math.max(10, Math.min(100, Math.round(50 + (k.sleep - 7) * 8 + (k.energy - 3) * 10 - (k.sore - 3) * 8)));
  return { score, low: score < 45, high: score >= 75, msg: score < 45 ? 'Take it easier: 2 sets per exercise and about 5% lighter weights.' : score >= 75 ? 'You are primed. Push it today.' : 'Solid. Train as planned.' };
}

const RANK = {
  Beginner: { Dumbbell: 0, Machine: 1, Bodyweight: 2, Cable: 3, Kettlebell: 4, Barbell: 5, Band: 6 },
  Other: { Barbell: 0, Dumbbell: 1, Machine: 2, Cable: 3, Kettlebell: 4, Bodyweight: 5, Band: 6 },
} as Record<string, Record<string, number>>;
export function pickEx(c: Ctx, m: string, rot: number): Exercise | null {
  const R = RANK[c.profile.level === 'Beginner' ? 'Beginner' : 'Other'];
  const l = c.all.filter((e) => e.p === m && c.profile.equip.includes(e.eq) && (m === 'Core' || !e.timed) && !(c.profile.level === 'Beginner' && e.d === 'Advanced'))
    .sort((a, b) => (R[a.eq] - R[b.eq]) || a.name.localeCompare(b.name));
  return l.length ? l[Math.abs(rot) % Math.min(l.length, 3)] : null;
}
export function suggestToday(c: Ctx) {
  const f = fatigue(c);
  const groups: [string, string[]][] = [['Push day', ['Chest', 'Shoulders', 'Triceps']], ['Pull day', ['Back', 'Biceps']], ['Leg day', ['Quads', 'Hamstrings', 'Glutes', 'Calves']]];
  const score = (g: [string, string[]]) => g[1].reduce((a, m) => a + f[m], 0) / g[1].length;
  groups.sort((a, b) => score(a) - score(b));
  const g = groups[0], ex: Exercise[] = [];
  g[1].forEach((m, k) => { const a = pickEx(c, m, k); if (a && !ex.includes(a)) ex.push(a); });
  const core = pickEx(c, 'Core', 0); if (core && !ex.includes(core)) ex.push(core);
  const fresh = Math.round((1 - score(g)) * 100);
  return { name: g[0], ex: ex.slice(0, 6), why: `${g[0]} muscles are about ${fresh}% recovered, the most of any split. Matched to your equipment and ${c.profile.level.toLowerCase()} level.` };
}

export const SPLITS: Record<number, [string, string][]> = {
  2: [['Full body A', 'F'], ['Full body B', 'F']],
  3: [['Push', 'Push'], ['Pull', 'Pull'], ['Legs', 'Legs']],
  4: [['Upper A', 'Upper'], ['Lower A', 'Lower'], ['Upper B', 'Upper'], ['Lower B', 'Lower']],
  5: [['Push', 'Push'], ['Pull', 'Pull'], ['Legs', 'Legs'], ['Upper', 'Upper'], ['Lower', 'Lower']],
  6: [['Push A', 'Push'], ['Pull A', 'Pull'], ['Legs A', 'Legs'], ['Push B', 'Push'], ['Pull B', 'Pull'], ['Legs B', 'Legs']],
};
const GRP: Record<string, string[]> = {
  Push: ['Chest', 'Shoulders', 'Triceps'], Pull: ['Back', 'Biceps'], Legs: ['Quads', 'Hamstrings', 'Glutes', 'Calves'],
  Upper: ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps'], Lower: ['Quads', 'Hamstrings', 'Glutes', 'Calves', 'Core'],
  F: ['Quads', 'Chest', 'Back', 'Shoulders', 'Hamstrings', 'Core'],
};
export function planDay(c: Ctx, idx: number) {
  const sp = SPLITS[c.profile.days] ?? SPLITS[3], i = idx % sp.length, week = Math.floor(idx / sp.length) + 1;
  const [name, g] = sp[i], ex: Exercise[] = [];
  GRP[g].forEach((m, k) => {
    const a = pickEx(c, m, week + i + k); if (a && !ex.includes(a)) ex.push(a);
    if (['Push', 'Pull', 'Legs'].includes(g) && ['Chest', 'Back', 'Quads'].includes(m)) { const b = pickEx(c, m, week + i + k + 1); if (b && !ex.includes(b)) ex.push(b); }
  });
  return { name, ex: ex.slice(0, 7), week: ((week - 1) % 4) + 1, cycle: Math.floor((week - 1) / 4) + 1, day: i + 1, days: sp.length, deload: week % 4 === 0, idx };
}

export function weekStart(now: number) { const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); }
const isMus = (m: string) => (MUSCLES as readonly string[]).includes(m);
export const CHALLENGES = [
  { id: 'w3', t: 'Complete 3 workouts', g: 3, f: (_c: Ctx, s: Session[]) => s.length },
  { id: 'vol', t: 'Lift 5,000 kg in total', g: 5000, f: (_c: Ctx, s: Session[]) => s.reduce((n, x) => n + vol(x), 0) },
  { id: 'circ', t: 'Finish 2 circuits', g: 2, f: (_c: Ctx, s: Session[]) => s.filter((x) => x.circuit).length },
  { id: 'mus', t: 'Train 6 different muscle groups', g: 6, f: (c: Ctx, s: Session[]) => new Set(s.flatMap((x) => x.ex.map((y) => c.byId(y.id).p)).filter(isMus)).size },
  { id: 'mob', t: 'Do 2 mobility sessions', g: 2, f: (c: Ctx, s: Session[]) => s.filter((x) => x.ex.some((y) => c.byId(y.id).p === 'Mobility')).length },
  { id: 'sets', t: 'Complete 60 sets', g: 60, f: (_c: Ctx, s: Session[]) => s.reduce((n, x) => n + doneSets(x).length, 0) },
];
export function challenge(c: Ctx) {
  const ws = weekStart(c.now), wk = Math.floor(ws / (7 * DAY)), ch = CHALLENGES[wk % CHALLENGES.length];
  const v = Math.min(ch.g, Math.round(ch.f(c, c.sessions.filter((s) => s.end >= ws))));
  return { id: ch.id, t: ch.t, g: ch.g, v, key: 'w' + wk, done: v >= ch.g };
}

export function insights(c: Ctx) {
  const out: { t: string; m: string }[] = [], f = fatigue(c), w0 = weekVol(c, 0), w1 = weekVol(c, 1), r = readiness(c);
  if (r?.low) out.push({ t: 'Readiness', m: r.msg });
  const hot = (MUSCLES as readonly string[]).filter((m) => f[m] > 0.6);
  if (hot.length) out.push({ t: 'Recovery', m: `${hot.join(', ')} still fatigued. Train something else or go light.` });
  const sum = (ms: string[]) => ms.reduce((a, m) => a + w0[m] + w1[m], 0);
  const p = sum(['Chest', 'Shoulders', 'Triceps']), q = sum(['Back', 'Biceps']), l = sum(['Quads', 'Hamstrings', 'Glutes']);
  if (p > 8 && p > q * 1.5) out.push({ t: 'Balance', m: `Push volume is ${(p / Math.max(q, 1)).toFixed(1)}x your pull volume. Add rows or pull-ups.` });
  if (c.sessions.length >= 3 && l < (p + q) * 0.25) out.push({ t: 'Legs', m: 'Legs are under-trained over the last 2 weeks.' });
  if (c.sessions.length && c.now - c.sessions[c.sessions.length - 1].end > 4 * DAY) out.push({ t: 'Consistency', m: 'It has been 4+ days. A short 20-minute session keeps the habit.' });
  if (c.checkins.length >= 5) { const a = c.checkins.slice(-7).reduce((n, k) => n + k.sleep, 0) / Math.min(7, c.checkins.length); out.push({ t: 'Sleep', m: `You averaged ${a.toFixed(1)} h of sleep recently. ${a < 7 ? 'Aim for 7+ h to recover and lift better.' : 'Nice, that supports recovery.'}` }); }
  if (!out.length) out.push({ t: 'On track', m: c.sessions.length ? 'Training looks balanced. Keep progressing.' : 'Log your first workout to unlock personal insights.' });
  return out;
}

export type Phase = { t: 'ready' | 'work' | 'rest' | 'rround'; s: number; r: number; k: number };
export function buildTimeline(n: number, c: CircuitCfg): Phase[] {
  const tl: Phase[] = [{ t: 'ready', s: 5, r: 0, k: 0 }];
  for (let r = 0; r < c.rounds; r++) for (let k = 0; k < n; k++) {
    tl.push({ t: 'work', s: c.work, r, k });
    if (k < n - 1) { if (c.rest > 0) tl.push({ t: 'rest', s: c.rest, r, k: k + 1 }); }
    else if (r < c.rounds - 1) tl.push({ t: 'rround', s: c.rr, r: r + 1, k: 0 });
  }
  return tl;
}
export const circMin = (n: number, c: CircuitCfg) => Math.round((n * (c.work + c.rest) * c.rounds + (c.rounds - 1) * c.rr) / 60);
export function warmups(top: number): [number, number][] { const r = (v: number) => Math.round((top * v) / 2.5) * 2.5; return [[r(0.5), 8], [r(0.75), 5]]; }
