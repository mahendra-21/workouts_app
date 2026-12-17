import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path, Polygon, Line, Rect, Text as SText } from 'react-native-svg';
import { MUSCLES } from '../data/exercises';
import { T } from './kit';
import { C } from './theme';

const md = (t: number) => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
export function LineChart({ pts, h = 120, unit = '' }: { pts: { x: number; y: number }[]; h?: number; unit?: string }) {
  if (pts.length < 2) return <View style={{ paddingVertical: 24, alignItems: 'center' }}><T mu sm>{pts.length ? 'Log one more entry to see a trend.' : 'No data yet.'}</T></View>;
  const w = 300, ys = pts.map((p) => p.y), mn = Math.min(...ys), mx = Math.max(...ys), pad = (mx - mn || 1) * 0.15, lo = mn - pad, hi = mx + pad;
  const x0 = Math.min(...pts.map((p) => p.x)), x1 = Math.max(...pts.map((p) => p.x));
  const X = (x: number) => 10 + ((x - x0) / (x1 - x0 || 1)) * (w - 20), Y = (y: number) => h - 18 - ((y - lo) / (hi - lo)) * (h - 30);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${X(p.x).toFixed(1)} ${Y(p.y).toFixed(1)}`).join('');
  return <Svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`}>
    <Path d={d} fill="none" stroke={C.ac} strokeWidth={2.5} strokeLinejoin="round" />
    {pts.map((p, i) => <Circle key={i} cx={X(p.x)} cy={Y(p.y)} r={3} fill={C.ac2} />)}
    <SText x={10} y={h - 3} fontSize={10} fill={C.mu}>{md(x0)}</SText><SText x={w - 10} y={h - 3} fontSize={10} fill={C.mu} textAnchor="end">{md(x1)}</SText>
    <SText x={w - 10} y={10} fontSize={10} fill={C.mu} textAnchor="end">{Math.round(mx)}{unit}</SText><SText x={w - 10} y={h - 22} fontSize={10} fill={C.mu} textAnchor="end">{Math.round(mn)}{unit}</SText>
  </Svg>;
}
export function Cols({ v, labels }: { v: number[]; labels: string[] }) {
  const mx = Math.max(1, ...v), n = v.length, step = 280 / n;
  return <Svg width="100%" height={120} viewBox="0 0 280 120">{v.map((x, i) => {
    const hh = Math.max(2, (x / mx) * 86), last = i === n - 1;
    return <React.Fragment key={i}><Rect x={i * step + 6} y={100 - hh} width={step - 11} height={hh} rx={6} fill={last ? C.ac : C.ac2} opacity={last ? 1 : 0.6} /><SText x={i * step + step / 2} y={114} fontSize={10} fill={C.mu} textAnchor="middle">{labels[i]}</SText></React.Fragment>;
  })}</Svg>;
}
export function Radar({ v }: { v: Record<string, number> }) {
  const cx = 120, cy = 112, R = 78, N = MUSCLES.length, mx = Math.max(6, ...MUSCLES.map((m) => v[m] ?? 0));
  const P = (i: number, k: number): [number, number] => [cx + Math.sin((i / N) * 6.2832) * R * k, cy - Math.cos((i / N) * 6.2832) * R * k];
  const ring = (k: number) => MUSCLES.map((_, i) => P(i, k).map((n) => n.toFixed(1)).join(',')).join(' ');
  return <Svg width="100%" height={230} viewBox="0 0 240 230">
    {[0.33, 0.66, 1].map((k) => <Polygon key={k} points={ring(k)} fill="none" stroke={C.ln} />)}
    {MUSCLES.map((_, i) => { const [x, y] = P(i, 1); return <Line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke={C.ln} />; })}
    <Polygon points={MUSCLES.map((m, i) => P(i, Math.max(0.04, (v[m] ?? 0) / mx)).map((n) => n.toFixed(1)).join(',')).join(' ')} fill="rgba(198,255,61,.25)" stroke={C.ac} strokeWidth={2} />
    {MUSCLES.map((m, i) => { const [x, y] = P(i, 1.2); return <SText key={m} x={x} y={y + 3} fontSize={10} fill={C.mu} textAnchor="middle">{m}</SText>; })}
  </Svg>;
}
export function CalHeat({ counts }: { counts: (dt: Date) => number }) {
  const end = new Date(); end.setHours(0, 0, 0, 0);
  const cells: React.ReactNode[] = [];
  for (let w = 0; w < 12; w++) for (let d = 0; d < 7; d++) {
    const dt = new Date(end.getTime() - ((11 - w) * 7 + (6 - d)) * 864e5), n = counts(dt);
    cells.push(<Rect key={w * 7 + d} x={w * 22} y={d * 22} width={18} height={18} rx={5} fill={n ? C.ac : '#232B47'} opacity={n ? Math.min(1, 0.55 + n * 0.25) : 1} />);
  }
  return <Svg width="100%" height={150} viewBox="0 0 262 152">{cells}</Svg>;
}
export function Ring({ p, label, size = 84 }: { p: number; label: string; size?: number }) {
  const c = 2 * Math.PI * 32;
  return <Svg width={size} height={size} viewBox="0 0 80 80"><Circle cx={40} cy={40} r={32} stroke="#232B47" strokeWidth={9} fill="none" />
    <Circle cx={40} cy={40} r={32} stroke={C.ac} strokeWidth={9} fill="none" strokeLinecap="round" strokeDasharray={`${c * Math.min(1, p)} ${c}`} transform="rotate(-90 40 40)" />
    <SText x={40} y={45} fontSize={16} fontWeight="800" fill={C.tx} textAnchor="middle">{label}</SText></Svg>;
}
