import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { pickerBridge } from '../src/features/bridge';
import { ExercisePicker } from '../src/features/ExercisePicker';
import { Btn, H1, Row, Screen } from '../src/ui/kit';
import { C } from '../src/ui/theme';

export default function Picker() {
  const router = useRouter(), [sel, setSel] = useState<string[]>([]), i = useSafeAreaInsets();
  const done = () => { const cb = pickerBridge.cb; pickerBridge.cb = null; router.back(); if (cb && sel.length) setTimeout(() => cb(sel), 50); };
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Screen>
        <Row style={{ justifyContent: 'space-between', marginBottom: 10 }}><H1>Add exercises</H1><Btn small title="Close" onPress={() => { pickerBridge.cb = null; router.back(); }} /></Row>
        <ExercisePicker multi selected={sel} onTap={(e) => setSel((s) => (s.includes(e.id) ? s.filter((x) => x !== e.id) : [...s, e.id]))} />
      </Screen>
      <View style={{ position: 'absolute', left: 12, right: 12, bottom: 12 + i.bottom }}><Btn primary disabled={!sel.length} title={`Add ${sel.length} exercise${sel.length === 1 ? '' : 's'}`} onPress={done} /></View>
    </View>
  );
}
