import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { EQUIP } from '../src/data/exercises';
import { useStore } from '../src/store';
import { Btn, Chip, Chips, H1, Input, Screen, T } from '../src/ui/kit';

export default function Onboarding() {
  const router = useRouter(), p = useStore((s) => s.profile), patch = useStore((s) => s.patchProfile), [wt, setWt] = useState(String(p.weightKg));
  const toggle = (g: string) => patch({ equip: p.equip.includes(g) ? p.equip.filter((x) => x !== g) : [...p.equip, g] });
  return (
    <Screen>
      <View style={{ height: 24 }} /><H1>Welcome to FitTrack</H1><T mu style={{ marginBottom: 16 }}>A few quick questions to tailor your plan. You can change them any time.</T>
      <T b>Your goal</T><Chips>{['Build muscle', 'Lose fat', 'Get stronger', 'Endurance', 'General fitness'].map((g) => <Chip key={g} title={g} on={p.goal === g} onPress={() => patch({ goal: g })} />)}</Chips>
      <T b style={{ marginTop: 12 }}>Experience</T><Chips>{(['Beginner', 'Intermediate', 'Advanced'] as const).map((g) => <Chip key={g} title={g} on={p.level === g} onPress={() => patch({ level: g })} />)}</Chips>
      <T b style={{ marginTop: 12 }}>Equipment you have</T><Chips>{EQUIP.map((g) => <Chip key={g} title={g} on={p.equip.includes(g)} onPress={() => toggle(g)} />)}</Chips>
      <T b style={{ marginTop: 12 }}>Workouts per week</T><Chips>{[2, 3, 4, 5, 6].map((g) => <Chip key={g} title={String(g)} on={p.days === g} onPress={() => patch({ days: g })} />)}</Chips>
      <T b style={{ marginTop: 12 }}>Body weight (kg)</T><T mu sm style={{ marginBottom: 6 }}>Used for first-session weight estimates. Stays on your device.</T>
      <Input value={wt} onChangeText={setWt} keyboardType="decimal-pad" />
      <Btn primary title="Build my plan" style={{ marginTop: 24 }} onPress={() => { const w = parseFloat(wt.replace(',', '.')); patch({ onboarded: true, planOn: true, planDone: 0, weightKg: w > 25 && w < 300 ? w : 70 }); router.replace('/(tabs)'); }} />
    </Screen>
  );
}
