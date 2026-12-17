import React, { useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';
import { useStore } from '../src/store';
import { BodyMap } from '../src/ui/Body';
import { Btn, Card, H1, Input, Row, Screen, T } from '../src/ui/kit';
import { C, heat } from '../src/ui/theme';

export default function Summary() {
  const router = useRouter(), sum = useStore((s) => s.summary), clear = useStore((s) => s.clearSummary), save = useStore((s) => s.saveRoutine), toast = useStore((s) => s.toast);
  const ref = useRef<any>(null), [name, setName] = useState(sum?.s.name ?? ''), [saved, setSaved] = useState(false);
  if (!sum) { return <Screen><T>Nothing to show.</T><Btn title="Home" onPress={() => router.replace('/(tabs)')} /></Screen>; }
  const share = async () => {
    try {
      if (Platform.OS === 'web' || !(await Sharing.isAvailableAsync())) { toast('Sharing is not available here'); return; }
      const uri = await captureRef(ref, { format: 'png', quality: 1 }); await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Share your workout' });
    } catch { toast('Could not create the card'); }
  };
  const done = () => { clear(); router.replace('/(tabs)/progress'); };
  return (
    <Screen>
      <View ref={ref} collapsable={false} style={{ backgroundColor: '#12193A', borderRadius: 24, padding: 20 }}>
        <T style={{ color: C.ac, fontWeight: '800', letterSpacing: 2 }}>FITTRACK</T>
        <H1>{sum.s.name || 'Workout'}</H1><T mu>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</T>
        <Row style={{ marginVertical: 14 }}>
          {[['min', sum.min], ['sets', sum.sets], [sum.vol > 0 ? 'kg lifted' : 'rounds', sum.vol > 0 ? Math.round(sum.vol) : sum.s.cf?.rounds ?? 1]].map(([l, v]) => <Card key={String(l)} style={{ flex: 1, marginBottom: 0, alignItems: 'center' }}><T style={{ fontSize: 26, fontWeight: '800' }}>{v}</T><T mu sm>{l}</T></Card>)}
        </Row>
        {sum.prs.length ? <View style={{ marginBottom: 8 }}><T b style={{ color: C.or }}>🏆 {sum.prs.length} new PR{sum.prs.length > 1 ? 's' : ''}</T>{sum.prs.slice(0, 3).map((p) => <T key={p} sm>{p}</T>)}</View> : null}
        <BodyMap color={(m) => (sum.m[m] ? heat(Math.min(1, sum.m[m] * 0.2)) : '#232B47')} height={200} />
      </View>
      <Card style={{ marginTop: 14 }}><T b>Save as routine</T><Row style={{ marginTop: 8 }}><Input style={{ flex: 1 }} value={name} onChangeText={setName} placeholder="Routine name" />
        <Btn small title={saved ? 'Saved ✓' : 'Save'} disabled={saved} onPress={() => { save(name || sum.s.name, sum.s.ex.map((x) => x.id), sum.s.cf); setSaved(true); }} /></Row></Card>
      <Btn title="Share card" onPress={share} /><Btn primary title="Done" onPress={done} style={{ marginTop: 8 }} />
    </Screen>
  );
}
