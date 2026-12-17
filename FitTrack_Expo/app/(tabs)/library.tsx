import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import { ExercisePicker } from '../../src/features/ExercisePicker';
import { EQUIP, MUSCLES2 } from '../../src/data/exercises';
import { useStore } from '../../src/store';
import { Btn, Card, Chip, Chips, H1, Input, Row, Screen, T } from '../../src/ui/kit';

export default function Library() {
  const router = useRouter(), add = useStore((s) => s.addCustom);
  const [open, setOpen] = useState(false), [name, setName] = useState(''), [m, setM] = useState<string | null>(null), [eq, setEq] = useState<string | null>(null);
  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}><H1>Exercises</H1><Btn small title={open ? 'Close' : '+ Custom'} onPress={() => setOpen(!open)} /></Row>
      <T mu style={{ marginBottom: 12 }}>Browse, favorite and learn.</T>
      {open && <Card><T b>New exercise</T><Input placeholder="Name" value={name} onChangeText={setName} style={{ marginVertical: 8 }} /><T mu sm>Primary muscle</T><Chips>{MUSCLES2.map((x) => <Chip key={x} title={x} on={m === x} onPress={() => setM(x)} />)}</Chips><T mu sm>Equipment</T><Chips>{EQUIP.map((x) => <Chip key={x} title={x} on={eq === x} onPress={() => setEq(x)} />)}</Chips>
        <Btn primary title="Save exercise" disabled={!name.trim() || !m || !eq} onPress={() => { add({ name: name.trim(), p: m!, s: [], eq: eq!, d: 'Custom', f: '' }); setName(''); setM(null); setEq(null); setOpen(false); }} style={{ marginTop: 8 }} /></Card>}
      <ExercisePicker onTap={(e) => router.push(`/exercise/${e.id}`)} />
    </Screen>
  );
}
