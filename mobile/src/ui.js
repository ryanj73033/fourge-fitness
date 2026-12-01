// Shared look & components. Dark "club" theme: forge black, steel white, ember accent.
import React from 'react';
import { View, Text, Pressable, TextInput, StyleSheet, Modal, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { r0 } from './engine';

export const C = {
  bg: '#0d0e10', card: '#16181b', card2: '#1e2125', line: '#2a2d32', ink: '#f2f1ee', mute: '#9a9da3',
  acc: '#ff5a1f', p: '#ff6b4a', c: '#7a9dff', f: '#f2b705', ok: '#3fcf82', water: '#5aa9ff',
};

export const H1 = ({ children, style }) => <Text style={[s.h1, style]}>{children}</Text>;
export const H2 = ({ children, style }) => <Text style={[s.h2, style]}>{children}</Text>;
export const H3 = ({ children, style }) => <Text style={[s.h3, style]}>{children}</Text>;
export const T = ({ children, style, ...p }) => <Text style={[s.t, style]} {...p}>{children}</Text>;
export const Mute = ({ children, style, ...p }) => <Text style={[s.mute, style]} {...p}>{children}</Text>;
export const Num = ({ children, style }) => <Text style={[s.num, style]}>{children}</Text>;
export const Row = ({ children, style }) => <View style={[s.row, style]}>{children}</View>;
export const Card = ({ children, style }) => <View style={[s.card, style]}>{children}</View>;
export const Gap = ({ h = 12 }) => <View style={{ height: h }} />;

export function Btn({ title, onPress, kind = 'soft', style, disabled, small }) {
  const k = { go: [s.bGo, s.bGoT], dark: [s.bDark, s.bDarkT], soft: [s.bSoft, s.bSoftT], ghost: [s.bGhost, s.bSoftT] }[kind];
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
      style={({ pressed }) => [s.btn, small && s.btnSm, k[0], pressed && { opacity: 0.75 }, disabled && { opacity: 0.4 }, style]}>
      <Text style={[s.bT, small && { fontSize: 14 }, k[1]]}>{title}</Text>
    </Pressable>
  );
}
export function Tag({ children, kind }) {
  const bg = kind === 'hot' ? C.acc : kind === 'ok' ? '#3fcf8222' : kind === 'warn' ? '#ff5a1f22' : C.card2;
  const fg = kind === 'hot' ? '#fff' : kind === 'ok' ? C.ok : kind === 'warn' ? C.acc : C.mute;
  return <View style={[s.tag, { backgroundColor: bg }]}><Text style={[s.tagT, { color: fg }]}>{children}</Text></View>;
}
export function Stat({ value, label, color }) {
  return <View style={s.stat}><Num style={{ fontSize: 26, color: color || C.ink }}>{value}</Num><Mute style={{ fontSize: 12 }}>{label}</Mute></View>;
}
export function Bar({ value, max, color, h = 10 }) {
  const pct = Math.max(0, Math.min(100, (value / (max || 1)) * 100));
  return <View style={[s.track, { height: h }]}><View style={{ width: `${pct}%`, height: '100%', backgroundColor: color, borderRadius: 99 }} /></View>;
}
export function Ring({ value, max, size = 200, stroke = 12, color = C.acc, children, track = C.card2 }) {
  const r = (size - stroke) / 2, circ = 2 * Math.PI * r, frac = Math.max(0, Math.min(1, value / (max || 1)));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        {frac > 0 && <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={`${frac * circ} ${circ}`} />}
      </Svg>
      {children}
    </View>
  );
}
export function Field({ label, style, ...p }) {
  return (
    <View style={[{ flex: 1, minWidth: 70 }, style]}>
      {label ? <Mute style={s.label}>{label}</Mute> : null}
      <TextInput placeholderTextColor="#666a70" style={s.input} {...p} />
    </View>
  );
}
export function Seg({ options, value, onChange }) {
  return (
    <View style={s.seg}>
      {options.map(([v, l]) => (
        <Pressable key={String(v)} onPress={() => onChange(v)} style={[s.segB, value === v && s.segOn]} accessibilityState={{ selected: value === v }}>
          <Text style={[s.segT, value === v && { color: C.bg }]}>{l}</Text>
        </Pressable>
      ))}
    </View>
  );
}
export function MacroLine({ x, style }) {
  return (
    <Text style={[s.mc, style]}>
      <Text style={{ color: C.ink, fontWeight: '700' }}>{r0(x.k)}</Text> kcal ·{' '}
      <Text style={{ color: C.p, fontWeight: '700' }}>{r0(x.p)}P</Text> ·{' '}
      <Text style={{ color: C.c, fontWeight: '700' }}>{r0(x.c)}C</Text> ·{' '}
      <Text style={{ color: C.f, fontWeight: '700' }}>{r0(x.f)}F</Text>
    </Text>
  );
}
export function Sheet({ visible, onClose, title, children }) {
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Row style={{ padding: 18, paddingBottom: 6 }}>
          <H2 style={{ flex: 1 }}>{title}</H2>
          <Btn title="Close" kind="ghost" small onPress={onClose} />
        </Row>
        <ScrollView contentContainerStyle={{ padding: 18, paddingTop: 6, gap: 12, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
export const Empty = ({ children }) => <View style={s.empty}><Mute style={{ textAlign: 'center' }}>{children}</Mute></View>;

export const s = StyleSheet.create({
  h1: { color: C.ink, fontSize: 40, fontWeight: '300', letterSpacing: -0.5 },
  h2: { color: C.ink, fontSize: 26, fontWeight: '800' },
  h3: { color: C.ink, fontSize: 19, fontWeight: '800' },
  t: { color: C.ink, fontSize: 16, lineHeight: 22 },
  mute: { color: C.mute, fontSize: 14, lineHeight: 20 },
  num: { color: C.ink, fontWeight: '800', fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  card: { backgroundColor: C.card, borderRadius: 20, padding: 18, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line, gap: 10 },
  btn: { minHeight: 46, paddingHorizontal: 18, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  btnSm: { minHeight: 38, paddingHorizontal: 14 },
  bT: { fontSize: 15, fontWeight: '700' },
  bGo: { backgroundColor: C.acc }, bGoT: { color: '#fff' },
  bDark: { backgroundColor: C.ink }, bDarkT: { color: C.bg },
  bSoft: { backgroundColor: C.card2 }, bSoftT: { color: C.ink },
  bGhost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.line },
  tag: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 99, alignSelf: 'flex-start' },
  tagT: { fontSize: 12, fontWeight: '700' },
  stat: { flex: 1, backgroundColor: C.card2, borderRadius: 14, padding: 12, minWidth: 90 },
  track: { backgroundColor: C.card2, borderRadius: 99, overflow: 'hidden' },
  label: { fontSize: 12, fontWeight: '600', marginBottom: 4 },
  input: { backgroundColor: C.bg, color: C.ink, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 12, minHeight: 46, fontSize: 16 },
  seg: { flexDirection: 'row', backgroundColor: C.card2, borderRadius: 999, padding: 4, gap: 2, alignSelf: 'flex-start', flexWrap: 'wrap' },
  segB: { paddingHorizontal: 14, minHeight: 36, borderRadius: 999, justifyContent: 'center' },
  segOn: { backgroundColor: C.ink },
  segT: { color: C.ink, fontWeight: '700', fontSize: 14 },
  mc: { color: C.mute, fontSize: 13 },
  empty: { borderWidth: 1, borderStyle: 'dashed', borderColor: C.line, borderRadius: 14, padding: 18 },
});
