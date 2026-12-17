import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EQUIP, MUSCLES2 } from '../data/exercises';
import { allExercises, useStore } from '../store';
import { BodyMap } from '../ui/Body';
import { Fig } from '../ui/Fig';
import { Btn, Chip, Chips, Input, Row, T } from '../ui/kit';
import { C } from '../ui/theme';
import type { Exercise } from '../types';

export function ExRow({ e, selected, onPress, fav }: { e: Exercise; selected?: boolean; onPress: () => void; fav?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={e.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, backgroundColor: C.card, borderRadius: 14, marginBottom: 8, borderWidth: selected ? 2 : 0, borderColor: C.ac }}>
      <View style={{ width: 56, height: 46, backgroundColor: C.card2, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }}><Fig e={e} width={52} anim={false} /></View>
      <View style={{ flex: 1 }}><T b>{e.name}</T><T mu sm>{e.p} · {e.eq} · {e.d}</T></View>
      {fav ? <Ionicons name="heart" size={16} color={C.or} /> : null}
      {selected ? <Ionicons name="checkmark-circle" size={22} color={C.ac} /> : null}
    </Pressable>
  );
}

export function ExercisePicker({ multi, onTap, selected, header }: { multi?: boolean; onTap: (e: Exercise) => void; selected?: string[]; header?: React.ReactNode }) {
  const fav = useStore((s) => s.fav), custom = useStore((s) => s.custom);
  const [q, setQ] = useState(''), [m, setM] = useState<string | null>(null), [eq, setEq] = useState<string | null>(null), [onlyFav, setOnlyFav] = useState(false);
  const list = useMemo(() => {
    const k = q.toLowerCase().trim();
    return allExercises().filter((e) => (!m || e.p === m || e.s.includes(m)) && (!eq || e.eq === eq) && (!onlyFav || fav.includes(e.id)) && (!k || `${e.name} ${e.p} ${e.eq}`.toLowerCase().includes(k)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, m, eq, onlyFav, fav, custom]);
  return (
    <View>
      {header}
      <Input value={q} onChangeText={setQ} placeholder={`Search ${allExercises().length} exercises`} accessibilityLabel="Search exercises" />
      <T mu sm style={{ marginTop: 12, marginBottom: 4 }}>Tap a muscle to filter</T>
      <BodyMap color={(x) => (m === x ? C.ac : '#3A4570')} selected={m} onPress={(x) => setM(m === x ? null : x)} />
      <Chips scroll><Chip title="All" on={!m} onPress={() => setM(null)} />{MUSCLES2.map((x) => <Chip key={x} title={x} on={m === x} onPress={() => setM(m === x ? null : x)} />)}</Chips>
      <Chips scroll><Chip title="♥ Favorites" on={onlyFav} onPress={() => setOnlyFav(!onlyFav)} />{EQUIP.map((x) => <Chip key={x} title={x} on={eq === x} onPress={() => setEq(eq === x ? null : x)} />)}</Chips>
      <Row style={{ justifyContent: 'space-between', marginVertical: 10 }}><T mu sm>{list.length} exercises{multi ? ` · ${selected?.length ?? 0} selected` : ''}</T></Row>
      {list.map((e) => <ExRow key={e.id} e={e} fav={fav.includes(e.id)} selected={selected?.includes(e.id)} onPress={() => onTap(e)} />)}
      {!list.length && <T mu style={{ textAlign: 'center', padding: 24 }}>No match. Clear a filter or create a custom exercise.</T>}
    </View>
  );
}
export { Btn };
