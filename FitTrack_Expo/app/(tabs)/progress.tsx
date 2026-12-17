import React, { useState } from 'react';
import { Image, Platform, Pressable, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as E from '../../src/engine';
import { MUSCLES } from '../../src/data/exercises';
import { byId, ctx, useStore } from '../../src/store';
import { Btn, Big, Card, Chip, Chips, H1, H2, Input, Row, Screen, T } from '../../src/ui/kit';
import { Cols, LineChart, Radar, CalHeat } from '../../src/ui/charts';
import { C } from '../../src/ui/theme';

function Bars({ data, max }: { data: [string, number][]; max: number }) {
  return <View>{data.map(([k, v]) => <Row key={k} style={{ marginVertical: 4 }}><T mu sm style={{ width: 78 }}>{k}</T><View style={{ flex: 1, height: 10, backgroundColor: C.card2, borderRadius: 6 }}><View style={{ width: `${Math.min(100, (v / max) * 100)}%`, height: 10, borderRadius: 6, backgroundColor: C.ac }} /></View><T sm style={{ width: 26, textAlign: 'right' }}>{v}</T></Row>)}</View>;
}
function Badges() {
  const s = useStore(), c = ctx(), sets = s.sessions.reduce((a, x) => a + E.doneSets(x).length, 0), tv = s.sessions.reduce((a, x) => a + E.vol(x), 0), st = E.streak(c);
  const mus = new Set(s.sessions.filter((x) => Date.now() - x.end < 7 * 864e5).flatMap((x) => x.ex.map((y) => byId(y.id).p)));
  const B: [string, string, boolean][] = [['🚀', 'First workout', s.sessions.length >= 1], ['🔥', '3-day streak', st >= 3], ['⚡', '7-day streak', st >= 7], ['💪', '10 workouts', s.sessions.length >= 10], ['🎯', '100 sets', sets >= 100], ['🏋️', '10,000 kg lifted', tv >= 10000], ['🌈', '5 muscle groups in a week', mus.size >= 5], ['🔁', 'Finished a circuit', s.sessions.some((x) => x.circuit)], ['🏅', 'Won a weekly challenge', s.chalDone.length >= 1], ['📅', 'Finished a plan week', s.profile.planDone >= s.profile.days], ['🧘', 'Did mobility work', s.sessions.some((x) => x.ex.some((y) => byId(y.id).p === 'Mobility'))]];
  return <View><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{B.map(([i, l, ok]) => <View key={l} style={{ width: '31%', backgroundColor: C.card2, borderRadius: 14, padding: 10, alignItems: 'center', opacity: ok ? 1 : 0.35 }}><T style={{ fontSize: 26 }}>{i}</T><T sm style={{ textAlign: 'center' }}>{l}</T></View>)}</View><T mu sm style={{ marginTop: 8 }}>{B.filter((b) => b[2]).length} of {B.length} unlocked</T></View>;
}
function Photos() {
  const photos = useStore((s) => s.photos), add = useStore((s) => s.addPhoto), del = useStore((s) => s.deletePhoto), toast = useStore((s) => s.toast);
  const [pa, setPa] = useState(0), [pb, setPb] = useState<number | null>(null), [frac, setFrac] = useState(0.5), [confirm, setConfirm] = useState<string | null>(null), [w, setW] = useState(300);
  const pick = async (cam: boolean) => {
    try {
      const perm = cam ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) { toast('Permission needed'); return; }
      const r = await (cam ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync)({ mediaTypes: ['images'], quality: 0.6, allowsEditing: false });
      if (r.canceled || !r.assets[0]) return;
      let uri = r.assets[0].uri;
      if (Platform.OS !== 'web' && FileSystem.documentDirectory) { const dest = FileSystem.documentDirectory + `photo_${Date.now()}.jpg`; await FileSystem.copyAsync({ from: uri, to: dest }); uri = dest; }
      add(uri); setPa(0); setPb(null); toast('Photo added');
    } catch { toast('Could not add the photo'); }
  };
  const a = Math.max(0, Math.min(pa, photos.length - 1)), b = Math.max(0, Math.min(pb ?? photos.length - 1, photos.length - 1));
  return (
    <Card>
      <Row><Btn title="📷 Camera" onPress={() => pick(true)} style={{ flex: 1 }} /><Btn title="🖼 Library" onPress={() => pick(false)} style={{ flex: 1 }} /></Row>
      {photos.length >= 2 ? <View style={{ marginTop: 10 }}>
        <T mu sm style={{ marginBottom: 6 }}>Drag to compare {new Date(photos[a].t).toLocaleDateString()} with {new Date(photos[b].t).toLocaleDateString()}</T>
        <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ borderRadius: 14, overflow: 'hidden', aspectRatio: 0.8 }}
          onStartShouldSetResponder={() => true} onResponderMove={(e) => setFrac(Math.max(0, Math.min(1, e.nativeEvent.locationX / w)))} onResponderGrant={(e) => setFrac(Math.max(0, Math.min(1, e.nativeEvent.locationX / w)))}>
          <Image source={{ uri: photos[a].uri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
          <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: `${frac * 100}%`, overflow: 'hidden' }}><Image source={{ uri: photos[b].uri }} style={{ width: w, height: '100%' }} resizeMode="cover" /></View>
          <View style={{ position: 'absolute', top: 0, bottom: 0, left: `${frac * 100}%`, width: 3, backgroundColor: C.ac }} />
        </View></View> : <T mu sm style={{ marginTop: 8 }}>Add two photos to compare them. Photos stay on this device.</T>}
      {photos.length ? <Row style={{ marginTop: 10, flexWrap: 'wrap' }}>{photos.map((p, i) => <Pressable key={p.id} onPress={() => (i === b ? null : setPa(i))} onLongPress={() => setPb(i)}><View><Image source={{ uri: p.uri }} style={{ width: 60, height: 80, borderRadius: 10, borderWidth: i === a ? 2 : 0, borderColor: C.ac }} />
        <Pressable onPress={() => { if (confirm === p.id) { del(p.id); setConfirm(null); setPa(0); setPb(null); } else { setConfirm(p.id); setTimeout(() => setConfirm(null), 3000); } }} style={{ position: 'absolute', top: 2, right: 4 }}><T sm>{confirm === p.id ? '⚠' : '✕'}</T></Pressable></View></Pressable>)}</Row> : null}
    </Card>
  );
}

export default function Progress() {
  const s = useStore(), c = ctx(), [pe, setPe] = useState<string | null>(null), [mk, setMk] = useState('Waist'), [mv, setMv] = useState(''), [bw, setBw] = useState('');
  if (!s.sessions.length) return <Screen><H1>Progress</H1><Card style={{ alignItems: 'center', padding: 30, marginTop: 12 }}><T style={{ fontSize: 40 }}>📈</T><T b>No workouts yet</T><T mu style={{ textAlign: 'center', marginTop: 6 }}>Finish a workout to see charts and records appear here.</T></Card></Screen>;
  const w = E.weekVol(c, 0), w1 = E.weekVol(c, 1), mx = Math.max(8, ...Object.values(w)), ids = [...new Set(s.sessions.flatMap((x) => x.ex.map((y) => y.id)))];
  const sel = pe && ids.includes(pe) ? pe : ids[0], pts = sel ? E.history(c, sel).map((h) => ({ x: h.t, y: Math.max(...h.sets.map((t) => E.e1rm(t.w, t.r))) })) : [];
  const tv = s.sessions.filter((x) => Date.now() - x.end < 7 * 864e5).reduce((n, x) => n + E.vol(x), 0), bal: Record<string, number> = {};
  MUSCLES.forEach((m) => (bal[m] = w[m] + w1[m]));
  const cols = [7, 6, 5, 4, 3, 2, 1, 0].map((k) => { const a = Date.now() - (k + 1) * 7 * 864e5, b = Date.now() - k * 7 * 864e5; return s.sessions.filter((x) => x.end >= a && x.end < b).reduce((t, x) => t + E.vol(x) + (x.circuit ? E.doneSets(x).length * 200 : 0), 0); });
  const prs = ids.map((id) => ({ id, v: E.bestPR(c, id) })).filter((p) => p.v > 0).sort((a, b) => b.v - a.v).slice(0, 5);
  return (
    <Screen>
      <H1>Progress</H1>
      <Row style={{ marginTop: 10 }}>{[[s.sessions.length, 'workouts'], [tv >= 1000 ? (tv / 1000).toFixed(1) + 'k' : Math.round(tv), 'kg this week'], [E.streak(c), 'streak']].map(([v, l]) => <Card key={String(l)} style={{ flex: 1, alignItems: 'center' }}><Big>{v}</Big><T mu sm>{l}</T></Card>)}</Row>
      <H2>Consistency (12 weeks)</H2><Card><CalHeat counts={(dt) => s.sessions.filter((x) => new Date(x.end).toDateString() === dt.toDateString()).length} /></Card>
      <H2>Strength trend</H2><Card><Chips scroll>{ids.slice(0, 14).map((id) => <Chip key={id} title={byId(id).name} on={id === sel} onPress={() => setPe(id)} />)}</Chips><T mu sm>Estimated 1RM (kg)</T><LineChart pts={pts} h={130} /></Card>
      <H2>Training balance (2 weeks)</H2><Card><Radar v={bal} /></Card>
      <H2>Weekly volume</H2><Card><Cols v={cols} labels={cols.map((_, i) => (i === 7 ? 'now' : `-${7 - i}w`))} /><T mu sm>Total load per week (circuits count as bodyweight work)</T></Card>
      <H2>Sets per muscle (7 days)</H2><Card><Bars data={MUSCLES.map((m) => [m, w[m]])} max={mx} /></Card>
      <H2>Personal records</H2><Card>{prs.map((p) => <Row key={p.id} style={{ justifyContent: 'space-between', paddingVertical: 4 }}><T>{byId(p.id).name}</T><T b style={{ color: C.ac }}>{Math.round(p.v)} kg e1RM</T></Row>)}</Card>
      <H2>Achievements</H2><Card><Badges /></Card>
      <H2>Measurements</H2><Card><Chips>{['Waist', 'Chest', 'Arm', 'Thigh', 'Hip'].map((k) => <Chip key={k} title={k} on={mk === k} onPress={() => setMk(k)} />)}</Chips>
        <LineChart pts={s.meas.filter((m) => m.k === mk).map((m) => ({ x: m.t, y: m.v }))} h={110} />
        <Row style={{ marginTop: 8 }}><Input style={{ flex: 1 }} value={mv} onChangeText={setMv} keyboardType="decimal-pad" placeholder={`${mk} (cm)`} /><Btn small title="Log" onPress={() => { const v = parseFloat(mv.replace(',', '.')); if (v > 0) { s.addMeas(mk, v); setMv(''); } }} /></Row></Card>
      <H2>Progress photos</H2><Photos />
      <H2>Body weight</H2><Card><LineChart pts={s.weights.map((x) => ({ x: x.t, y: x.w }))} h={120} />
        <Row style={{ marginTop: 8 }}><Input style={{ flex: 1 }} value={bw} onChangeText={setBw} keyboardType="decimal-pad" placeholder="Today's weight (kg)" /><Btn small title="Log" onPress={() => { const v = parseFloat(bw.replace(',', '.')); if (v > 0) { s.addWeight(v); setBw(''); } }} /></Row></Card>
    </Screen>
  );
}
