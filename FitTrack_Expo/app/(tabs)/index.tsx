import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import * as E from '../../src/engine';
import { ctx, useStore, byId } from '../../src/store';
import { BodyMap } from '../../src/ui/Body';
import { Bar, Btn, Big, Card, Chip, Chips, H1, H2, Row, Screen, T, Tag } from '../../src/ui/kit';
import { CalHeat, Ring } from '../../src/ui/charts';
import { C, heat } from '../../src/ui/theme';
import { useState } from 'react';

function WeekStrip() {
  const sessions = useStore((s) => s.sessions), names = ['S', 'M', 'T', 'W', 'T', 'F', 'S'], td = new Date(); td.setHours(0, 0, 0, 0);
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      {[6, 5, 4, 3, 2, 1, 0].map((o) => {
        const d = new Date(td.getTime() - o * 864e5), n = sessions.filter((s) => new Date(s.end).toDateString() === d.toDateString()).length;
        return <View key={o} style={{ alignItems: 'center' }}><T mu sm>{names[d.getDay()]}</T>
          <View style={{ width: 38, height: 38, borderRadius: 19, marginTop: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: n ? C.ac : C.card2, borderWidth: o === 0 ? 2 : 0, borderColor: C.or }}><T b style={{ color: n ? '#0B1020' : C.mu }}>{n ? '✓' : String(d.getDate())}</T></View></View>;
      })}
    </Row>
  );
}
function CheckinCard() {
  const checkins = useStore((s) => s.checkins), save = useStore((s) => s.saveCheckin), [v, setV] = useState<{ sleep?: number; sore?: number; energy?: number }>({});
  const c = ctx(), k = E.todayCheckin(c), r = E.readiness(c);
  if (k && r) return <Card><Row style={{ justifyContent: 'space-between' }}><T b>Readiness</T><T b style={{ color: r.low ? C.rd : r.high ? C.ac : C.or }}>{r.score}</T></Row><View style={{ marginVertical: 8 }}><Bar v={r.score / 100} color={r.low ? C.rd : r.high ? C.ac : C.or} /></View><T mu sm>{r.msg} Sleep {k.sleep}h · soreness {k.sore}/5 · energy {k.energy}/5</T></Card>;
  const row = (key: 'sleep' | 'sore' | 'energy', label: string, vals: number[], suf = '') => <View><T mu sm style={{ marginTop: 8, marginBottom: 4 }}>{label}</T><Chips>{vals.map((x) => <Chip key={x} title={x + suf} on={v[key] === x} onPress={() => setV({ ...v, [key]: x })} />)}</Chips></View>;
  const ok = !!(v.sleep && v.sore && v.energy);
  void checkins;
  return <Card><T b>Daily check-in</T><T mu sm>10 seconds. It tunes today's workout.</T>{row('sleep', 'Sleep last night', [4, 5, 6, 7, 8, 9], 'h')}{row('sore', 'Soreness (1 fresh, 5 very sore)', [1, 2, 3, 4, 5])}{row('energy', 'Energy (1 low, 5 high)', [1, 2, 3, 4, 5])}
    <Btn primary title="Save" disabled={!ok} style={{ marginTop: 10 }} onPress={() => save(v.sleep!, v.sore!, v.energy!)} /></Card>;
}

export default function Today() {
  const router = useRouter(), s = useStore(), c = ctx();
  const st = E.streak(c), wk = s.sessions.filter((x) => Date.now() - x.end < 7 * 864e5).length, goal = s.profile.days, f = E.fatigue(c);
  const sg = E.suggestToday(c), pd = E.planDay(c, s.profile.planDone), ch = E.challenge(c);
  const day = new Date().toDateString(), trainedToday = s.sessions.some((x) => new Date(x.end).toDateString() === day), frozenToday = s.freezes.some((t) => new Date(t).toDateString() === day);
  const canFreeze = !trainedToday && !frozenToday && st > 0 && !s.freezes.some((t) => Date.now() - t < 7 * 864e5);
  const startIds = (ids: string[], name: string, opt?: { plan?: boolean; deload?: boolean }) => { if (!ids.length) { s.toast('Add equipment in Profile'); return; } s.startWorkout(ids, name, opt); router.push('/workout'); };
  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View><H1>Today</H1><T mu>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</T></View>
        <View style={{ alignItems: 'flex-end' }}><Big color={C.or}>🔥{st}</Big><T mu sm>day streak</T></View>
      </Row>
      <Card style={{ marginTop: 14 }}><Row><Ring p={wk / goal} label={`${wk}/${goal}`} /><View style={{ flex: 1 }}><T b>This week</T><T mu sm>{wk} of {goal} workouts. {wk >= goal ? 'Goal reached!' : `${goal - wk} to go.`}</T></View></Row></Card>
      <Card><WeekStrip /></Card>
      {frozenToday ? <T mu sm style={{ marginBottom: 12 }}>❄ Streak freeze used today</T> : canFreeze ? <Btn title="❄ Use streak freeze (1 per week)" onPress={s.useFreeze} style={{ marginBottom: 12 }} /> : null}
      {s.active ? (
        <Card border={C.ac}><T b>Workout in progress</T><T mu sm>{s.active.ex.length} exercises</T><Btn primary title="Resume workout" onPress={() => router.push('/workout')} style={{ marginTop: 10 }} /></Card>
      ) : s.profile.planOn ? (
        <Card border={C.ac2}>
          <Row style={{ justifyContent: 'space-between' }}><Tag>PLAN · WEEK {pd.week}{pd.deload ? ' · DELOAD' : ''}</Tag><T mu sm>Day {pd.day} of {pd.days}</T></Row>
          <H2>{pd.name}</H2><T mu sm>{pd.ex.map((e) => e.name).join(' · ') || 'Add equipment in Profile'}</T>
          <T sm style={{ color: C.ac2, marginTop: 6 }}>Why? {pd.deload ? 'Deload week: lighter weights and fewer sets so you recover and come back stronger.' : `Next day in your ${s.profile.days}-day split. Exercises rotate each week for variety.`}</T>
          <Row style={{ marginTop: 12 }}><Btn primary title="Start workout" style={{ flex: 1 }} onPress={() => startIds(pd.ex.map((e) => e.id), pd.name, { plan: true, deload: pd.deload })} /><Btn title="Plan" onPress={() => router.push('/plan')} /><Btn title="Skip" onPress={s.planSkip} /></Row>
        </Card>
      ) : (
        <Card>
          <Row style={{ justifyContent: 'space-between' }}><Tag>SUGGESTED</Tag><T mu sm>~{sg.ex.length * 7} min</T></Row>
          <H2>{sg.name}</H2><T mu sm>{sg.ex.map((e) => e.name).join(' · ') || 'Add equipment in Profile to get suggestions'}</T>
          <T sm style={{ color: C.ac2, marginTop: 6 }}>Why? {sg.why}</T>
          <Row style={{ marginTop: 12 }}><Btn primary title="Start workout" style={{ flex: 1 }} onPress={() => startIds(sg.ex.map((e) => e.id), sg.name)} /><Btn title="Pick my own" onPress={() => router.push('/workout')} /></Row>
          <Btn title={`📅 Create my ${s.profile.days}-day weekly plan`} onPress={s.makePlan} style={{ marginTop: 8 }} />
        </Card>
      )}
      <Card onPress={() => router.push('/coach')} border={C.or}><Row><T style={{ fontSize: 28 }}>🤖</T><View style={{ flex: 1 }}><T b>AI coach</T><T mu sm>Describe what you want ("30 min dumbbell legs, sore knee") and get a workout built for you.</T></View></Row></Card>
      <CheckinCard />
      <Card><Tag>WEEKLY CHALLENGE</Tag><T b style={{ marginTop: 6, marginBottom: 8 }}>{ch.t}</T><Bar v={ch.v / ch.g} /><T mu sm style={{ marginTop: 6 }}>{ch.v.toLocaleString()} / {ch.g.toLocaleString()}{ch.done ? ' · Complete! 🏅' : ''}</T></Card>
      <H2>Muscle recovery</H2><Card><BodyMap color={(m) => heat(f[m] ?? 0)} /><Row style={{ justifyContent: 'center' }}><T mu sm>Fresh</T><View style={{ width: 90, height: 8, borderRadius: 4, backgroundColor: '#e8c13a' }} /><T mu sm>Fatigued</T></Row></Card>
      <H2>Consistency</H2><Card><CalHeat counts={(dt) => s.sessions.filter((x) => new Date(x.end).toDateString() === dt.toDateString()).length} /></Card>
      <H2>Insights</H2>{E.insights(c).map((i, k) => <Card key={k}><Tag>{i.t}</Tag><T style={{ marginTop: 6 }}>{i.m}</T></Card>)}
      <View style={{ height: 1 }}></View>
    </Screen>
  );
}
