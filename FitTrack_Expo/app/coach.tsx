import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { allExercises, ctx, useStore } from '../src/store';
import { useCirc } from '../src/features/circuitStore';
import { askCoachCore, buildContext, matchWorkout, type CoachReply, type Turn } from '../src/features/coachCore';
import { getApiKey, setApiKey } from '../src/features/coachKey';
import { Fig } from '../src/ui/Fig';
import { Btn, Card, Chip, Chips, H1, Input, Row, T, Tag } from '../src/ui/kit';
import { C } from '../src/ui/theme';
import { circMin } from '../src/engine';

type Msg = { role: 'user' | 'assistant'; text: string; reply?: CoachReply; err?: boolean };
const IDEAS = ['30 min dumbbell leg day', 'Quick 15 min core, no equipment', 'My knee is sore, upper body only', 'Review my week', 'Fat-burning circuit, 20 minutes', 'I only have 2 days this week, plan them'];

function WorkoutCard({ r }: { r: CoachReply }) {
  const router = useRouter(), s = useStore(), circ = useCirc(), w = r.workout!;
  const { ok, dropped } = matchWorkout(w, allExercises());
  if (!ok.length) return null;
  const ids = ok.map((m) => m.ex.id);
  const start = () => {
    if (w.circuit) { circ.open(w.title, ids, w.circuit); router.push('/circuit'); return; }
    s.startWorkout(ids, w.title);
    s.patchActive((a) => { a.ex.forEach((x, i) => { const p = ok[i].plan, e = ok[i].ex, n = Math.max(1, Math.min(8, Math.round(p.sets ?? 3)));
      const base = x.sets[0]; x.sets = Array.from({ length: n }, () => ({ w: base.w, r: e.timed ? Math.round(p.seconds ?? base.r) : Math.round(p.reps ?? base.r), done: false })); }); return a; });
    router.push('/workout');
  };
  return (
    <Card border={C.ac2} style={{ marginTop: 8 }}>
      <Row style={{ justifyContent: 'space-between' }}><T b style={{ flex: 1, fontSize: 17 }}>{w.title}</T><Tag>{w.circuit ? `circuit · ${circMin(ids.length, w.circuit)} min` : `${ok.length} exercises`}</Tag></Row>
      {w.why ? <T sm style={{ color: C.ac2, marginTop: 4 }}>Why? {w.why}</T> : null}
      {ok.map((m, i) => (
        <Row key={m.ex.id} style={{ marginTop: 8 }}><T mu style={{ width: 18 }}>{i + 1}</T><View style={{ width: 54, backgroundColor: C.card2, borderRadius: 12, alignItems: 'center' }}><Fig e={m.ex} width={50} anim={false} /></View>
          <View style={{ flex: 1 }}><T b>{m.ex.name}</T><T mu sm>{w.circuit ? `${w.circuit.work}s` : `${m.plan.sets ?? 3} × ${m.ex.timed ? (m.plan.seconds ?? 30) + 's' : (m.plan.reps ?? 10)}`}{m.plan.note ? ` · ${m.plan.note}` : ''}</T></View></Row>))}
      {dropped.length ? <T mu sm style={{ marginTop: 8 }}>Skipped (not in your library): {dropped.join(', ')}</T> : null}
      <Row style={{ marginTop: 12 }}><Btn primary title={w.circuit ? 'Open circuit' : 'Start workout'} style={{ flex: 1 }} onPress={start} />
        <Btn title="Save" onPress={() => { s.saveRoutine(w.title, ids, w.circuit); s.toast('Saved to My routines'); }} /></Row>
    </Card>
  );
}

export default function Coach() {
  const router = useRouter(), insets = useSafeAreaInsets(), model = useStore((s) => s.profile.model);
  const [key, setKey] = useState<string | null>(null), [keyIn, setKeyIn] = useState(''), [loaded, setLoaded] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]), [text, setText] = useState(''), [busy, setBusy] = useState(false), scroll = useRef<any>(null);
  useEffect(() => { getApiKey().then((k) => { setKey(k); setLoaded(true); }); }, []);
  useEffect(() => { setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 80); }, [msgs, busy]);
  const send = async (prompt: string) => {
    const p = prompt.trim(); if (!p || busy || !key) return;
    const history: Turn[] = msgs.filter((m) => !m.err).map((m) => ({ role: m.role, content: m.role === 'assistant' ? JSON.stringify(m.reply ?? { reply: m.text }) : m.text }));
    setMsgs((m) => [...m, { role: 'user', text: p }]); setText(''); setBusy(true);
    try {
      const reply = await askCoachCore({ apiKey: key, model, prompt: p, history, context: buildContext(ctx()) });
      setMsgs((m) => [...m, { role: 'assistant', text: reply.reply, reply }]);
    } catch (e) { setMsgs((m) => [...m, { role: 'assistant', text: e instanceof Error ? e.message : 'Something went wrong.', err: true }]); }
    setBusy(false);
  };
  if (!loaded) return null;
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 8 }}><Row style={{ justifyContent: 'space-between' }}><H1>AI coach</H1><Btn small title="Close" onPress={() => router.back()} /></Row></View>
      {!key ? (
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <Card><T b>Connect your Claude API key</T>
            <T mu sm style={{ marginVertical: 8 }}>The coach uses Claude to build workouts from your profile, recovery and history. Paste an Anthropic API key (console.anthropic.com). It is stored only in this device's secure storage and sent only to api.anthropic.com. Usage is billed to your account.</T>
            <Input value={keyIn} onChangeText={setKeyIn} placeholder="sk-ant-..." autoCapitalize="none" autoCorrect={false} secureTextEntry />
            <Btn primary title="Save key" disabled={keyIn.trim().length < 20} style={{ marginTop: 10 }} onPress={async () => { await setApiKey(keyIn.trim()); setKey(keyIn.trim()); setKeyIn(''); }} /></Card>
          <T mu sm>Tip: for an app you publish to other people, send requests through your own server instead of storing keys on devices.</T>
        </ScrollView>
      ) : (
        <>
          <ScrollView ref={scroll} contentContainerStyle={{ padding: 16, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
            {!msgs.length && <View><T mu style={{ marginBottom: 10 }}>Tell me what you want. I know your equipment, recovery, check-in and recent workouts.</T><Chips>{IDEAS.map((i) => <Chip key={i} title={i} onPress={() => send(i)} />)}</Chips></View>}
            {msgs.map((m, i) => (
              <View key={i} style={{ marginBottom: 12, alignItems: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
                <View style={{ maxWidth: '92%', backgroundColor: m.role === 'user' ? C.ac : m.err ? '#3A1620' : C.card, borderRadius: 16, padding: 12 }}>
                  <T style={{ color: m.role === 'user' ? '#0B1020' : C.tx }}>{m.text}</T>
                  {m.reply?.tips.length ? <View style={{ marginTop: 8 }}>{m.reply.tips.map((t, k) => <T key={k} sm style={{ marginTop: 2 }}>• {t}</T>)}</View> : null}
                </View>
                {m.reply?.workout ? <View style={{ width: '100%' }}><WorkoutCard r={m.reply} /></View> : null}
              </View>))}
            {busy ? <Row><ActivityIndicator color={C.ac} /><T mu>Coach is thinking…</T></Row> : null}
            <T mu sm style={{ marginTop: 12 }}>AI suggestions are general fitness guidance, not medical advice. Stop if something hurts and see a professional for persistent pain.</T>
          </ScrollView>
          <View style={{ padding: 12, paddingBottom: 12 + insets.bottom, borderTopColor: C.ln, borderTopWidth: 1 }}>
            <Row><Input style={{ flex: 1 }} value={text} onChangeText={setText} placeholder="e.g. 30 min dumbbell legs, sore knee" onSubmitEditing={() => send(text)} returnKeyType="send" editable={!busy} /><Btn primary small title="Send" disabled={busy || !text.trim()} onPress={() => send(text)} /></Row>
          </View>
        </>
      )}
    </KeyboardAvoidingView>
  );
}
