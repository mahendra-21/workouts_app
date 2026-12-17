import React, { useEffect } from 'react';
import Animated, { Easing, useAnimatedProps, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Line, Path, Polyline, Rect } from 'react-native-svg';
import { POSES, poseKey } from '../data/poses';
import type { Exercise, Fx, Pose } from '../types';

const AP = Animated.createAnimatedComponent(Polyline);
const AC = Animated.createAnimatedComponent(Circle);
const nums = (s: string) => s.replace(/,/g, ' ').trim().split(/\s+/).map(Number);
const shift = (a: number[], dx: number) => a.map((v, i) => (i % 2 === 0 ? v + dx : v));
function lerp(a: number[], b: number[], p: number) {
  'worklet';
  let s = '';
  for (let i = 0; i < a.length; i += 2) s += `${a[i] + (b[i] - a[i]) * p},${a[i + 1] + (b[i + 1] - a[i + 1]) * p} `;
  return s;
}
function Limb({ a, b, p, color, w, op = 1, anim }: { a: number[]; b: number[]; p: { value: number }; color: string; w: number; op?: number; anim: boolean }) {
  const props = useAnimatedProps(() => ({ points: lerp(a, b, anim ? p.value : 0) }));
  return <AP animatedProps={props} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={op} />;
}
const FxEl = ({ f }: { f: Fx }) => f.k === 'line' ? <Line x1={f.x1} y1={f.y1} x2={f.x2} y2={f.y2} stroke={f.c} strokeWidth={f.w} />
  : f.k === 'rect' ? <Rect x={f.x} y={f.y} width={f.w} height={f.h} rx={2} fill={f.c} />
  : <Path d={f.d} stroke={f.c} strokeWidth={f.w} fill="none" />;

/** Animated stick-figure demo of an exercise (two keyframe poses, eased back and forth). */
export function Fig({ e, width = 120, anim = true }: { e: Exercise; width?: number; anim?: boolean }) {
  const [A, B] = (POSES[poseKey(e)] ?? POSES.stand) as [Pose, Pose];
  const p = useSharedValue(0);
  useEffect(() => { if (anim) p.value = withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.cubic) }), -1, true); return () => { p.value = 0; }; }, [anim, p]);
  const back = A.front ? 0 : 3, h0 = nums(A.h), h1 = nums(B.h ?? A.h);
  const head = useAnimatedProps(() => ({ cx: h0[0] + (h1[0] - h0[0]) * (anim ? p.value : 0), cy: h0[1] + (h1[1] - h0[1]) * (anim ? p.value : 0) }));
  const L = (k: keyof Pose, color: string, w: number, op = 1, dx = 0) => {
    const sa = A[k] as string | undefined; if (!sa) return null;
    const a = shift(nums(sa), dx), b = shift(nums((B[k] as string | undefined) ?? sa), dx);
    return <Limb key={k + dx + color} a={a} b={b} p={p} color={color} w={w} op={op} anim={anim} />;
  };
  return (
    <Svg width={width} height={width * 0.8} viewBox="0 0 100 80">
      <Line x1={4} y1={73} x2={96} y2={73} stroke="#2A3354" strokeWidth={2} />
      {A.fx?.map((f, i) => <FxEl key={i} f={f} />)}
      {A.m ? L('m', '#19D3B5', 5) : L('l', '#19D3B5', 5, 0.45, back)}
      {!A.front && L('a', '#C6FF3D', 5, 0.45, 3)}
      {L('t', '#EEF2FF', 6)}
      {L('a', '#C6FF3D', 5)}
      {A.b && L('b', '#C6FF3D', 5)}
      {L('l', '#19D3B5', 5)}
      {A.q && L('q', '#FF9F43', 5)}
      <AC animatedProps={head} r={7} fill="#EEF2FF" />
    </Svg>
  );
}
