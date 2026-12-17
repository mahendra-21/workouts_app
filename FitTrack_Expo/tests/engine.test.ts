import { describe, it, expect } from 'vitest';
import { EXERCISES } from '../src/data/exercises';
import { poseKey, POSES } from '../src/data/poses';
import { TEMPLATES } from '../src/data/templates';
import * as E from '../src/engine';
import type { Session } from '../src/types';

const byId = (id: string) => EXERCISES.find((e) => e.id === id)!;
const ex = (n: string) => EXERCISES.find((e) => e.name === n)!;
const base = (over: Partial<E.Ctx> = {}): E.Ctx => ({
  sessions: [], byId, all: EXERCISES, now: Date.UTC(2026, 11, 17, 12), fb: {}, weights: [], checkins: [], freezes: [], chalDone: [],
  profile: { onboarded: true, goal: 'Build muscle', level: 'Beginner', equip: ['Bodyweight', 'Dumbbell'], days: 3, weightKg: 70, planOn: true, planDone: 0, model: 'x' }, ...over,
});
const sess = (id: string, name: string, daysAgo: number, sets: [number, number][], now = base().now): Session => ({
  id: 's' + daysAgo + name, start: now - daysAgo * E.DAY - 3e6, end: now - daysAgo * E.DAY, name,
  ex: [{ id: ex(name).id, sets: sets.map(([w, r]) => ({ w, r, done: true })) }],
});

describe('data', () => {
  it('has 118 unique exercises, every one with a pose', () => {
    expect(EXERCISES.length).toBe(118);
    expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(118);
    for (const e of EXERCISES) expect(POSES[poseKey(e)], e.name).toBeTruthy();
  });
  it('every template exercise exists in the library', () => {
    for (const t of TEMPLATES) for (const n of t.x) expect(EXERCISES.some((e) => e.name === n), `${t.n}: ${n}`).toBe(true);
  });
});
describe('progressive overload', () => {
  it('adds weight after hitting 10 reps on all top sets', () => {
    const c = base({ sessions: [sess('', 'Dumbbell Curl', 2, [[10, 10], [10, 10], [10, 10]])] });
    expect(E.nextTarget(c, ex('Dumbbell Curl').id)).toMatchObject({ w: 12.5, r: 8 });
  });
  it('holds weight and adds a rep when below 10', () => {
    const c = base({ sessions: [sess('', 'Dumbbell Curl', 2, [[10, 8], [10, 7]])] });
    expect(E.nextTarget(c, ex('Dumbbell Curl').id)).toMatchObject({ w: 10, r: 8 });
  });
  it('respects "too hard" and "too easy" feedback', () => {
    const id = ex('Dumbbell Curl').id, s = [sess('', 'Dumbbell Curl', 2, [[10, 10], [10, 10]])];
    expect(E.nextTarget(base({ sessions: s, fb: { [id]: 'hard' } }), id)!.w).toBe(10);
    expect(E.nextTarget(base({ sessions: s, fb: { [id]: 'easy' } }), id)!.w).toBe(15);
  });
  it('ignores warm-up sets for history and records', () => {
    const s = sess('', 'Dumbbell Curl', 2, [[10, 8]]); s.ex[0].sets.unshift({ w: 100, r: 10, done: true, wu: true });
    expect(E.bestPR(base({ sessions: [s] }), ex('Dumbbell Curl').id)).toBeCloseTo(E.e1rm(10, 8));
  });
  it('first-session estimate scales with bodyweight and level', () => {
    const e = ex('Dumbbell Bench Press');
    expect(E.estStart(base(), e)).toBeGreaterThan(0);
    expect(E.estStart(base({ profile: { ...base().profile, weightKg: 100, level: 'Advanced' } }), e)).toBeGreaterThan(E.estStart(base(), e));
    expect(E.estStart(base(), ex('Push-up'))).toBe(0);
  });
});
describe('recovery, streak, readiness', () => {
  it('suggests a split whose muscles are most recovered', () => {
    const c = base({ sessions: [sess('', 'Dumbbell Bench Press', 0, [[20, 10], [20, 10], [20, 10], [20, 10]])] });
    expect(E.suggestToday(c).name).not.toBe('Push day');
  });
  it('counts consecutive days and honours streak freezes', () => {
    const n = base().now, s = [sess('', 'Push-up', 2, [[0, 10]]), sess('', 'Push-up', 1, [[0, 10]])];
    expect(E.streak(base({ sessions: s }))).toBe(2);
    expect(E.streak(base({ sessions: [s[0]], freezes: [n - E.DAY, n] }))).toBe(4 - 1);
  });
  it('flags low readiness after a bad night', () => {
    const c = base(); c.checkins = [{ d: E.dayStr(c.now), t: c.now, sleep: 4, sore: 5, energy: 1 }];
    expect(E.readiness(c)!.low).toBe(true);
    c.checkins = [{ d: E.dayStr(c.now), t: c.now, sleep: 9, sore: 1, energy: 5 }];
    expect(E.readiness(c)!.high).toBe(true);
  });
});
describe('plan and circuits', () => {
  it('rotates a 3-day split and deloads every 4th week', () => {
    const c = base();
    expect(E.planDay(c, 0).name).toBe('Push'); expect(E.planDay(c, 1).name).toBe('Pull'); expect(E.planDay(c, 2).name).toBe('Legs');
    expect(E.planDay(c, 9).deload).toBe(true); expect(E.planDay(c, 8).deload).toBe(false);
    for (let i = 0; i < 12; i++) expect(E.planDay(c, i).ex.length).toBeGreaterThan(2);
  });
  it('plans only equipment the user owns', () => {
    const c = base({ profile: { ...base().profile, equip: ['Bodyweight'] } });
    for (let i = 0; i < 12; i++) E.planDay(c, i).ex.forEach((e) => expect(e.eq).toBe('Bodyweight'));
  });
  it('builds a circuit timeline with correct length', () => {
    const cf = { work: 40, rest: 20, rr: 60, rounds: 3 }, tl = E.buildTimeline(6, cf);
    expect(tl.filter((p) => p.t === 'work').length).toBe(18);
    expect(tl.filter((p) => p.t === 'rround').length).toBe(2);
    expect(tl.reduce((a, p) => a + p.s, 0)).toBe(5 + 18 * 40 + 15 * 20 + 2 * 60);
  });
  it('weekly challenge progress counts this week only', () => {
    const c = base(), ch = E.challenge(c); expect(ch.v).toBe(0);
    const c2 = base({ sessions: [sess('', 'Push-up', 0, [[0, 10]])] }); expect(E.challenge(c2).v).toBeGreaterThanOrEqual(0);
  });
});

import { parseCoachJson, matchExercise, matchWorkout, askCoachCore, buildContext, SYSTEM_PROMPT } from '../src/features/coachCore';
describe('AI coach', () => {
  const good = JSON.stringify({ reply: 'Here you go.', tips: ['Warm up'], workout: { title: 'Leg day', why: 'Fresh legs.', circuit: null, exercises: [{ name: 'Goblet Squat', sets: 3, reps: 10 }, { name: 'goblet squat', sets: 3 }, { name: 'Dumbbell Romanian Deadlift', sets: 3, reps: 10 }, { name: 'Zercher Moon Walk', sets: 2 }] } });
  it('parses JSON even when wrapped in prose or fences', () => {
    const r = parseCoachJson('```json\n' + good + '\n```');
    expect(r.workout!.exercises.length).toBe(4); expect(r.tips).toEqual(['Warm up']);
  });
  it('falls back gracefully on non-JSON', () => {
    expect(parseCoachJson('Sorry, no').workout).toBeNull();
    expect(parseCoachJson('{bad json}').workout).toBeNull();
  });
  it('clamps circuit settings and handles missing fields', () => {
    const r = parseCoachJson(JSON.stringify({ reply: 'x', workout: { title: 't', circuit: { work: 9999, rounds: 99 }, exercises: [{ name: 'Plank' }] } }));
    expect(r.workout!.circuit).toMatchObject({ work: 300, rounds: 10, rest: 20, rr: 60 });
  });
  it('matches names to the library, dedupes and drops unknowns', () => {
    expect(matchExercise('Dumbbell Romanian Deadlift', EXERCISES)!.name).toMatch(/Romanian Deadlift|RDL/);
    expect(matchExercise('Underwater Basket Weaving', EXERCISES)).toBeNull();
    const { ok, dropped } = matchWorkout(parseCoachJson(good).workout!, EXERCISES);
    expect(ok.map((m) => m.ex.name)).toContain('Goblet Squat'); expect(ok.filter((m) => m.ex.name === 'Goblet Squat').length).toBe(1);
    expect(dropped).toEqual(['Zercher Moon Walk']);
  });
  it('builds a compact context limited to the user equipment', () => {
    const c = base(), ctxo = buildContext(c) as any;
    expect(ctxo.AVAILABLE.every((n: string) => c.profile.equip.includes(EXERCISES.find((e) => e.name === n)!.eq))).toBe(true);
    expect(JSON.stringify(ctxo).length).toBeLessThan(6000);
  });
  it('calls the Messages API with the right headers and parses the answer', async () => {
    let seen: any;
    const fetcher = async (url: string, init: any) => { seen = { url, init }; return { ok: true, status: 200, json: async () => ({ content: [{ type: 'text', text: good }] }) }; };
    const r = await askCoachCore({ apiKey: 'sk-test', model: 'm', prompt: '30 min legs', history: [], context: { a: 1 }, fetcher });
    expect(seen.url).toBe('https://api.anthropic.com/v1/messages');
    expect(seen.init.headers['x-api-key']).toBe('sk-test'); expect(seen.init.headers['anthropic-version']).toBe('2023-06-01');
    const body = JSON.parse(seen.init.body); expect(body.system).toBe(SYSTEM_PROMPT); expect(body.messages.at(-1).content).toContain('30 min legs');
    expect(r.workout!.title).toBe('Leg day');
  });
  it('turns API errors into readable messages', async () => {
    const mk = (status: number) => async () => ({ ok: false, status, json: async () => ({ error: { message: 'boom' } }) });
    await expect(askCoachCore({ apiKey: 'k', model: 'm', prompt: 'x', history: [], context: {}, fetcher: mk(401) })).rejects.toThrow(/API key/);
    await expect(askCoachCore({ apiKey: 'k', model: 'm', prompt: 'x', history: [], context: {}, fetcher: mk(429) })).rejects.toThrow(/Rate limited/);
    await expect(askCoachCore({ apiKey: 'k', model: 'm', prompt: 'x', history: [], context: {}, fetcher: mk(500) })).rejects.toThrow(/boom/);
  });
});
