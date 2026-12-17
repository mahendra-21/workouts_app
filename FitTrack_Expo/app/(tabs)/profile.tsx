import React, { useState } from 'react';
import { Platform, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { EQUIP } from '../../src/data/exercises';
import { getApiKey, setApiKey } from '../../src/features/coachKey';
import { setDailyReminder } from '../../src/notify';
import { useStore } from '../../src/store';
import { Btn, Card, Chip, Chips, H1, H2, Input, Row, Screen, T } from '../../src/ui/kit';

export default function Profile() {
  const s = useStore(), p = s.profile, router = useRouter(), [wt, setWt] = useState(String(p.weightKg)), [hour, setHour] = useState<number | null>(null), [confirm, setConfirm] = useState(false), [hasKey, setHasKey] = useState<boolean | null>(null);
  React.useEffect(() => { getApiKey().then((k) => setHasKey(!!k)); }, []);
  const toggle = (g: string) => s.patchProfile({ equip: p.equip.includes(g) ? p.equip.filter((x) => x !== g) : [...p.equip, g] });
  const exportData = async () => {
    try {
      const { photos, active, ...rest } = s as any; void photos; void active; const data = JSON.stringify({ exportedAt: new Date().toISOString(), profile: p, sessions: s.sessions, routines: s.routines, checkins: s.checkins, meas: s.meas, weights: s.weights, custom: s.custom, rest: undefined }, null, 1); void rest;
      if (Platform.OS === 'web') { await (navigator as any).clipboard?.writeText(data); s.toast('Copied to clipboard'); return; }
      const uri = FileSystem.cacheDirectory + 'fittrack-export.json'; await FileSystem.writeAsStringAsync(uri, data);
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'application/json', dialogTitle: 'Export FitTrack data' });
    } catch { s.toast('Export failed'); }
  };
  return (
    <Screen>
      <H1>Profile</H1>
      <Card style={{ marginTop: 12 }}>
        <T b>Goal</T><Chips>{['Build muscle', 'Lose fat', 'Get stronger', 'Endurance', 'General fitness'].map((g) => <Chip key={g} title={g} on={p.goal === g} onPress={() => s.patchProfile({ goal: g })} />)}</Chips>
        <T b style={{ marginTop: 8 }}>Experience</T><Chips>{(['Beginner', 'Intermediate', 'Advanced'] as const).map((g) => <Chip key={g} title={g} on={p.level === g} onPress={() => s.patchProfile({ level: g })} />)}</Chips>
        <T b style={{ marginTop: 8 }}>Equipment</T><Chips>{EQUIP.map((g) => <Chip key={g} title={g} on={p.equip.includes(g)} onPress={() => toggle(g)} />)}</Chips>
        <T b style={{ marginTop: 8 }}>Workouts per week</T><Chips>{[2, 3, 4, 5, 6].map((g) => <Chip key={g} title={String(g)} on={p.days === g} onPress={() => s.patchProfile({ days: g, planDone: 0 })} />)}</Chips>
        <T b style={{ marginTop: 8 }}>Body weight (kg)</T><Row><Input style={{ flex: 1 }} value={wt} onChangeText={setWt} keyboardType="decimal-pad" /><Btn small title="Save" onPress={() => { const w = parseFloat(wt.replace(',', '.')); if (w > 25 && w < 300) { s.addWeight(w); s.toast('Saved'); } }} /></Row>
      </Card>
      <H2>Plan</H2>
      <Card><T mu sm style={{ marginBottom: 8 }}>{p.planOn ? `Your ${p.days}-day plan is on.` : 'No weekly plan yet.'}</T>
        <Row>{p.planOn ? <Btn title="View plan" onPress={() => router.push('/plan')} style={{ flex: 1 }} /> : <Btn primary title="Create plan" onPress={s.makePlan} style={{ flex: 1 }} />}{p.planOn ? <Btn danger title="Remove" onPress={s.removePlan} /> : null}</Row></Card>
      <H2>Reminders</H2>
      <Card><T mu sm style={{ marginBottom: 6 }}>Daily workout reminder (needs notification permission)</T>
        <Chips>{[null, 6, 7, 8, 12, 17, 18, 19, 20].map((h) => <Chip key={String(h)} title={h == null ? 'Off' : `${h}:00`} on={hour === h} onPress={() => { setHour(h); setDailyReminder(h); s.toast(h == null ? 'Reminder off' : `Reminder set for ${h}:00`); }} />)}</Chips></Card>
      <H2>AI coach</H2>
      <Card><T mu sm style={{ marginBottom: 8 }}>{hasKey ? 'API key saved on this device.' : 'No API key yet.'}</T>
        <Row><Btn primary title="Open coach" onPress={() => router.push('/coach')} style={{ flex: 1 }} />{hasKey ? <Btn danger title="Remove key" onPress={async () => { await setApiKey(null); setHasKey(false); }} /> : null}</Row>
        <T mu sm style={{ marginTop: 10 }}>Model</T><Input value={p.model} onChangeText={(m) => s.patchProfile({ model: m })} autoCapitalize="none" autoCorrect={false} /></Card>
      <H2>Data</H2>
      <Card><T mu sm style={{ marginBottom: 10 }}>Stored on this device only. No account.</T><Btn title="Export my data (JSON)" onPress={exportData} />
        <Btn danger title={confirm ? 'Tap again to delete everything' : 'Delete all data'} style={{ marginTop: 8 }} onPress={() => { if (!confirm) { setConfirm(true); setTimeout(() => setConfirm(false), 3000); } else { s.resetAll(); setConfirm(false); router.replace('/onboarding'); } }} /></Card>
      <View style={{ height: 8 }} />
    </Screen>
  );
}
