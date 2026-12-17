import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { usePathname } from 'expo-router';
import { Btn, Row, T } from '../ui/kit';
import { C, mmss } from '../ui/theme';
import { useStore } from '../store';
import { buzz } from '../notify';

/** Global toast + the floating rest timer (shown on the tab screens while a workout is active). */
export function Overlays() {
  const toast = useStore((s) => s.toastMsg), restEnd = useStore((s) => s.restEnd), active = useStore((s) => !!s.active);
  const adjust = useStore((s) => s.adjustRest), clear = useStore((s) => s.clearRest), path = usePathname();
  const [, force] = useState(0);
  useEffect(() => {
    if (!restEnd) return;
    const id = setInterval(() => {
      if (Date.now() >= restEnd) { clear(); buzz(); useStore.getState().toast('Rest over. Next set!'); } else force((n) => n + 1);
    }, 250);
    return () => clearInterval(id);
  }, [restEnd, clear]);
  const showRest = !!restEnd && active && !path.startsWith('/circuit') && !path.startsWith('/summary');
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
      {toast ? <View style={{ position: 'absolute', top: 54, alignSelf: 'center', backgroundColor: C.ac, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 99 }}><T style={{ color: '#0B1020', fontWeight: '800' }}>{toast}</T></View> : null}
      {showRest ? (
        <View style={{ position: 'absolute', left: 12, right: 12, bottom: 90, backgroundColor: C.card2, borderColor: C.ac, borderWidth: 1, borderRadius: 18, padding: 12 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <View><T mu sm>REST</T><T style={{ fontSize: 30, fontWeight: '800' }}>{mmss((restEnd - Date.now()) / 1000)}</T></View>
            <Row><Btn small title="−15" onPress={() => adjust(-15)} /><Btn small title="+15" onPress={() => adjust(15)} /><Btn small title="Skip" onPress={clear} /></Row>
          </Row>
        </View>
      ) : null}
    </View>
  );
}
