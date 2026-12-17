import React, { useEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAwake } from '../ui/awake';
import * as E from '../engine';
import { byId, ctx, useStore } from '../store';
import { Fig } from '../ui/Fig';
import { Btn, Card, Chip, Chips, H1, Row, T } from '../ui/kit';
import { C, mmss } from '../ui/theme';
import { pickerBridge } from './bridge';

const Cell = ({ v, onChange, disabled, keyboard, keyId }: { v: number; onChange: (n: number) => void; disabled?: boolean; keyboard: 'decimal-pad' | 'number-pad'; keyId: string }) => (
  <View style={{ flex: 1, minWidth: 0 }}><TextInput key={keyId} defaultValue={String(v)} editable={!disabled} keyboardType={keyboard} onChangeText={(t) => onChange(parseFloat(t.replace(',', '.')) || 0)} selectTextOnFocus
    style={{ width: '100%', minWidth: 0, backgroundColor: C.card2, color: C.tx, borderRadius: 12, paddingVertical: 10, textAlign: 'center', fontSize: 16, opacity: disabled ? 0.4 : 1 }} /></View>
);

export function ActiveWorkout() {
  useAwake('workout');
  const s = useStore(), a = s.active!, router = useRouter();
  const [, tick] = useState(0), [confirm, setConfirm] = useState(false);
  useEffect(() => { const id = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(id); }, []);
  const c = ctx();
  const done = a.ex.reduce((n, x) => n + E.working(x.sets).length, 0), v = a.ex.reduce((n, x) => n + E.working(x.sets).reduce((m, t) => m + t.w * t.r, 0), 0);
  const finish = () => { if (s.finishWorkout()) router.push('/summary'); };
  const open = () => { pickerBridge.cb = (ids) => useStore.getState().addExercises(ids); router.push('/picker'); };
  return (
    <View>
      <Row style={{ justifyContent: 'space-between', marginBottom: 12 }}>
        <View><H1>{a.name || 'Workout'}</H1><T mu sm>{mmss((Date.now() - a.start) / 1000)} · {done} sets · {Math.round(v)} kg</T></View>
        <Btn primary small title="Finish" onPress={finish} />
      </Row>
      {a.ex.map((x, ei) => {
        const e = byId(x.id), h = E.history(c, x.id), last = h.length ? h[h.length - 1].sets : null, tg = E.nextTarget(c, x.id), est = E.estStart(c, e);
        const allDone = x.sets.filter((t) => !t.wu).every((t) => t.done);
        return (
          <Card key={x.id + ei}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Row style={{ flex: 1 }}><View style={{ width: 72, backgroundColor: C.card2, borderRadius: 12, alignItems: 'center' }}><Fig e={e} width={68} /></View><T b style={{ flex: 1 }}>{e.name}</T></Row>
              <Pressable onPress={() => s.removeEx(ei)} accessibilityLabel="Remove exercise" hitSlop={10}><T mu>✕</T></Pressable>
            </Row>
            <T mu sm style={{ marginTop: 8 }}>{last ? 'Last: ' + last.map((t) => (e.timed ? t.r + 's' : t.w + '×' + t.r)).join(', ') : est > 0 ? `First time. Suggested start: ${est} kg. Adjust until it feels right.` : 'First time. Start light.'}</T>
            {tg ? <T sm style={{ color: C.ac2, marginTop: 4 }}>Target: {tg.w ? tg.w + ' kg × ' : ''}{tg.r} · {tg.why}</T> : null}
            <Row style={{ marginTop: 10 }}><T mu sm style={{ width: 28 }}>#</T><T mu sm style={{ flex: 1, textAlign: 'center' }}>{e.timed ? '—' : 'KG'}</T><T mu sm style={{ flex: 1, textAlign: 'center' }}>{e.timed ? 'SEC' : 'REPS'}</T><View style={{ width: 44 }} /></Row>
            {x.sets.map((t, si) => (
              <Row key={si} style={{ marginTop: 8 }}>
                <T mu style={{ width: 28 }}>{t.wu ? 'W' : si + 1 - x.sets.slice(0, si).filter((q) => q.wu).length}</T>
                <Cell keyId={`${ei}-${si}-w-${x.sets.length}-${t.wu ? 1 : 0}`} v={t.w} disabled={e.timed} keyboard="decimal-pad" onChange={(n) => s.setSetVal(ei, si, 'w', n)} />
                <Cell keyId={`${ei}-${si}-r-${x.sets.length}-${t.wu ? 1 : 0}`} v={t.r} keyboard="number-pad" onChange={(n) => s.setSetVal(ei, si, 'r', n)} />
                <Pressable accessibilityLabel="Complete set" onPress={() => { const m = s.toggleSet(ei, si); if (m) s.toast(m); }} style={{ width: 44, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: t.done ? C.ac : C.card2 }}><T style={{ color: t.done ? '#0B1020' : C.mu, fontSize: 18 }}>✓</T></Pressable>
              </Row>
            ))}
            <Row style={{ marginTop: 10, flexWrap: 'wrap' }}><Btn small title="+ Set" onPress={() => s.addSet(ei)} /><Btn small title="+ Warm-up" onPress={() => s.addWarmup(ei)} /><Btn small primary={!!x.ss} title="🔗 Superset" onPress={() => s.toggleSS(ei)} /></Row>
            {allDone && !e.timed ? <View><T mu sm style={{ marginTop: 10 }}>How did it feel? (tunes your next target)</T>
              <Chips>{([['easy', 'Too easy'], ['ok', 'Just right'], ['hard', 'Too hard']] as const).map(([k, l]) => <Chip key={k} title={l} on={x.fb === k} onPress={() => s.setFb(ei, k)} />)}</Chips></View> : null}
          </Card>
        );
      })}
      <Btn title="+ Add exercises" onPress={open} />
      <Btn danger title={confirm ? 'Tap again to discard' : 'Discard workout'} onPress={() => { if (!confirm) { setConfirm(true); setTimeout(() => setConfirm(false), 3000); } else s.cancelWorkout(); }} style={{ marginTop: 8 }} />
    </View>
  );
}
