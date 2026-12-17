import React from 'react';
import Svg, { Circle, Ellipse, Rect, Text as SText } from 'react-native-svg';

/** Front/back body map. Tap a muscle (onPress) or just display colours from colorFn. */
export function BodyMap({ color, selected, onPress, height = 220 }: { color: (m: string) => string; selected?: string | null; onPress?: (m: string) => void; height?: number }) {
  const st = (m: string) => (selected === m ? { stroke: '#C6FF3D', strokeWidth: 2 } : {});
  const R = (m: string, x: number, y: number, w: number, h: number, r: number, o: number) => <Rect key={m + x + o} x={x + o} y={y} width={w} height={h} rx={r} fill={color(m)} onPress={onPress ? () => onPress(m) : undefined} {...st(m)} />;
  const E = (m: string, cx: number, cy: number, rx: number, ry: number, o: number) => <Ellipse key={m + cx + o} cx={cx + o} cy={cy} rx={rx} ry={ry} fill={color(m)} onPress={onPress ? () => onPress(m) : undefined} {...st(m)} />;
  return (
    <Svg width="100%" height={height} viewBox="0 0 240 214">
      <Circle cx={60} cy={18} r={12} fill="#232B47" />
      {E('Shoulders', 38, 48, 10, 8, 0)}{E('Shoulders', 82, 48, 10, 8, 0)}{R('Chest', 44, 44, 32, 24, 8, 0)}{R('Biceps', 24, 58, 10, 30, 5, 0)}{R('Biceps', 86, 58, 10, 30, 5, 0)}
      {R('Core', 46, 70, 28, 38, 8, 0)}{R('Quads', 44, 112, 14, 50, 7, 0)}{R('Quads', 62, 112, 14, 50, 7, 0)}{R('Calves', 44, 166, 12, 44, 6, 0)}{R('Calves', 64, 166, 12, 44, 6, 0)}
      <Circle cx={180} cy={18} r={12} fill="#232B47" />
      {E('Shoulders', 38, 48, 10, 8, 120)}{E('Shoulders', 82, 48, 10, 8, 120)}{R('Back', 44, 44, 32, 50, 8, 120)}{R('Triceps', 24, 58, 10, 30, 5, 120)}{R('Triceps', 86, 58, 10, 30, 5, 120)}
      {R('Glutes', 44, 96, 32, 20, 9, 120)}{R('Hamstrings', 44, 118, 14, 46, 7, 120)}{R('Hamstrings', 62, 118, 14, 46, 7, 120)}{R('Calves', 44, 166, 12, 44, 6, 120)}{R('Calves', 64, 166, 12, 44, 6, 120)}
      <SText x={60} y={212} fontSize={9} fill="#8A94B8" textAnchor="middle">FRONT</SText><SText x={180} y={212} fontSize={9} fill="#8A94B8" textAnchor="middle">BACK</SText>
    </Svg>
  );
}
