import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useDB } from '../store';
import { today, targetsFor, sum, getDay, r0, r1, CHIP, CH, ORDERS, chipSum } from '../engine';
import { C, Card, H2, H3, T, Mute, Row, Btn, Field, MacroLine, Tag } from '../ui';
import { Screen } from '../frame';
import { useTools, logEntry, mealNow } from '../tools';

const STEPS = [0, 0.5, 1, 2];

export default function EatOut() {
  const db = useDB(); const tools = useTools();
  const [place, setPlace] = useState('');
  const [desc, setDesc] = useState('');
  const [chain, setChain] = useState('All');
  const [cb, setCb] = useState({});
  const d = today(), t = targetsFor(d), s = sum(getDay(d).foods);
  const rem = { k: t.k - s.k, p: t.p - s.p, c: t.c - s.c, f: t.f - s.f };
  const fits = o => o.k <= rem.k + 60 && o.f <= rem.f + 8;
  const chains = ['All', ...new Set(ORDERS.map(o => o.ch))];
  const list = ORDERS.filter(o => chain === 'All' || o.ch === chain).map(o => ({ ...o, ok: fits(o), dens: (o.p / o.k) * 100 })).sort((a, b) => b.ok - a.ok || b.dens - a.dens);
  const bowl = chipSum(cb), bowlOk = fits(bowl);

  function autoBuild() {
    const veg = db.profile.diet !== 'any', sel = {};
    sel[veg ? 'sofritas' : 'chicken'] = rem.p > 55 && !veg ? 2 : 1;
    if (rem.c >= 70) sel.wrice = 1; else if (rem.c >= 35) sel.wrice = 0.5;
    if (rem.c - (sel.wrice || 0) * 40 >= 18) sel.bbeans = 1;
    sel.fajita = 1; sel.tsalsa = 1; sel.sgreens = 1;
    if (rem.f - chipSum(sel).f >= 12) sel.cheese = 1;
    if (rem.f - chipSum(sel).f >= 24) sel.guac = 1;
    setCb(sel);
  }
  function logBowl() {
    const descr = Object.entries(cb).filter(([, q]) => q).map(([id, q]) => `${q === 2 ? 'double ' : q === 0.5 ? 'light ' : ''}${CH[id].n.toLowerCase()}`).join(', ');
    logEntry(d, { meal: mealNow(), name: `Chipotle bowl: ${descr}`, g: 0, k: r0(bowl.k), p: r1(bowl.p), c: r1(bowl.c), f: r1(bowl.f) });
    setCb({});
  }

  return (
    <Screen>
      <Card>
        <H2>Eat out, stay on plan</H2>
        <Mute>Left today</Mute>
        <Row>
          {[['kcal', 'k', C.acc], ['protein', 'p', C.p], ['carbs', 'c', C.c], ['fat', 'f', C.f]].map(([n, k, col]) => (
            <T key={k}><Text style={{ color: col, fontWeight: '800', fontSize: 20 }}>{r0(rem[k]).toLocaleString()}</Text> {k === 'k' ? '' : 'g '}{n}</T>))}
        </Row>
      </Card>

      <Card>
        <H3>Eating somewhere else?</H3>
        <Field label="Restaurant" placeholder="e.g. Sweetgreen, local Thai spot" value={place} onChangeText={setPlace} />
        <Field label="What you ordered" placeholder="e.g. harvest bowl, extra chicken" value={desc} onChangeText={setDesc} />
        <Row><Btn title="Snap my plate" kind="go" onPress={() => tools.snapMeal(d, place.trim(), desc.trim())} /><Btn title="Estimate from description" onPress={() => desc.trim() && tools.describe(d, place.trim(), desc.trim())} /></Row>
        <Mute style={{ fontSize: 12 }}>Claude uses the chain’s published nutrition when it knows it, otherwise estimates portions. You review before logging.</Mute>
      </Card>

      <Card>
        <Row><H3 style={{ flex: 1 }}>Chipotle bowl builder</H3>{bowl.k > 0 && <Tag kind={bowlOk ? 'ok' : 'warn'}>{bowlOk ? '✓ Fits today' : 'Over today'}</Tag>}</Row>
        <Mute style={{ fontSize: 13 }}>½ = ask for “light”, 2 = “double”.</Mute>
        <Row><Btn title="Build to my macros" kind="go" small onPress={autoBuild} /><Btn title="Reset" small onPress={() => setCb({})} /></Row>
        {['Protein', 'Base', 'Beans & veg', 'Toppings'].map(g => (
          <View key={g}>
            <Mute style={{ fontSize: 11, fontWeight: '800', marginTop: 8 }}>{g.toUpperCase()}</Mute>
            {CHIP.filter(x => x.g === g).map(x => { const q = cb[x.id] || 0, i = STEPS.indexOf(q);
              const step = dlt => setCb(o => ({ ...o, [x.id]: STEPS[Math.max(0, Math.min(3, i + dlt))] }));
              return (
                <Row key={x.id} style={{ flexWrap: 'nowrap', borderTopWidth: 1, borderColor: C.line, paddingVertical: 6 }}>
                  <View style={{ flex: 1 }}><T>{x.n}</T><Mute style={{ fontSize: 12 }}>{x.k} kcal · {x.p}P {x.c}C {x.f}F</Mute></View>
                  <Row style={{ gap: 0, borderWidth: 1, borderColor: C.line, borderRadius: 99, flexWrap: 'nowrap' }}>
                    <Pressable accessibilityLabel={`Less ${x.n}`} onPress={() => step(-1)} style={{ paddingHorizontal: 14, paddingVertical: 8 }}><T>−</T></Pressable>
                    <T style={{ fontWeight: '800', minWidth: 26, textAlign: 'center' }}>{q === 0.5 ? '½' : q}</T>
                    <Pressable accessibilityLabel={`More ${x.n}`} onPress={() => step(1)} style={{ paddingHorizontal: 14, paddingVertical: 8 }}><T>+</T></Pressable>
                  </Row>
                </Row>); })}
          </View>))}
        <Row style={{ marginTop: 8 }}><View style={{ flex: 1 }}>{bowl.k > 0 ? <MacroLine x={bowl} style={{ fontSize: 15 }} /> : <Mute>Add ingredients to see totals</Mute>}</View><Btn title="Log bowl" kind="dark" small disabled={!bowl.k} onPress={logBowl} /></Row>
      </Card>

      <Row>{chains.map(c => <Btn key={c} title={c} small kind={chain === c ? 'dark' : 'soft'} onPress={() => setChain(c)} />)}</Row>
      {list.map((o, i) => (
        <Card key={o.ch + o.n}>
          <Row><Text style={{ color: C.acc, fontWeight: '800', fontSize: 12, flex: 1 }}>{o.ch.toUpperCase()}{o.est ? '  · est.' : ''}</Text><Tag kind={o.ok ? 'ok' : 'warn'}>{o.ok ? '✓ Fits today' : `Over by ${r0(Math.max(o.k - rem.k, (o.f - rem.f) * 9))} kcal`}</Tag></Row>
          <H3>{o.n}</H3>
          <MacroLine x={o} />
          <Mute style={{ fontSize: 13 }}>{o.how}</Mute>
          <Row><Mute style={{ flex: 1, fontSize: 12 }}>{r1(o.dens)} g protein / 100 kcal</Mute><Btn title="Log it" small onPress={() => logEntry(d, { meal: mealNow(), name: `${o.ch}: ${o.n}`, g: 0, k: o.k, p: o.p, c: o.c, f: o.f })} /></Row>
        </Card>))}
      <Mute style={{ fontSize: 12 }}>Nutrition comes from each chain’s published figures; “est.” orders are built from third-party calculators. Menus change, so check the chain’s app before you log.</Mute>
    </Screen>
  );
}
