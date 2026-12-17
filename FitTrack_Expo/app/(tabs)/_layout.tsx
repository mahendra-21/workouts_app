import React from 'react';
import type { ColorValue } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../../src/store';
import { C } from '../../src/ui/theme';

const icon = (n: React.ComponentProps<typeof Ionicons>['name']) => ({ color, size }: { color: ColorValue; size: number }) => <Ionicons name={n} color={color as string} size={size} />;
export default function TabsLayout() {
  const active = useStore((s) => !!s.active);
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: C.ac, tabBarInactiveTintColor: C.mu, tabBarStyle: { backgroundColor: '#0E1429', borderTopColor: C.ln } }}>
      <Tabs.Screen name="index" options={{ title: 'Today', tabBarIcon: icon('home') }} />
      <Tabs.Screen name="library" options={{ title: 'Library', tabBarIcon: icon('list') }} />
      <Tabs.Screen name="workout" options={{ title: active ? 'Workout ●' : 'Workout', tabBarIcon: icon('barbell') }} />
      <Tabs.Screen name="progress" options={{ title: 'Progress', tabBarIcon: icon('stats-chart') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon('person') }} />
    </Tabs>
  );
}
