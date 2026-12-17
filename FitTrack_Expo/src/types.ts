export type Exercise = {
  id: string; name: string; p: string; s: string[]; eq: string; d: string; f: string;
  timed: boolean; custom?: boolean;
};
export type Pose = {
  h: string; t: string; a?: string; b?: string; l?: string; m?: string; q?: string; front?: number;
  fx?: Fx[];
};
export type Fx =
  | { k: 'line'; x1: number; y1: number; x2: number; y2: number; c: string; w: number }
  | { k: 'rect'; x: number; y: number; w: number; h: number; c: string }
  | { k: 'path'; d: string; c: string; w: number };
export type CircuitCfg = { work: number; rest: number; rr: number; rounds: number };
export type Template = { n: string; c: string; d: string; x: string[]; cf?: CircuitCfg };
export type SetRec = { w: number; r: number; done: boolean; wu?: boolean };
export type SessionEx = { id: string; sets: SetRec[]; ss?: boolean; fb?: 'easy' | 'ok' | 'hard' };
export type Session = {
  id: string; start: number; end: number; name: string; ex: SessionEx[];
  circuit?: boolean; plan?: boolean; cf?: CircuitCfg | null;
};
export type ActiveWorkout = { start: number; name: string; plan?: boolean; ex: SessionEx[] };
export type Routine = { id: string; name: string; ids: string[]; cf?: CircuitCfg | null };
export type Checkin = { d: string; t: number; sleep: number; sore: number; energy: number };
export type Measurement = { id: string; t: number; k: string; v: number };
export type Photo = { id: string; t: number; uri: string };
export type Profile = {
  onboarded: boolean; goal: string; level: 'Beginner' | 'Intermediate' | 'Advanced';
  equip: string[]; days: number; weightKg: number; planOn: boolean; planDone: number;
  model: string;
};
export type FbMap = Record<string, 'easy' | 'ok' | 'hard'>;
export type Snapshot = {
  profile: Profile; fav: string[]; custom: Exercise[]; sessions: Session[]; routines: Routine[];
  checkins: Checkin[]; meas: Measurement[]; photos: Photo[]; weights: { t: number; w: number }[];
  fb: FbMap; freezes: number[]; chalDone: string[]; active: ActiveWorkout | null;
};
