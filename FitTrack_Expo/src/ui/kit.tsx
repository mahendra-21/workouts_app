import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextStyle, type ViewStyle, type TextInputProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from './theme';

export const Screen = ({ children, pad = true }: { children: React.ReactNode; pad?: boolean }) => {
  const i = useSafeAreaInsets();
  return <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ padding: pad ? 16 : 0, paddingTop: (pad ? 16 : 0) + i.top, paddingBottom: 120 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>;
};
export const T = ({ children, style, mu, sm, b }: { children: React.ReactNode; style?: StyleProp<TextStyle>; mu?: boolean; sm?: boolean; b?: boolean }) =>
  <Text style={[{ color: mu ? C.mu : C.tx, fontSize: sm ? 12 : 15 }, b && { fontWeight: '700' }, style]}>{children}</Text>;
export const H1 = ({ children }: { children: React.ReactNode }) => <Text style={{ color: C.tx, fontSize: 28, fontWeight: '800' }}>{children}</Text>;
export const H2 = ({ children }: { children: React.ReactNode }) => <Text style={{ color: C.tx, fontSize: 17, fontWeight: '700', marginTop: 20, marginBottom: 10 }}>{children}</Text>;
export const Big = ({ children, color }: { children: React.ReactNode; color?: string }) => <Text style={{ color: color ?? C.tx, fontSize: 32, fontWeight: '800' }}>{children}</Text>;
export const Row = ({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 10 }, style]}>{children}</View>;
export const Card = ({ children, style, onPress, border }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; border?: string }) => {
  const s = [{ backgroundColor: C.card, borderRadius: 18, padding: 14, marginBottom: 12 }, border ? { borderWidth: 1, borderColor: border } : null, style];
  return onPress ? <Pressable onPress={onPress} style={s}>{children}</Pressable> : <View style={s}>{children}</View>;
};
export const Tag = ({ children, color }: { children: React.ReactNode; color?: string }) =>
  <View style={{ backgroundColor: C.card2, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99, alignSelf: 'flex-start' }}><Text style={{ color: color ?? C.mu, fontSize: 11 }}>{children}</Text></View>;
export const Btn = ({ title, onPress, primary, small, disabled, danger, style }: { title: string; onPress: () => void; primary?: boolean; small?: boolean; disabled?: boolean; danger?: boolean; style?: StyleProp<ViewStyle> }) => {
  const inner = <Text style={{ color: primary ? '#0B1020' : danger ? C.rd : C.tx, fontWeight: '700', fontSize: small ? 13 : 15, textAlign: 'center' }} numberOfLines={1}>{title}</Text>;
  const base: ViewStyle = { borderRadius: small ? 10 : 14, paddingVertical: small ? 8 : 13, paddingHorizontal: small ? 12 : 16, opacity: disabled ? 0.4 : 1 };
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[{ flexShrink: 0 }, style]}>
    {primary ? <LinearGradient colors={[C.ac, C.ac2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={base}>{inner}</LinearGradient> : <View style={[base, { backgroundColor: C.card2 }]}>{inner}</View>}
  </Pressable>;
};
export const Chip = ({ title, on, onPress }: { title: string; on?: boolean; onPress: () => void }) =>
  <Pressable onPress={onPress} style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 99, backgroundColor: on ? 'rgba(198,255,61,.15)' : C.card2, borderWidth: 1, borderColor: on ? C.ac : 'transparent', marginRight: 6, marginBottom: 6 }}>
    <Text style={{ color: on ? C.ac : C.mu, fontSize: 13 }}>{title}</Text></Pressable>;
export const Chips = ({ children, scroll }: { children: React.ReactNode; scroll?: boolean }) => scroll
  ? <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }}><View style={{ flexDirection: 'row' }}>{children}</View></ScrollView>
  : <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{children}</View>;
export const Input = (p: TextInputProps) => <TextInput placeholderTextColor={C.mu} {...p} style={[{ backgroundColor: C.card2, borderColor: C.ln, borderWidth: 1, color: C.tx, borderRadius: 12, padding: 11, fontSize: 16 }, p.style]} />;
export const Bar = ({ v, color }: { v: number; color?: string }) =>
  <View style={{ height: 8, backgroundColor: C.card2, borderRadius: 4, overflow: 'hidden' }}><View style={{ height: 8, width: `${Math.max(0, Math.min(1, v)) * 100}%`, backgroundColor: color ?? C.ac, borderRadius: 4 }} /></View>;
export const styles = StyleSheet.create({ fill: { flex: 1 } });
