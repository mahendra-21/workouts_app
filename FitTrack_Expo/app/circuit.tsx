import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAwake } from '../src/ui/awake';
import Svg, { Circle } from 'react-native-svg';
import { pickerBridge } from '../src/features/bridge';
import { useCirc } from '../src/features/circuitStore';
import { circMin } from '../src/engine';
import { byId, useStore } from '../src/store';
import { buzz, tick, scheduleRestEnd, cancelScheduled } from '../src/notify';
import { Fig } from '../src/ui/Fig';
import { Bar, Btn, Card, H1, H2, Row, Screen, T } from '../src/ui/kit';
import { C } from '../src/ui/theme';

const PH = { ready: ['GET READY', C.or], work: ['WORK', C.ac], rest: ['REST', C.ac2], rround: ['ROUND BREAK', '#7C9CFF'] } as const;

function Setup() {
  const c = useCirc(), router = useRouter(), save = useStore((s) => s.saveRoutine), toast = useStore((s) => s.toast);
  const stepper = (k: 'work' | 'rest' | 'rounds' | 'rr', label: string, unit: string) => (
    <Row style={{ justifyContent: 'space-between', paddingVertical: 6 }}><T>{label}</T>
      <Row><Btn small title="−" onPress={() => c.setCf(k, -1)} /><T b style={{ width: 64, textAlign: 'center' }}>{c.cf[k]}{unit}</T><Btn small title="+" onPress={() => c.setCf(k, 1)} /></Row></Row>);
  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}><H1>{c.name}</H1><Btn small title="Close" onPress={() => router.back()} /></Row>
      <T mu sm style={{ marginVertical: 6 }}>Circuit: do each station in turn, rest, repeat for every round.</T>
      <Card>{stepper('work', 'Work', ' s')}{stepper('rest', 'Rest between stations', ' s')}{stepper('rounds', 'Rounds', '')}{stepper('rr', 'Rest between rounds', ' s')}
        <T sm style={{ color: C.ac2, marginTop: 4 }}>Total about {circMin(c.ids.length, c.cf)} min · {c.ids.length * c.cf.rounds} work intervals</T></Card>
      <H2>Stations ({c.ids.length})</H2>
      {c.ids.map((id, i) => { const e = byId(id); return (
        <Card key={id + i} style={{ padding: 8 }}><Row><T mu style={{ width: 18 }}>{i + 1}</T><View style={{ width: 56, backgroundColor: C.card2, borderRadius: 12, alignItems: 'center' }}><Fig e={e} width={52} anim={false} /></View>
          <View style={{ flex: 1 }}><T b>{e.name}</T><T mu sm>{e.p}</T></View>
          <Pressable onPress={() => c.moveUp(i)} hitSlop={10}><T>↑</T></Pressable><Pressable onPress={() => c.removeAt(i)} hitSlop={10}><T style={{ color: C.rd }}>✕</T></Pressable></Row></Card>); })}
      <Btn title="+ Add station" onPress={() => { pickerBridge.cb = (x) => useCirc.getState().addIds(x); router.push('/picker'); }} />
      <Btn title="Save to My routines" disabled={c.ids.length < 2} onPress={() => { save(c.name, c.ids, c.cf); toast('Saved to My routines'); }} style={{ marginTop: 8 }} />
      <Btn primary title="Start circuit" disabled={c.ids.length < 2} onPress={c.begin} style={{ marginTop: 8 }} />
    </Screen>
  );
}

function Run() {
  useAwake('circuit');
  const c = useCirc(), router = useRouter(), log = useStore((s) => s.logCircuit), [, force] = useState(0), [confirm, setConfirm] = useState(false);
  const p = c.tl[c.i], rem = Math.max(0, c.paused ? c.left : (c.end - Date.now()) / 1000);
  useEffect(() => {
    const id = setInterval(() => {
      const s = useCirc.getState(); if (s.stage !== 'run' || s.paused) return;
      const r = (s.end - Date.now()) / 1000;
      if (r <= 0) { if (s.step(1)) finish(); else { tick(); } } else force((n) => n + 1);
    }, 200);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Local notification at the end of the current phase so a locked screen still alerts you.
  useEffect(() => {
    let id: string | null = null; const ph = useCirc.getState().tl[c.i];
    if (!c.paused && ph) scheduleRestEnd(Math.max(1, (c.end - Date.now()) / 1000), ph.t === 'work' ? 'Rest' : 'Go!', ph.t === 'work' ? 'Station done' : 'Next station').then((x) => { id = x; });
    return () => { cancelScheduled(id); };
  }, [c.i, c.paused, c.end]);
  const finish = () => { const s = useCirc.getState(); log(s.name, s.ids, s.cf, s.start); buzz(); s.reset(); router.replace('/summary'); };
  const stop = () => {
    if (!confirm) { setConfirm(true); setTimeout(() => setConfirm(false), 3000); return; }
    const s = useCirc.getState(), worked = s.tl.slice(0, s.i).some((x) => x.t === 'work');
    if (worked) log(s.name + ' (partial)', s.ids, s.cf, s.start, Math.max(1, s.tl[s.i].r)); s.reset();
    router.replace(worked ? '/summary' : '/(tabs)/workout');
  };
  const [lab, col] = PH[p.t], cur = byId(c.ids[p.k]), total = c.tl.reduce((a, x) => a + x.s, 0), doneS = c.tl.slice(0, c.i).reduce((a, x) => a + x.s, 0), circ = 2 * Math.PI * 70;
  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}><T mu sm>{c.name}</T><T mu sm>{p.t === 'ready' ? 'Starting' : `Round ${p.r + 1}/${c.cf.rounds} · Station ${p.k + 1}/${c.ids.length}`}</T></Row>
      <View style={{ marginVertical: 8 }}><Bar v={doneS / total} /></View>
      <View style={{ alignItems: 'center', marginVertical: 6 }}>
        <Svg width={230} height={230} viewBox="0 0 160 160"><Circle cx={80} cy={80} r={70} fill="none" stroke="#232B47" strokeWidth={10} />
          <Circle cx={80} cy={80} r={70} fill="none" stroke={col} strokeWidth={10} strokeLinecap="round" strokeDasharray={`${circ} ${circ}`} strokeDashoffset={circ * (1 - rem / p.s)} transform="rotate(-90 80 80)" /></Svg>
        <View style={{ position: 'absolute', top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}><T sm style={{ color: col, letterSpacing: 2 }}>{lab}</T><T style={{ fontSize: 56, fontWeight: '800' }}>{Math.ceil(rem)}</T></View>
      </View>
      <View style={{ alignSelf: 'center', backgroundColor: C.card, borderRadius: 18, padding: 4 }}><Fig e={cur} width={170} /></View>
      <T b style={{ fontSize: 22, textAlign: 'center', marginTop: 8 }}>{p.t === 'work' ? cur.name : p.t === 'ready' ? 'First up: ' + cur.name : 'Next: ' + cur.name}</T>
      <T mu sm style={{ textAlign: 'center', marginBottom: 14 }}>{p.t === 'work' ? 'Target: ' + cur.p : p.t === 'ready' ? '' : 'Rest and breathe'}</T>
      <Row><Btn title="⏮" onPress={() => c.step(-1)} style={{ flex: 1 }} /><Btn primary title={c.paused ? '▶ Resume' : '⏸ Pause'} onPress={c.togglePause} style={{ flex: 2 }} /><Btn title="⏭" onPress={() => { if (c.step(1)) finish(); }} style={{ flex: 1 }} /></Row>
      <Btn danger title={confirm ? 'Tap again to end' : 'End circuit'} onPress={stop} style={{ marginTop: 8 }} />
    </Screen>
  );
}
export default function Circuit() { const stage = useCirc((s) => s.stage); return stage === 'run' ? <Run /> : <Setup />; }
