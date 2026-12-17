import * as E from '../engine';
import type { CircuitCfg, Exercise } from '../types';

export type CoachExercise = { name: string; sets?: number; reps?: number; seconds?: number; note?: string };
export type CoachWorkout = { title: string; why?: string; circuit?: CircuitCfg | null; exercises: CoachExercise[] };
export type CoachReply = { reply: string; workout: CoachWorkout | null; tips: string[] };
export type Matched = { ex: Exercise; plan: CoachExercise };
export type Turn = { role: 'user' | 'assistant'; content: string };

export const SYSTEM_PROMPT = `You are the coach inside FitTrack, a workout tracking app. You write safe, practical, specific workouts and give short, friendly advice.

Rules:
- Reply with ONE JSON object and nothing else (no markdown, no code fences). Schema:
  {"reply": string, "workout": null | {"title": string, "why": string, "circuit": null | {"work": number, "rest": number, "rounds": number, "rr": number}, "exercises": [{"name": string, "sets": number, "reps": number, "seconds": number, "note": string}]}, "tips": string[]}
- Use ONLY exercise names from the AVAILABLE list in the context, spelled exactly. Respect the user's equipment, level and time.
- "reply" is 1-3 sentences. "why" explains in one or two sentences how the workout fits their goal, recovery and history. Use "seconds" instead of "reps" for timed moves. For a circuit set "circuit" (work/rest/rr in seconds) and give "rounds" instead of per-exercise sets.
- Fit the requested duration: roughly 7 minutes per strength exercise, or work/rest x rounds x stations for circuits.
- Respect recovery: avoid muscles marked fatigued unless the user insists. If readiness is low, lower volume.
- If the user mentions pain or an injury: do not load that area, offer pain-free alternatives, and say that persistent or sharp pain should be checked by a doctor or physio. Never diagnose.
- If the request is not about training, answer briefly in "reply" with "workout": null.
- For a weekly review ("review my week"), put a short analysis in "reply", 2-4 specific "tips" and "workout": null.`;

export function buildContext(c: E.Ctx) {
  const f = E.fatigue(c), r = E.readiness(c), recent = c.sessions.slice(-5).map((s) => ({
    name: s.name, daysAgo: Math.floor((c.now - s.end) / E.DAY), sets: E.doneSets(s).length, exercises: s.ex.map((x) => c.byId(x.id).name).slice(0, 8), circuit: !!s.circuit,
  }));
  const ws = E.weekStart(c.now), week = c.sessions.filter((s) => s.end >= ws);
  const available = c.all.filter((e) => c.profile.equip.includes(e.eq)).map((e) => e.name);
  return {
    profile: { goal: c.profile.goal, level: c.profile.level, equipment: c.profile.equip, daysPerWeek: c.profile.days, bodyweightKg: c.profile.weightKg },
    readiness: r ? { score: r.score, note: r.msg } : 'no check-in today',
    fatiguedMuscles: Object.entries(f).filter(([, v]) => v > 0.5).map(([k]) => k),
    streakDays: E.streak(c), recentWorkouts: recent,
    thisWeek: { workouts: week.length, sets: week.reduce((n, s) => n + E.doneSets(s).length, 0), volumeKg: Math.round(week.reduce((n, s) => n + E.vol(s), 0)) },
    muscleSetsLast7Days: E.weekVol(c, 0),
    AVAILABLE: available,
  };
}

export function parseCoachJson(text: string): CoachReply {
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b <= a) return { reply: text.trim().slice(0, 600) || 'Sorry, I could not build that. Try rephrasing.', workout: null, tips: [] };
  try {
    const j = JSON.parse(text.slice(a, b + 1));
    const w = j.workout && Array.isArray(j.workout.exercises) ? j.workout : null;
    const num = (v: unknown) => (typeof v === 'number' && isFinite(v) ? v : undefined);
    return {
      reply: String(j.reply ?? '').slice(0, 800), tips: Array.isArray(j.tips) ? j.tips.map(String).slice(0, 6) : [],
      workout: w ? {
        title: String(w.title ?? 'Coach workout').slice(0, 60), why: w.why ? String(w.why).slice(0, 400) : undefined,
        circuit: w.circuit && num(w.circuit.work) ? { work: clamp(w.circuit.work, 10, 300), rest: clamp(num(w.circuit.rest) ?? 20, 0, 120), rr: clamp(num(w.circuit.rr) ?? 60, 0, 180), rounds: clamp(num(w.circuit.rounds) ?? num(w.rounds) ?? 3, 1, 10) } : null,
        exercises: w.exercises.filter((x: any) => x && typeof x.name === 'string').slice(0, 12).map((x: any) => ({ name: x.name, sets: num(x.sets), reps: num(x.reps), seconds: num(x.seconds), note: x.note ? String(x.note).slice(0, 120) : undefined })),
      } : null,
    };
  } catch { return { reply: 'I had trouble formatting that workout. Please try again.', workout: null, tips: [] }; }
}
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)));

const tok = (s: string) => new Set(s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean));
/** Maps a name from the model to a real library exercise (exact first, then best word overlap). */
export function matchExercise(name: string, all: Exercise[]): Exercise | null {
  const n = name.trim().toLowerCase(), exact = all.find((e) => e.name.toLowerCase() === n);
  if (exact) return exact;
  const a = tok(name); let best: Exercise | null = null, bs = 0;
  for (const e of all) { const b = tok(e.name); let i = 0; a.forEach((w) => b.has(w) && i++); const sc = i / (a.size + b.size - i); if (sc > bs) { bs = sc; best = e; } }
  return bs >= 0.5 ? best : null;
}
export function matchWorkout(w: CoachWorkout, all: Exercise[]) {
  const ok: Matched[] = [], dropped: string[] = [];
  for (const p of w.exercises) { const e = matchExercise(p.name, all); if (e && !ok.some((m) => m.ex.id === e.id)) ok.push({ ex: e, plan: p }); else if (!e) dropped.push(p.name); }
  return { ok, dropped };
}

export type Fetcher = (url: string, init: { method: string; headers: Record<string, string>; body: string }) => Promise<{ ok: boolean; status: number; json(): Promise<any> }>;
export async function askCoachCore(o: { apiKey: string; model: string; prompt: string; history: Turn[]; context: object; fetcher?: Fetcher }): Promise<CoachReply> {
  const f: Fetcher = o.fetcher ?? ((u, i) => fetch(u, i) as any);
  const messages: Turn[] = [...o.history.slice(-6), { role: 'user', content: `CONTEXT:\n${JSON.stringify(o.context)}\n\nREQUEST: ${o.prompt}` }];
  const res = await f('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': o.apiKey, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
    body: JSON.stringify({ model: o.model, max_tokens: 1600, system: SYSTEM_PROMPT, messages }),
  });
  const j = await res.json();
  if (!res.ok) { const m = j?.error?.message ?? `HTTP ${res.status}`; throw new Error(res.status === 401 ? 'Your API key was rejected. Check it in Profile.' : res.status === 429 ? 'Rate limited. Wait a moment and try again.' : String(m)); }
  const text = (j.content ?? []).filter((b: any) => b.type === 'text').map((b: any) => b.text).join('\n');
  return parseCoachJson(text);
}
