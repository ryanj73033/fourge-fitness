import React, { useState } from 'react';
import { View, Text, Pressable, Switch, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDB, save } from '../store';
import { calc, base, targetsFor, today, addDays, mondayOf, buildWeek, nice, r0, r1, LB, DAYN, FOODS, AISLES, PHASE } from '../engine';
import { C, Card, H2, H3, T, Mute, Num, Row, Btn, Field, Seg, Empty } from '../ui';
import { Screen, useNav } from '../frame';

export default function Profile() {
  const db = useDB(); const { go } = useNav();
  const p = db.profile, imp = p.units === 'imp';
  const inch = p.hCm / 2.54;
  const [f, setF] = useState({ age: String(p.age), w: String(r1(imp ? p.wKg * LB : p.wKg)), ft: String(Math.floor(inch / 12)), inch: String(r1(inch % 12)), cm: String(r0(p.hCm)), tt: p.trainTime, wake: p.wake, notes: p.notes || '' });
  const [key, setKey] = useState(db.settings.apiKey ? '••••••••' + db.settings.apiKey.slice(-4) : '');
  const set = k => v => setF(o => ({ ...o, [k]: v }));
  const P = (k, v) => { p[k] = v; save(); };
  const b = base(), auto = calc(p), nt = (p.trainDays || []).length;
  const trDay = targetsFor(addDays(mondayOf(today()), (p.trainDays || [0])[0] ?? 0));
  const restIdx = [0, 1, 2, 3, 4, 5, 6].find(i => !(p.trainDays || []).includes(i));
  const rsDay = restIdx != null ? targetsFor(addDays(mondayOf(today()), restIdx)) : null;

  function saveGoals() {
    const age = +f.age, w = +f.w, h = imp ? ((+f.ft || 0) * 12 + (+f.inch || 0)) * 2.54 : +f.cm;
    if (age > 0) p.age = age; if (w > 0) p.wKg = imp ? w / LB : w; if (h > 90) p.hCm = h;
    if (/^\d{1,2}:\d{2}$/.test(f.tt)) p.trainTime = f.tt.padStart(5, '0'); if (/^\d{1,2}:\d{2}$/.test(f.wake)) p.wake = f.wake.padStart(5, '0');
    p.notes = f.notes.trim().slice(0, 300); p.set = true; save();
    Alert.alert('Goals saved', 'Rebuild your week in Plan to apply them.');
  }
  function cyclePref(id) { const pr = p.prefs = p.prefs || {}; pr[id] = pr[id] === 1 ? -1 : pr[id] === -1 ? 0 : 1; if (!pr[id]) delete pr[id]; save(); }
  const v = Object.values(p.prefs || {});

  return (
    <Screen>
      <Row><Btn title="‹ Back" kind="ghost" small onPress={() => go('today')} /><H2 style={{ flex: 1 }}>Profile</H2></Row>

      <Card>
        <H3>Daily targets</H3>
        <Mute>{PHASE[String(p.goal)] || 'Custom'} phase · weekly average</Mute>
        <Row style={{ flexWrap: 'nowrap' }}>
          {[['kcal', b.k, C.acc], ['protein', b.p, C.p], ['carbs', b.c, C.c], ['fat', b.f, C.f]].map(([n, val, col]) => (
            <View key={n} style={{ flex: 1, backgroundColor: C.card2, borderRadius: 14, padding: 10, borderTopWidth: 3, borderColor: col }}><Num style={{ fontSize: 22 }}>{r0(val).toLocaleString()}</Num><Mute style={{ fontSize: 12 }}>{n}</Mute></View>))}
        </Row>
        {p.cycle !== false && nt > 0 && nt < 7 && rsDay && <Mute style={{ fontSize: 13 }}>Training days {trDay.k.toLocaleString()} kcal / {trDay.c} g carbs · Rest days {rsDay.k.toLocaleString()} kcal / {rsDay.c} g carbs</Mute>}
        <Mute style={{ fontSize: 12 }}>{p.custom ? `Custom targets (formula estimate ${auto.k} kcal).` : `BMR ≈ ${auto.bmr} · maintenance ≈ ${auto.tdee} kcal. Protein ${+p.goal < 0 ? '2.2' : '1.8'} g/kg, fat ≥ 25% of calories.`}</Mute>
      </Card>

      <Card>
        <H3>Your goals</H3>
        <Seg options={[['imp', 'lb · ft/in'], ['met', 'kg · cm']]} value={p.units} onChange={x => { P('units', x); const i2 = p.hCm / 2.54; setF(o => ({ ...o, w: String(r1(x === 'imp' ? p.wKg * LB : p.wKg)), ft: String(Math.floor(i2 / 12)), inch: String(r1(i2 % 12)), cm: String(r0(p.hCm)) })); }} />
        <Seg options={[['m', 'Male'], ['f', 'Female']]} value={p.sex} onChange={x => P('sex', x)} />
        <Row><Field label="Age" keyboardType="number-pad" value={f.age} onChangeText={set('age')} /><Field label={`Weight (${imp ? 'lb' : 'kg'})`} keyboardType="decimal-pad" value={f.w} onChangeText={set('w')} /></Row>
        {imp ? <Row><Field label="Height ft" keyboardType="number-pad" value={f.ft} onChangeText={set('ft')} /><Field label="Height in" keyboardType="decimal-pad" value={f.inch} onChangeText={set('inch')} /></Row>
          : <Field label="Height (cm)" keyboardType="decimal-pad" value={f.cm} onChangeText={set('cm')} />}
        <Mute style={{ fontSize: 13 }}>Activity outside training</Mute>
        <Seg options={[[1.2, 'Desk'], [1.375, 'Light'], [1.55, 'Moderate'], [1.725, 'Very active'], [1.9, 'Athlete']]} value={p.act} onChange={x => P('act', x)} />
        <Mute style={{ fontSize: 13 }}>Goal</Mute>
        <Seg options={[[-500, 'Cut'], [-250, 'Slow cut'], [0, 'Maintain'], [250, 'Lean bulk'], [500, 'Bulk']]} value={+p.goal} onChange={x => P('goal', x)} />
        <Mute style={{ fontSize: 13 }}>Training days</Mute>
        <Row style={{ gap: 6 }}>{DAYN.map((n, i) => { const on = (p.trainDays || []).includes(i);
          return <Btn key={n} title={n} small kind={on ? 'go' : 'soft'} onPress={() => { p.trainDays = on ? p.trainDays.filter(x => x !== i) : [...(p.trainDays || []), i].sort(); save(); }} />; })}</Row>
        <Row><Field label="Training time (24h)" placeholder="17:30" value={f.tt} onChangeText={set('tt')} /><Field label="Wake-up (24h)" placeholder="06:30" value={f.wake} onChangeText={set('wake')} /></Row>
        <Mute style={{ fontSize: 13 }}>Meals per day</Mute>
        <Seg options={[[3, '3'], [4, '4'], [5, '5']]} value={+p.meals} onChange={x => P('meals', x)} />
        <Mute style={{ fontSize: 13 }}>Diet</Mute>
        <Seg options={[['any', 'Anything'], ['pesc', 'Pescatarian'], ['veg', 'Vegetarian']]} value={p.diet} onChange={x => P('diet', x)} />
        <Mute style={{ fontSize: 13 }}>Cooking style</Mute>
        <Seg options={[['quick', '≤15 min'], ['mod', 'Normal'], ['prep', 'Meal prepper']]} value={p.cook} onChange={x => P('cook', x)} />
        <Field label="Notes for the planner & Coach" placeholder="e.g. no mushrooms, love spicy food" value={f.notes} onChangeText={set('notes')} />
        <Row style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}><T style={{ flex: 1 }}>Carb cycling (more carbs on training days)</T><Switch value={p.cycle !== false} onValueChange={x => P('cycle', x)} trackColor={{ true: C.acc }} /></Row>
        <Row style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}><T style={{ flex: 1 }}>Use my own targets</T><Switch value={!!p.custom} onValueChange={x => { if (x && !p.ct) p.ct = { ...calc(p) }; P('custom', x); }} trackColor={{ true: C.acc }} /></Row>
        {p.custom && p.ct && <Row>{['k', 'p', 'c', 'f'].map(k => <Field key={k} label={{ k: 'kcal', p: 'Protein', c: 'Carbs', f: 'Fat' }[k]} keyboardType="number-pad" defaultValue={String(p.ct[k])} onEndEditing={e => { p.ct[k] = +e.nativeEvent.text || p.ct[k]; save(); }} />)}</Row>}
        <Btn title="Save goals" kind="go" onPress={saveGoals} />
      </Card>

      <Card>
        <Row><H3 style={{ flex: 1 }}>Foods I like</H3><Mute style={{ fontSize: 12 }}>{v.filter(x => x === 1).length} ★ · {v.filter(x => x === -1).length} ✕</Mute></Row>
        <Mute style={{ fontSize: 13 }}>Tap once for ★ favorite (used more), again for ✕ never (never used), a third time to reset.</Mute>
        {AISLES.map(cat => (
          <View key={cat} style={{ gap: 6 }}>
            <T style={{ fontWeight: '800', marginTop: 6 }}>{cat}</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {FOODS.filter(x => x.cat === cat).map(x => { const st = (p.prefs || {})[x.id], off = (p.diet === 'veg' && x.t !== 'veg') || (p.diet === 'pesc' && x.t === 'meat');
                return (<Pressable key={x.id} disabled={off} onPress={() => cyclePref(x.id)} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 99, backgroundColor: st === 1 ? C.ink : C.card2, borderWidth: 1, borderColor: st === -1 ? C.mute : 'transparent', borderStyle: st === -1 ? 'dashed' : 'solid', opacity: off ? 0.35 : 1 }}>
                  <Text style={{ color: st === 1 ? C.bg : st === -1 ? C.mute : C.ink, fontWeight: '600', textDecorationLine: st === -1 || off ? 'line-through' : 'none' }}>{st === 1 ? '★ ' : st === -1 ? '✕ ' : ''}{x.n}</Text>
                </Pressable>); })}
            </View>
          </View>))}
        <Btn title="Save & rebuild my week" kind="go" onPress={() => { p.prefsDone = true; buildWeek(mondayOf(today())); save(); Alert.alert('Week rebuilt', 'Your plan now uses your food picks.'); }} />
      </Card>

      <Card>
        <H3>Bodyweight log</H3>
        {(p.bw || []).length ? [...p.bw].sort((a, b2) => b2.d.localeCompare(a.d)).slice(0, 10).map(x => (
          <Row key={x.d} style={{ flexWrap: 'nowrap', borderTopWidth: 1, borderColor: C.line, paddingTop: 8 }}>
            <T style={{ flex: 1 }}>{nice(x.d)}</T><T style={{ fontWeight: '800' }}>{r1(imp ? x.kg * LB : x.kg)} {imp ? 'lb' : 'kg'}</T>
            <Pressable accessibilityLabel="Remove entry" onPress={() => { p.bw = p.bw.filter(y => y.d !== x.d); save(); }} style={{ padding: 6 }}><Ionicons name="close" size={18} color={C.mute} /></Pressable>
          </Row>)) : <Empty>Log your morning weigh-in on Today.</Empty>}
      </Card>

      <Card>
        <H3>Settings · AI features</H3>
        <Mute style={{ fontSize: 13 }}>Snap a meal, label scanning, Eat-out estimates, Coach and recovery plans use Claude. Paste an API key from console.anthropic.com (billed to your account). It stays on this phone.</Mute>
        <Field label="Claude API key" placeholder="sk-ant-…" value={key} onChangeText={setKey} secureTextEntry autoCapitalize="none" autoCorrect={false} />
        <Row><Btn title="Save key" kind="go" small onPress={() => { if (!key.startsWith('••')) { db.settings.apiKey = key.trim(); save(); Alert.alert('Saved', 'AI features are on.'); } }} />
          {db.settings.apiKey ? <Btn title="Remove key" kind="ghost" small onPress={() => { db.settings.apiKey = ''; setKey(''); save(); }} /> : null}</Row>
        <Mute style={{ fontSize: 12 }}>Barcode lookups use the free Open Food Facts database and don’t need a key.</Mute>
      </Card>
      <Mute style={{ fontSize: 12 }}>Targets use the Mifflin-St Jeor equation and common sports-nutrition ranges. They’re a starting point, not medical advice.</Mute>
    </Screen>
  );
}
