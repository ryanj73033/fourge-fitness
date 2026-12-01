import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useDB, save } from '../store';
import { today, addDays, nice, dow, DAYN, readiness, readinessBand, recoveryTips, targetsFor, getDay, getWeek, mondayOf, fmtT, toMin, COOK, r0 } from '../engine';
import { C, Card, H3, T, Mute, Num, Row, Btn, Ring, Field, Tag, Empty, s as ui } from '../ui';
import { Screen, Band } from '../frame';
import { chat, hasAI } from '../api';
import { coachContext } from './Coach';

const LV = [['q', 'Sleep quality', '1 poor · 5 great'], ['sore', 'Soreness', '1 none · 5 very sore'], ['stress', 'Stress', '1 calm · 5 high'], ['energy', 'Energy', '1 drained · 5 great']];

export default function Recover() {
  const db = useDB();
  const d = today(), day = getDay(d), r = readiness(d), [head, sub] = readinessBand(r.score);
  const rec = day.rec || {};
  const [ci, setCi] = useState({ sleep: rec.sleep != null ? String(rec.sleep) : '', q: rec.q || 0, sore: rec.sore || 0, stress: rec.stress || 0, energy: rec.energy || 0 });
  const [plan, setPlan] = useState(''); const [busy, setBusy] = useState(false);
  const tips = recoveryTips();
  const tm = addDays(d, 1), tt = targetsFor(tm), tpl = getWeek(mondayOf(tm)).days[tm];
  const days7 = [...Array(7)].map((_, i) => addDays(d, i - 6)).map(x => ({ x, r: readiness(x) }));

  function saveCi() {
    day.rec = { sleep: ci.sleep === '' ? null : +ci.sleep, q: ci.q || 3, sore: ci.sore || 3, stress: ci.stress || 3, energy: ci.energy || 3 };
    save();
  }
  async function buildPlan() {
    setBusy(true); setPlan('');
    try {
      const txt = await chat(coachContext(), [{ role: 'user', content: `READINESS today: ${r.score}/100 (sleep ${r0(r.parts.sleep)}/30, body ${r0(r.parts.body)}/35, fuel ${r0(r.parts.fuel)}/25, load ${r0(r.parts.load)}/10). Flags: ${tips.map(x => x.title).join('; ')}.\nWrite my recovery plan for TONIGHT and TOMORROW MORNING as a short timeline with clock times: exactly what to eat (grams and macros) to close today's gaps and fuel tomorrow, water, a wind-down routine and any mobility. Under 220 words, plain text with "- " bullets.` }]);
      setPlan(txt);
    } catch (e) { setPlan(e.message); } finally { setBusy(false); }
  }
  const prepTonight = () => { const b = tpl.meals[0], ck = b.items.filter(i => i.id && COOK[i.id]).map(i => i.food.toLowerCase());
    return ck.length ? `cook the ${ck.join(' and ')} for your ${b.slot.toLowerCase()} (${b.name}) so the morning is grab-and-go.` : `set out what you need for ${b.name}.`; };

  return (
    <Screen>
      <Band>
        <Mute>Recovery center · {nice(d)}</Mute>
        <Row style={{ flexWrap: 'nowrap', gap: 16 }}>
          <View style={{ flex: 1, gap: 8 }}>
            <Text style={[ui.h1, { fontSize: 34 }]}>{head}</Text>
            <T style={{ color: '#d8d7d3', fontSize: 15 }}>{sub}{r.rec ? '' : ' Do your morning check-in for an accurate score.'}</T>
          </View>
          <Ring value={r.score} max={100} size={130} stroke={10} track="#ffffff22"><Num style={{ fontSize: 42 }}>{r.score}</Num><Mute style={{ fontSize: 11 }}>readiness</Mute></Ring>
        </Row>
        <Row style={{ flexWrap: 'nowrap' }}>
          {[['Sleep', r.parts.sleep, 30], ['Body', r.parts.body, 35], ['Fuel', r.parts.fuel, 25], ['Load', r.parts.load, 10]].map(([n, v, m]) => (
            <View key={n} style={{ flex: 1, borderTopWidth: 1, borderColor: '#ffffff2e', paddingTop: 6 }}>
              <Num style={{ fontSize: 22 }}>{r0(v)}<Text style={{ fontSize: 13, color: C.mute }}>/{m}</Text></Num><Mute style={{ fontSize: 12 }}>{n}</Mute></View>))}
        </Row>
      </Band>

      <Card>
        <Row><H3 style={{ flex: 1 }}>Morning check-in</H3><Mute style={{ fontSize: 12 }}>{day.rec ? 'Saved for today' : 'Not done today'}</Mute></Row>
        <Field label="Hours slept last night" keyboardType="decimal-pad" placeholder="e.g. 7.5" value={ci.sleep} onChangeText={v => setCi(o => ({ ...o, sleep: v }))} />
        {LV.map(([k, label, hint]) => (
          <View key={k} style={{ gap: 6 }}>
            <Mute style={{ fontSize: 13 }}>{label} <Text style={{ fontSize: 11 }}>({hint})</Text></Mute>
            <Row style={{ flexWrap: 'nowrap', gap: 6 }}>
              {[1, 2, 3, 4, 5].map(n => (
                <Pressable key={n} onPress={() => setCi(o => ({ ...o, [k]: n }))} accessibilityLabel={`${label} ${n}`} accessibilityState={{ selected: ci[k] === n }}
                  style={{ flex: 1, minHeight: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: ci[k] === n ? C.ink : C.card2 }}>
                  <Text style={{ color: ci[k] === n ? C.bg : C.ink, fontWeight: '800' }}>{n}</Text>
                </Pressable>))}
            </Row>
          </View>))}
        <Btn title="Save check-in" kind="go" onPress={saveCi} />
      </Card>

      <Card>
        <H3>Readiness, last 7 days</H3>
        <Row style={{ flexWrap: 'nowrap', alignItems: 'flex-end', height: 130, gap: 6 }}>
          {days7.map(({ x, r: rr }) => { const has = rr.rec || rr.fed;
            return (<View key={x} style={{ flex: 1, alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' }}>
              <Text style={{ color: C.ink, fontSize: 12, fontWeight: '700' }}>{has ? rr.score : '–'}</Text>
              <View style={{ width: '80%', height: `${has ? Math.max(4, rr.score * 0.8) : 3}%`, backgroundColor: C.acc, opacity: x === d ? 1 : 0.55, borderTopLeftRadius: 8, borderTopRightRadius: 8, borderRadius: 3 }} />
              <Mute style={{ fontSize: 11 }}>{DAYN[dow(x)]}</Mute>
            </View>); })}
        </Row>
      </Card>

      <Card>
        <Row><H3 style={{ flex: 1 }}>Tomorrow</H3><Tag kind={tt.train ? 'hot' : undefined}>{tt.train ? 'Training day' : 'Rest day'}</Tag></Row>
        <Mute>{tt.k.toLocaleString()} kcal · {tt.p} g P · {tt.c} g C · {tt.f} g F{tt.train ? ` · session ${fmtT(toMin(db.profile.trainTime))}` : ''}</Mute>
        {tpl ? (<>
          {tpl.meals.map((m, i) => <Row key={i} style={{ flexWrap: 'nowrap' }}><Num style={{ width: 72, fontSize: 14 }}>{fmtT(m.t)}</Num><T style={{ flex: 1, fontSize: 15 }}>{m.name}{m.role ? <Text style={{ color: C.mute }}> · {m.role}-workout</Text> : null}</T></Row>)}
          <T style={{ fontSize: 14 }}><Text style={{ fontWeight: '800' }}>Prep tonight: </Text>{prepTonight()}</T>
        </>) : <Empty>No plan for tomorrow yet. Build your week in Plan.</Empty>}
      </Card>

      <Card>
        <H3>Tonight: fuel tomorrow</H3>
        {tips.map((x, i) => (
          <Row key={i} style={{ flexWrap: 'nowrap', alignItems: 'flex-start', borderTopWidth: i ? 1 : 0, borderColor: C.line, paddingTop: i ? 10 : 0 }}>
            <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: C.bg, fontWeight: '900', fontSize: 13 }}>{x.ic}</Text></View>
            <View style={{ flex: 1, gap: 3 }}><Row style={{ flexWrap: 'nowrap' }}><T style={{ fontWeight: '800', flex: 1 }}>{x.title}</T><Tag>{x.tag}</Tag></Row><Mute style={{ fontSize: 13 }}>{x.body}</Mute></View>
          </Row>))}
      </Card>

      <Card>
        <Row><H3 style={{ flex: 1 }}>Personal recovery plan</H3></Row>
        {hasAI() ? <Btn title={busy ? 'Building…' : 'Build it with Coach'} kind="dark" disabled={busy} onPress={buildPlan} /> : <Mute>Add your Claude API key in Profile → Settings to get a personal plan.</Mute>}
        {plan ? <T style={{ fontSize: 15 }}>{plan.replace(/\*\*/g, '')}</T> : null}
      </Card>
      <Mute style={{ fontSize: 12 }}>Readiness = sleep (30) + how your body feels (35) + yesterday’s fueling (25) + recent training load (10). It’s a guide, not a medical measure.</Mute>
    </Screen>
  );
}
