import React from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { howTo } from '../../src/data/exercises';
import * as E from '../../src/engine';
import { byId, ctx, useStore } from '../../src/store';
import { BodyMap } from '../../src/ui/Body';
import { Fig } from '../../src/ui/Fig';
import { Btn, Card, H1, H2, Row, Screen, T, Tag } from '../../src/ui/kit';
import { LineChart } from '../../src/ui/charts';
import { C } from '../../src/ui/theme';

export default function ExerciseDetail() {
  const { id } = useLocalSearchParams<{ id: string }>(), router = useRouter(), fav = useStore((s) => s.fav.includes(id!)), toggle = useStore((s) => s.toggleFav), start = useStore((s) => s.startWorkout);
  useStore((s) => s.sessions);
  const e = byId(id!), c = ctx(), h = E.history(c, e.id), pts = h.map((x) => ({ x: x.t, y: Math.max(...x.sets.map((t) => E.e1rm(t.w, t.r))) }));
  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}><Btn small title="‹ Back" onPress={() => router.back()} /><Btn small title={fav ? '♥ Favorited' : '♡ Favorite'} onPress={() => toggle(e.id)} /></Row>
      <View style={{ height: 12 }} /><H1>{e.name}</H1>
      <Row style={{ flexWrap: 'wrap', marginVertical: 8 }}><Tag>{e.p}</Tag><Tag>{e.eq}</Tag><Tag>{e.d}</Tag>{e.s.map((m) => <Tag key={m}>+{m}</Tag>)}</Row>
      <Card style={{ alignItems: 'center' }}><Fig e={e} width={300} /><T mu sm>Movement preview</T></Card>
      <Card><BodyMap color={(m) => (m === e.p ? C.ac : e.s.includes(m) ? C.ac2 : '#2C3558')} /><T mu sm style={{ textAlign: 'center' }}>Lime = primary · Teal = secondary</T></Card>
      <Card><T b>How to</T>{howTo(e).map((s, i) => <T key={i} sm style={{ marginTop: 6 }}>{i + 1}. {s}</T>)}</Card>
      <Card><T b>Your history</T>{h.length ? <><T mu sm>Best e1RM {Math.round(E.bestPR(c, e.id))} kg · {h.length} sessions</T><LineChart pts={pts} h={100} /></> : <T mu sm>No sessions yet.</T>}</Card>
      <Btn primary title="Start workout with this" onPress={() => { start([e.id], 'Quick workout'); router.replace('/workout'); }} />
    </Screen>
  );
}
