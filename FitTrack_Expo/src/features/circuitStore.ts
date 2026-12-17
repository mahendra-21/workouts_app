import { create } from 'zustand';
import { buildTimeline, type Phase } from '../engine';
import type { CircuitCfg } from '../types';

type Circ = {
  name: string; ids: string[]; cf: CircuitCfg; stage: 'setup' | 'run';
  tl: Phase[]; i: number; end: number; paused: boolean; left: number; start: number;
  open(name: string, ids: string[], cf: CircuitCfg): void; setCf(k: keyof CircuitCfg, d: number): void;
  addIds(ids: string[]): void; removeAt(i: number): void; moveUp(i: number): void;
  begin(): void; step(d: number): boolean; togglePause(): void; reset(): void;
};
const LIM: Record<keyof CircuitCfg, [number, number, number]> = { work: [10, 300, 5], rest: [0, 120, 5], rounds: [1, 10, 1], rr: [0, 180, 15] };
export const useCirc = create<Circ>((set, get) => ({
  name: 'My circuit', ids: [], cf: { work: 40, rest: 20, rr: 60, rounds: 3 }, stage: 'setup', tl: [], i: 0, end: 0, paused: false, left: 0, start: 0,
  open(name, ids, cf) { set({ name, ids: [...ids], cf: { ...cf }, stage: 'setup', tl: [], i: 0, paused: false }); },
  setCf(k, d) { const [lo, hi, st] = LIM[k], cf = { ...get().cf }; cf[k] = Math.min(hi, Math.max(lo, cf[k] + d * st)); set({ cf }); },
  addIds(ids) { set({ ids: [...get().ids, ...ids] }); },
  removeAt(i) { const a = [...get().ids]; a.splice(i, 1); set({ ids: a }); },
  moveUp(i) { const a = [...get().ids]; if (i > 0) { [a[i - 1], a[i]] = [a[i], a[i - 1]]; set({ ids: a }); } },
  begin() { const { ids, cf } = get(), tl = buildTimeline(ids.length, cf); set({ tl, i: 0, stage: 'run', paused: false, start: Date.now(), end: Date.now() + tl[0].s * 1000 }); },
  step(d) { const { tl, i } = get(), n = Math.max(0, i + d); if (n >= tl.length) return true; set({ i: n, end: Date.now() + tl[n].s * 1000, paused: false }); return false; },
  togglePause() { const { paused, end, left } = get(); if (paused) set({ paused: false, end: Date.now() + left * 1000 }); else set({ paused: true, left: Math.max(0, (end - Date.now()) / 1000) }); },
  reset() { set({ stage: 'setup', tl: [], i: 0, paused: false }); },
}));
