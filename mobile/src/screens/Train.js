import React, { useState } from 'react';
import { View, Text, Pressable, Alert, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDB, save } from '../store';
import { today, nice, mondayOf, uid, r0, r1, e1rm, EXS } from '../engine';
import { C, Card, H2, H3, T, Mute, Row, Btn, Field, Stat, Empty } from '../ui';
import { Screen, LineChart } from '../frame';

const blank = () => ({ date: today(), name: '', ex: [{ name: '', sets: [{ w: '', r: '' }] }] });

export default function Train() {
  const db = useDB();
  const [D, setD] = useState(blank());
  const [focus, setFocus] = useState(-1);
  const [prog, setProg] = useState('');
  const u = db.profile.units === 'imp' ? 'lb' : 'kg';
  const vol = w => w.ex.reduce((a, e) => a + e.sets.reduce((b, s) => b + s.w * s.r, 0), 0);
  const mon = mondayOf(today()), wk = db.workouts.filter(w => w.date >= mon && w.date <= today());
  const counts = {}; db.workouts.forEach(w => w.ex.forEach(e => { counts[e.name] = (counts[e.name] || 0) + 1; }));
  const names = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
  const sel = prog || names[0] || '';
  const pts = db.workouts.filter(w => w.ex.some(e => e.name === sel)).map(w => { const e = w.ex.find(x => x.name === sel); return { d: w.date, y: Math.max(...e.sets.map(s => e1rm(s.w, s.r))), top: Math.max(...e.sets.map(s => s.w)) }; }).reverse();
  const upd = fn => setD(o => { const n = JSON.parse(JSON.stringify(o)); fn(n); return n; });
  const lastFor = name => { const n = name.trim().toLowerCase(); if (!n) return ''; for (const w of db.workouts) { const e = w.ex.find(x => x.name.toLowerCase() === n); if (e) return `Last (${nice(w.date)}): ` + e.sets.map(s => `${s.w}×${s.r}`).join(', '); } return ''; };
  const suggestions = q => { const ql = q.trim().toLowerCase(); return [...new Set([...names, ...EXS])].filter(n => !ql || n.toLowerCase().includes(ql)).slice(0, 8); };

  function saveSession() {
    const ex = D.ex.map(x => ({ name: x.name.trim(), sets: x.sets.filter(s => +s.r > 0).map(s => ({ w: +s.w || 0, r: +s.r })) })).filter(x => x.name && x.sets.length);
    if (!ex.length) return Alert.alert('Nothing to save', 'Add at least one exercise with reps.');
    db.workouts.push({ id: uid(), date: /^\d{4}-\d{2}-\d{2}$/.test(D.date) ? D.date : today(), name: D.name.trim() || 'Session', unit: u, ex });
    db.workouts.sort((a, b) => b.date.localeCompare(a.date)); save(); setD(blank());
    Alert.alert('Session saved', `${ex.length} exercise${ex.length > 1 ? 's' : ''} logged.`);
  }

  return (
    <Screen>
      <H2>Training</H2>
      <Row style={{ flexWrap: 'nowrap' }}>
        <Stat value={wk.length} label="sessions this week" />
        <Stat value={r0(wk.reduce((a, w) => a + vol(w), 0)).toLocaleString()} label={`${u} lifted this week`} />
        <Stat value={db.workouts.length} label="total sessions" />
      </Row>

      <Card>
        <H3>Log a session</H3>
        <Row><Field label="Date (YYYY-MM-DD)" value={D.date} onChangeText={v => upd(n => { n.date = v; })} /><Field label="Session" placeholder="Push, Pull, Legs…" value={D.name} onChangeText={v => upd(n => { n.name = v; })} /></Row>
        {D.ex.map((e, i) => (
          <View key={i} style={{ borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 12, gap: 8 }}>
            <Row style={{ flexWrap: 'nowrap', alignItems: 'flex-end' }}>
              <Field label={`Exercise ${i + 1}`} placeholder="e.g. Bench press" value={e.name} onFocus={() => setFocus(i)} onChangeText={v => upd(n => { n.ex[i].name = v; })} />
              {D.ex.length > 1 && <Pressable accessibilityLabel="Remove exercise" onPress={() => upd(n => { n.ex.splice(i, 1); })} style={{ padding: 10 }}><Ionicons name="close" size={20} color={C.mute} /></Pressable>}
            </Row>
            {focus === i && (<ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 6 }}>
              {suggestions(e.name).map(s => <Btn key={s} title={s} small onPress={() => { upd(n => { n.ex[i].name = s; }); setFocus(-1); }} />)}</ScrollView>)}
            {lastFor(e.name) ? <Mute style={{ fontSize: 12 }}>{lastFor(e.name)}</Mute> : null}
            {e.sets.map((s, j) => (
              <Row key={j} style={{ flexWrap: 'nowrap', alignItems: 'flex-end' }}>
                <Mute style={{ width: 22, paddingBottom: 12, fontWeight: '800' }}>{j + 1}</Mute>
                <Field label={j === 0 ? `Weight (${u})` : null} keyboardType="decimal-pad" value={String(s.w)} onChangeText={v => upd(n => { n.ex[i].sets[j].w = v; })} />
                <Field label={j === 0 ? 'Reps' : null} keyboardType="number-pad" value={String(s.r)} onChangeText={v => upd(n => { n.ex[i].sets[j].r = v; })} />
                {e.sets.length > 1 ? <Pressable accessibilityLabel="Remove set" onPress={() => upd(n => { n.ex[i].sets.splice(j, 1); })} style={{ padding: 10 }}><Ionicons name="close" size={18} color={C.mute} /></Pressable> : <View style={{ width: 38 }} />}
              </Row>))}
            <Btn title="+ Set" kind="ghost" small onPress={() => upd(n => { const st = n.ex[i].sets, l = st[st.length - 1]; st.push({ w: l.w, r: l.r }); })} />
          </View>))}
        <Row><Btn title="+ Exercise" onPress={() => upd(n => { n.ex.push({ name: '', sets: [{ w: '', r: '' }] }); })} /><Btn title="Save session" kind="go" onPress={saveSession} /></Row>
      </Card>

      <Card>
        <H3>Progress</H3>
        {names.length ? (<>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>{names.map(n => <Btn key={n} title={n} small kind={n === sel ? 'dark' : 'soft'} onPress={() => setProg(n)} />)}</ScrollView>
          {pts.length > 0 && <Row style={{ flexWrap: 'nowrap' }}>
            <Stat value={r0(Math.max(...pts.map(p => p.y)))} label={`best est. 1RM (${u})`} />
            <Stat value={r1(Math.max(...pts.map(p => p.top)))} label="heaviest set" />
            <Stat value={`${pts[pts.length - 1].y >= pts[0].y ? '+' : ''}${r0(pts[pts.length - 1].y - pts[0].y)}`} label="since first" color={pts[pts.length - 1].y >= pts[0].y ? C.ok : C.acc} />
          </Row>}
          <LineChart pts={pts} />
          <Mute style={{ fontSize: 12 }}>Estimated 1-rep max (Epley) from your best set each session.</Mute>
        </>) : <Empty>Log a session to see your progress.</Empty>}
      </Card>

      <Card>
        <H3>History</H3>
        {db.workouts.length ? db.workouts.slice(0, 40).map(w => (
          <View key={w.id} style={{ borderTopWidth: 1, borderColor: C.line, paddingTop: 8, gap: 3 }}>
            <Row style={{ flexWrap: 'nowrap' }}><T style={{ fontWeight: '800', flex: 1 }}>{nice(w.date)} · {w.name}</T>
              <Pressable accessibilityLabel="Delete session" onPress={() => Alert.alert('Delete session?', `${w.name} on ${nice(w.date)}`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => { db.workouts = db.workouts.filter(x => x.id !== w.id); save(); } }])}><Ionicons name="trash-outline" size={18} color={C.mute} /></Pressable></Row>
            {w.ex.map((e, i) => <Mute key={i} style={{ fontSize: 13 }}>{e.name}: {e.sets.map(s => `${s.w}×${s.r}`).join(', ')}</Mute>)}
          </View>)) : <Empty>Your sessions will show up here.</Empty>}
      </Card>
    </Screen>
  );
}
