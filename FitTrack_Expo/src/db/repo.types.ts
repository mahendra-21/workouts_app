import type { Checkin, Measurement, Photo, Routine, Session, Snapshot } from '../types';
export type KvKey = 'profile' | 'fav' | 'custom' | 'weights' | 'fb' | 'freezes' | 'chalDone' | 'active';
export interface Repo {
  load(): Promise<Snapshot>;
  putSession(s: Session): void;
  delSession(id: string): void;
  putRoutine(r: Routine): void;
  delRoutine(id: string): void;
  putCheckin(c: Checkin): void;
  putMeas(m: Measurement): void;
  putPhoto(p: Photo): void;
  delPhoto(id: string): void;
  kv(key: KvKey, value: unknown): void;
  reset(): void;
}
export const DEFAULT_PROFILE = {
  onboarded: false, goal: 'Build muscle', level: 'Beginner', equip: ['Bodyweight', 'Dumbbell'], days: 3, weightKg: 70,
  planOn: false, planDone: 0, model: 'claude-sonnet-5-5',
} as const;
export const emptySnapshot = (): Snapshot => ({
  profile: { ...DEFAULT_PROFILE, equip: [...DEFAULT_PROFILE.equip] } as Snapshot['profile'], fav: [], custom: [], sessions: [], routines: [], checkins: [],
  meas: [], photos: [], weights: [], fb: {}, freezes: [], chalDone: [], active: null,
});
