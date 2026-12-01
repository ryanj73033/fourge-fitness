// Screen frame, navigation context and small charts.
import React, { createContext, useContext, useState } from 'react';
import { View, Text, ScrollView, Pressable, SafeAreaView, StatusBar } from 'react-native';
import Svg, { Line, Circle, Polyline, Text as SvgText } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { C, s as ui } from './ui';
import { r1 } from './engine';

export const Nav = createContext({ tab: 'today', go: () => {} });
export const useNav = () => useContext(Nav);

export function Screen({ children, refresh }) {
  const { go } = useNav();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar barStyle="light-content" />
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 8 }}>
        <Text style={{ color: C.acc, fontSize: 22, fontWeight: '900', marginRight: 2 }}>▲</Text>
        <Text style={{ color: C.ink, fontSize: 20, fontWeight: '900', letterSpacing: 3, flex: 1 }}>FORGE</Text>
        <Pressable accessibilityLabel="Profile and settings" onPress={() => go('profile')} hitSlop={10} style={{ padding: 6 }}>
          <Ionicons name="person-circle-outline" size={28} color={C.ink} />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 14 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
    </SafeAreaView>
  );
}

// Dark hero band used at the top of Today and Recover.
export const Band = ({ children }) => (
  <View style={{ backgroundColor: '#000', borderRadius: 24, padding: 20, gap: 16, borderWidth: 1, borderColor: '#24272b', overflow: 'hidden' }}>
    <View style={{ position: 'absolute', right: -80, top: -90, width: 240, height: 240, borderRadius: 120, backgroundColor: C.acc, opacity: 0.16 }} />
    {children}
  </View>
);
export const BandStat = ({ value, label, onPress }) => (
  <Pressable onPress={onPress} disabled={!onPress} style={{ flex: 1, borderTopWidth: 1, borderColor: '#ffffff2e', paddingTop: 8 }}>
    <Text style={[ui.num, { fontSize: 30 }]}>{value}</Text>
    <Text style={{ color: C.mute, fontSize: 12 }}>{label}{onPress ? ' →' : ''}</Text>
  </Pressable>
);

// Scale-weight dots + smoothed trend line.
export function TrendChart({ pts, height = 180 }) {
  const [w, setW] = useState(0);
  const H = height, L = 40, R = 8, T = 10, B = 22;
  let body = null;
  if (w && pts.length) {
    const all = pts.flatMap(p => [p.w, p.t]); let lo = Math.min(...all), hi = Math.max(...all);
    if (hi - lo < 1) { lo -= 0.5; hi += 0.5; } const pad = (hi - lo) * 0.12; lo -= pad; hi += pad;
    const X = i => (pts.length < 2 ? (L + w - R) / 2 : L + (i * (w - L - R)) / (pts.length - 1)), Y = v => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
    const ticks = [lo + (hi - lo) * 0.12, lo + (hi - lo) * 0.5, lo + (hi - lo) * 0.88];
    const lab = d => new Date(d + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    body = (
      <Svg width={w} height={H}>
        {ticks.map((t, i) => <Line key={'l' + i} x1={L} x2={w - R} y1={Y(t)} y2={Y(t)} stroke={C.line} />)}
        {ticks.map((t, i) => <SvgText key={'t' + i} x={L - 6} y={Y(t) + 4} fontSize="10" fill={C.mute} textAnchor="end">{r1(t)}</SvgText>)}
        {pts.map((p, i) => <Circle key={'c' + i} cx={X(i)} cy={Y(p.w)} r={3.2} fill={C.mute} opacity={0.55} />)}
        {pts.length > 1 && <Polyline points={pts.map((p, i) => `${X(i)},${Y(p.t)}`).join(' ')} fill="none" stroke={C.acc} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />}
        <SvgText x={L} y={H - 5} fontSize="10" fill={C.mute}>{lab(pts[0].d)}</SvgText>
        {pts.length > 1 && <SvgText x={w - R} y={H - 5} fontSize="10" fill={C.mute} textAnchor="end">{lab(pts[pts.length - 1].d)}</SvgText>}
      </Svg>
    );
  }
  return (
    <View style={{ height: H }} onLayout={e => setW(e.nativeEvent.layout.width)}>
      {pts.length ? body : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: C.mute }}>Weigh in tomorrow morning to start your trend</Text></View>}
    </View>
  );
}

export function LineChart({ pts, height = 170 }) {
  return <TrendChart pts={pts.map(p => ({ d: p.d, w: p.y, t: p.y }))} height={height} />;
}
