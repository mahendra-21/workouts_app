import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { ActiveWorkout } from '../../src/features/ActiveWorkout';
import { pickerBridge } from '../../src/features/bridge';
import { useCirc } from '../../src/features/circuitStore';
import { Fig } from '../../src/ui/Fig';
import { TCATS, TEMPLATES } from '../../src/data/templates';
import { circMin, doneSets, vol } from '../../src/engine';
import { byId, allExercises, useStore } from '../../src/store';
import { Btn, Card, Chip, Chips, H1, H2, Row, Screen, T, Tag } from '../../src/ui/kit';
import { C, ago } from '../../src/ui/theme';
import type { Template } from '../../src/types';

const ids = (t: Template) => t.x.map((n) => allExercises().find((e) => e.name === n)).filter(Boolean).map((e) => e!.id);

export default function WorkoutTab() {
  const s = useStore(), router = useRouter(), circ = useCirc(), [cat, setCat] = useState<string>('All'), [delId, setDelId] = useState<string | null>(null);
  if (s.active) return <Screen><ActiveWorkout /></Screen>;
  const quick = () => { pickerBridge.cb = (x) => { s.startWorkout(x, 'Quick workout'); }; router.push('/picker'); };
  const newCirc = () => { circ.open('My circuit', [], { work: 40, rest: 20, rr: 60, rounds: 3 }); pickerBridge.cb = (x) => useCirc.getState().addIds(x); router.push('/circuit'); setTimeout(() => router.push('/picker'), 60); };
  const startT = (t: Template) => { if (t.cf) { circ.open(t.n, ids(t), t.cf); router.push('/circuit'); } else s.startWorkout(ids(t), t.n.split(' (')[0]); };
  const recent = s.sessions.slice(-8).reverse();
  return (
    <Screen>
      <H1>Workout</H1><T mu style={{ marginBottom: 14 }}>Lift, circuit, HIIT or stretch.</T>
      <Btn primary title="+ Quick workout (pick exercises)" onPress={quick} />
      <Btn title="⟳ Build a circuit" onPress={newCirc} style={{ marginTop: 8 }} />
      <Btn title="🤖 Ask the AI coach" onPress={() => router.push('/coach')} style={{ marginTop: 8 }} />
      {s.routines.length ? <><H2>My routines</H2>{s.routines.map((r) => (
        <Card key={r.id}><Row style={{ justifyContent: 'space-between' }}><View style={{ flex: 1 }}><T b>{r.name}</T><T mu sm>{r.ids.length} exercises{r.cf ? ` · circuit ${r.cf.work}s/${r.cf.rest}s × ${r.cf.rounds}` : ''}</T></View>
          <Btn small primary title="Start" onPress={() => { if (r.cf) { circ.open(r.name, r.ids, r.cf); router.push('/circuit'); } else s.startWorkout(r.ids, r.name); }} />
          <Btn small danger title={delId === r.id ? 'Sure?' : '✕'} onPress={() => { if (delId === r.id) { s.deleteRoutine(r.id); setDelId(null); } else { setDelId(r.id); setTimeout(() => setDelId(null), 3000); } }} /></Row></Card>))}</> : null}
      <H2>Programs &amp; circuits</H2>
      <Chips scroll>{TCATS.map((x) => <Chip key={x} title={x} on={cat === x} onPress={() => setCat(x)} />)}</Chips>
      {TEMPLATES.filter((t) => cat === 'All' || t.c === cat).map((t) => {
        const tid = ids(t);
        return (
          <Card key={t.n} style={{ marginTop: 10 }}>
            <Row style={{ justifyContent: 'space-between' }}><T b style={{ flex: 1 }}>{t.n}</T><Tag>{t.c}</Tag></Row>
            <Row style={{ marginVertical: 8 }}>{tid.slice(0, 4).map((id) => <View key={id} style={{ flex: 1, backgroundColor: C.card2, borderRadius: 12, alignItems: 'center' }}><Fig e={byId(id)} width={60} anim={false} /></View>)}</Row>
            <T mu sm>{t.cf ? `${t.cf.work}s on / ${t.cf.rest}s off · ${t.cf.rounds} round${t.cf.rounds > 1 ? 's' : ''} · ` : ''}{tid.length} exercises · {t.cf ? circMin(tid.length, t.cf) + ' min' : t.d}</T>
            <T mu sm style={{ marginTop: 2, marginBottom: 10 }}>{tid.map((id) => byId(id).name).join(' · ')}</T>
            <Btn primary={!!t.cf} title={t.cf ? 'Start circuit' : 'Start workout'} onPress={() => startT(t)} />
          </Card>
        );
      })}
      {recent.length ? <><H2>Recent (tap to edit)</H2>{recent.map((x) => <Card key={x.id} onPress={() => router.push(`/edit/${x.id}`)}><Row style={{ justifyContent: 'space-between' }}><View><T b>{x.name || 'Workout'}</T><T mu sm>{ago(x.end)} · {doneSets(x).length} sets{x.circuit ? ' · circuit' : ` · ${Math.round(vol(x))} kg`}</T></View><T mu>✎</T></Row></Card>)}</> : null}
    </Screen>
  );
}
