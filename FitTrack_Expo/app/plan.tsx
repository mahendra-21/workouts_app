import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { ctx, useStore } from '../src/store';
import * as E from '../src/engine';
import { Btn, Card, H1, Row, Screen, T, Tag } from '../src/ui/kit';
import { C } from '../src/ui/theme';

export default function Plan() {
  const router = useRouter(), s = useStore(), c = ctx(), days = s.profile.days, per = days * 4, done = s.profile.planDone, base = Math.floor(done / per) * per;
  const start = (i: number) => { const d = E.planDay(c, i); if (!d.ex.length) { s.toast('Add equipment in Profile'); return; } s.startWorkout(d.ex.map((e) => e.id), d.name, { plan: true, deload: d.deload }); router.replace('/workout'); };
  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}><H1>Your plan</H1><Btn small title="Close" onPress={() => router.back()} /></Row>
      <T mu sm style={{ marginVertical: 8 }}>{days} days per week · {s.profile.goal} · tap a day to start it. Change days or equipment in Profile.</T>
      {[0, 1, 2, 3].map((w) => (
        <Card key={w}><Row style={{ justifyContent: 'space-between' }}><T b>Week {w + 1}</T>{w === 3 ? <Tag color={C.or}>DELOAD</Tag> : null}</Row>
          {Array.from({ length: days }, (_, k) => { const i = base + w * days + k, d = E.planDay(c, i); return (
            <Card key={k} onPress={() => start(i)} style={{ marginTop: 8, marginBottom: 0, backgroundColor: C.card2 }}><Row><T mu style={{ width: 20 }}>{i < done ? '✓' : k + 1}</T><View style={{ flex: 1 }}><T b>{d.name}</T><T mu sm>{d.ex.length} exercises{d.deload ? ' · 2 sets, lighter' : ''}</T></View><T style={{ color: C.ac }}>▶</T></Row></Card>); })}
        </Card>))}
      <Btn danger title="Remove plan" onPress={() => { s.removePlan(); router.back(); }} />
    </Screen>
  );
}
