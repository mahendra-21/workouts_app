import React, { useEffect } from 'react';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useStore } from '../src/store';
import { initNotifications } from '../src/notify';
import { Overlays } from '../src/features/Overlays';
import { C } from '../src/ui/theme';

export default function Root() {
  const init = useStore((s) => s.init), ready = useStore((s) => s.ready), onboarded = useStore((s) => s.profile.onboarded), router = useRouter();
  useEffect(() => { init(); }, [init]);
  useEffect(() => { if (ready && !onboarded) router.replace('/onboarding'); }, [ready, onboarded, router]);
  useEffect(() => { if (ready && onboarded) initNotifications(); }, [ready, onboarded]);
  if (!ready) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: C.bg }}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: 'slide_from_right' }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="onboarding" options={{ gestureEnabled: false, animation: 'fade' }} />
          <Stack.Screen name="picker" options={{ presentation: 'modal' }} />
          <Stack.Screen name="summary" options={{ presentation: 'modal', gestureEnabled: false }} />
        </Stack>
        <Overlays />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
