import React, { useState } from 'react';
import { TextInput, View, Pressable } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { byId, useStore } from '../../src/store';
import { Btn, Card, H1, Input, Row, Screen, T } from '../../src/ui/kit';
import { C } from '../../src/ui/theme';
import type { Session } from '../../src/types';

export default function Edit() {
  const { id } = useLocalSearchParams<{ id: string }>(), router = useRouter(), src = useStore((s) => s.sessions.find((x) => x.id === id)), upd = useStore((s) => s.updateSession), del = useStore((s) => s.deleteSession);
  const [s, setS] = useState<Session | null>(() => (src ? structuredClone(src) : null)), [confirm, setConfirm] = useState(false);
  if (!s) return <Screen><T>Workout not found.</T><Btn title="Back" onPress={() => router.back()} /></Screen>;
  const change = (fn: (x: Session) => void) => { const n = structuredClone(s); fn(n); setS(n); upd(n); };
  const num = (t: string) => parseFloat(t.replace(',', '.')) || 0;
  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}><H1>Edit workout</H1><Btn primary small title="Done" onPress={() => router.back()} /></Row>
      <T mu sm style={{ marginVertical: 8 }}>{new Date(s.end).toLocaleString()}</T>
      <Input value={s.name} onChangeText={(t) => change((x) => { x.name = t; })} placeholder="Workout name" />
      {s.ex.map((x, xi) => { const e = byId(x.id); return (
        <Card key={x.id + xi} style={{ marginTop: 12 }}>
          <Row style={{ justifyContent: 'space-between' }}><T b>{e.name}</T><Pressable onPress={() => change((z) => { z.ex.splice(xi, 1); })}><T sm style={{ color: C.rd }}>remove</T></Pressable></Row>
          {x.sets.map((t, si) => (
            <Row key={si} style={{ marginTop: 8 }}><T mu style={{ width: 24 }}>{t.wu ? 'W' : si + 1}</T>
              {(['w', 'r'] as const).map((k) => <TextInput key={k} defaultValue={String(t[k])} editable={!(k === 'w' && e.timed)} keyboardType="decimal-pad" onChangeText={(v) => change((z) => { z.ex[xi].sets[si][k] = num(v); })} style={{ flex: 1, backgroundColor: C.card2, color: C.tx, borderRadius: 12, paddingVertical: 10, textAlign: 'center', fontSize: 16 }} />)}
              <Pressable onPress={() => change((z) => { z.ex[xi].sets.splice(si, 1); if (!z.ex[xi].sets.length) z.ex.splice(xi, 1); })} style={{ width: 36, alignItems: 'center' }}><T style={{ color: C.rd }}>✕</T></Pressable></Row>))}
        </Card>); })}
      <View style={{ height: 14 }} />
      <Btn danger title={confirm ? 'Tap again to delete this workout' : 'Delete workout'} onPress={() => { if (!confirm) { setConfirm(true); setTimeout(() => setConfirm(false), 3000); } else { del(s.id); router.back(); } }} />
    </Screen>
  );
}
