import React, { useState } from 'react';
import { View, Text, Pressable, Share } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDB, save } from '../store';
import { today, addDays, nice, mondayOf, dow, DAYN, toMin, targetsFor, isTrain, getWeek, buildWeek, swapMeal, sum, r0, r1, fmtT, household, grocery, prepSessions, wt, base, PHASE, COOK } from '../engine';
import { C, Card, H2, H3, T, Mute, Num, Row, Btn, Bar, Seg, MacroLine, Tag, Empty } from '../ui';
import { Screen, useNav } from '../frame';
import { logEntry } from '../tools';

export default function Plan() {
  const db = useDB(); const { go } = useNav();
  const [pday, setPday] = useState(today());
  const [view, setView] = useState('meals');
  const [open, setOpen] = useState({});
  const m = mondayOf(pday), w = getWeek(m), p = db.profile, b = base();
  const pl = w.days[pday], t = targetsFor(pday), s = pl ? sum(pl.meals.flatMap(x => x.items)) : { k: 0, p: 0, c: 0, f: 0, fb: 0 };

  function build() { buildWeek(m); save(); }
  function logMeal(i) {
    const ml = pl.meals[i], ms = sum(ml.items);
    ml.logId = logEntry(pday, { meal: { B: 'Breakfast', L: 'Lunch', D: 'Dinner' }[ml.code] || 'Snacks', name: ml.name, g: 0, k: r0(ms.k), p: r1(ms.p), c: r1(ms.c), f: r1(ms.f) });
    ml.logged = true; save();
  }
  const groc = grocery(m);
  async function shareList() {
    const txt = groc.map(g => g.cat.toUpperCase() + '\n' + g.items.map(i => `- ${i.name}: ${i.amt}`).join('\n')).join('\n\n');
    try { await Share.share({ message: `FORGE grocery list\n\n${txt}` }); } catch (e) { /* cancelled */ }
  }

  return (
    <Screen>
      <Card>
        <Row><H2 style={{ flex: 1 }}>{m === mondayOf(today()) ? 'This week' : `Week of ${nice(m)}`}</H2>
          <Btn title="‹" kind="ghost" small onPress={() => setPday(addDays(m, -7))} /><Btn title="›" kind="ghost" small onPress={() => setPday(addDays(m, 7))} /></Row>
        <Mute>{PHASE[String(p.goal)] || 'Custom'} · {b.k.toLocaleString()} kcal avg · {(p.trainDays || []).length} training days{p.cycle !== false ? ' · carb cycling' : ''}</Mute>
        <Row><Btn title={Object.keys(w.days).length ? 'Rebuild my week' : 'Build my week'} kind="go" onPress={build} /><Btn title="Edit my foods" kind="ghost" onPress={() => go('profile')} /></Row>
        <Seg options={[['meals', 'Meals'], ['prep', 'Meal prep'], ['groc', 'Grocery']]} value={view} onChange={setView} />
      </Card>

      {view === 'meals' && (<>
        <Row style={{ flexWrap: 'nowrap', gap: 6 }}>
          {[...Array(7)].map((_, i) => { const d = addDays(m, i), on = d === pday, tr = isTrain(d);
            return (<Pressable key={d} onPress={() => setPday(d)} style={{ flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 14, backgroundColor: on ? C.ink : C.card, borderWidth: 1, borderColor: on ? C.ink : C.line }}>
              <Text style={{ color: on ? C.bg : C.mute, fontSize: 11 }}>{DAYN[i]}</Text>
              <Text style={{ color: on ? C.bg : C.ink, fontSize: 18, fontWeight: '800' }}>{new Date(d + 'T12:00:00').getDate()}</Text>
              <Text style={{ color: on ? C.bg : tr ? C.acc : C.mute, fontSize: 9, fontWeight: '800' }}>{tr ? 'TRAIN' : 'REST'}{w.days[d] ? ' ✓' : ''}</Text>
            </Pressable>); })}
        </Row>
        <Card>
          <Row><H3 style={{ flex: 1 }}>{nice(pday)}</H3><Tag kind={t.train ? 'hot' : undefined}>{t.train ? `Training · ${fmtT(toMin(p.trainTime))}` : 'Rest day'}</Tag></Row>
          {[['Calories', 'k', C.acc, 'kcal'], ['Protein', 'p', C.p, 'g'], ['Carbs', 'c', C.c, 'g'], ['Fat', 'f', C.f, 'g']].map(([n, k, col, u]) => (
            <View key={k} style={{ gap: 4 }}><Row style={{ justifyContent: 'space-between' }}><Mute>{n}</Mute><T><Text style={{ fontWeight: '800' }}>{r0(s[k]).toLocaleString()}</Text><Text style={{ color: C.mute }}> / {t[k].toLocaleString()} {u}</Text></T></Row><Bar value={s[k]} max={t[k]} color={col} h={8} /></View>))}
          {pl && <Mute style={{ fontSize: 13 }}>Fiber {r0(s.fb)} of {t.fb} g · Water {p.units === 'imp' ? `${r0(t.water * 33.814)} oz` : `${t.water} L`}</Mute>}
        </Card>
        {pl ? pl.meals.map((ml, i) => { const key = pday + i, isOpen = open[key];
          return (
            <Card key={key} style={ml.role === 'post' ? { borderColor: C.acc } : null}>
              <Pressable onPress={() => setOpen(o => ({ ...o, [key]: !o[key] }))} style={{ gap: 6 }}>
                <Row><Num style={{ fontSize: 22 }}>{fmtT(ml.t)}</Num><Tag>{ml.slot}</Tag>{ml.role === 'post' && <Tag kind="hot">Post-workout</Tag>}{ml.role === 'pre' && ml.code !== 'PRE' && <Tag kind="warn">Pre-workout</Tag>}</Row>
                <Row style={{ flexWrap: 'nowrap' }}><H3 style={{ flex: 1 }}>{ml.name}</H3><Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={20} color={C.mute} /></Row>
                <MacroLine x={sum(ml.items)} />
              </Pressable>
              {isOpen && (<View style={{ gap: 10 }}>
                <Mute style={{ borderLeftWidth: 3, borderColor: C.acc, paddingLeft: 10 }}>{ml.why}</Mute>
                {ml.items.map((it, j) => (
                  <Row key={j} style={{ flexWrap: 'nowrap', borderTopWidth: 1, borderColor: C.line, paddingTop: 6 }}>
                    <T style={{ flex: 1 }}>{it.food}</T><T style={{ fontWeight: '800' }}>{r0(it.g)} g</T><Mute style={{ width: 110, textAlign: 'right', fontSize: 12 }}>{household(it.id, it.g)}</Mute>
                  </Row>))}
                {ml.steps?.length > 0 && <View style={{ gap: 6 }}><T style={{ fontWeight: '800' }}>How to make it · {ml.prep} min</T>{ml.steps.map((st, j) => <T key={j} style={{ fontSize: 15 }}>{j + 1}. {st}</T>)}</View>}
                {ml.swaps?.length > 0 && <Mute>Swaps: {ml.swaps.join(' · ')}</Mute>}
              </View>)}
              <Row>{ml.logged ? <Tag kind="ok">✓ Logged</Tag> : <Btn title="Log meal" kind="go" small onPress={() => logMeal(i)} />}<Btn title="Swap meal" small onPress={() => { swapMeal(pday, i); save(); }} /></Row>
            </Card>); }) : <Empty>No meals planned for {nice(pday)}. Tap “Build my week”.</Empty>}
      </>)}

      {view === 'prep' && (Object.keys(w.days).length ? prepSessions(m).map(ss => (
        <Card key={ss.name}>
          <Row><H3 style={{ flex: 1 }}>{ss.name} · {ss.when}</H3></Row>
          <Mute>Covers {ss.ds.map(d => DAYN[dow(d)]).join(', ') || '—'}. Two sessions keep cooked food inside the 3–4 day fridge window.</Mute>
          <T style={{ fontWeight: '800', marginTop: 6 }}>1 · Batch cook</T>
          {ss.batch.map(x => (
            <View key={x.id} style={{ borderTopWidth: 1, borderColor: C.line, paddingTop: 8, gap: 2 }}>
              <Row style={{ justifyContent: 'space-between' }}><T style={{ fontWeight: '700' }}>{x.f.n}</T><T style={{ fontWeight: '800' }}>{wt(x.g)} cooked</T></Row>
              {x.f.b && <Mute style={{ fontSize: 13 }}>Start with {wt(x.g * x.f.b[0])} {x.f.b[1]}</Mute>}
              <Mute style={{ fontSize: 13 }}>{COOK[x.id].replace(/^[^:]+:\s*/, '')}</Mute>
            </View>))}
          <T style={{ fontWeight: '800', marginTop: 6 }}>2 · Pack your containers</T>
          {ss.boxes.map(({ d, ml }, i) => (<View key={i} style={{ borderTopWidth: 1, borderColor: C.line, paddingTop: 6 }}>
            <T style={{ fontWeight: '700' }}>{DAYN[dow(d)]} · {ml.slot} — {ml.name}</T>
            <Mute style={{ fontSize: 13 }}>{ml.items.map(it => `${r0(it.g)} g ${it.food.toLowerCase()}`).join(' · ')}</Mute></View>))}
          <T style={{ fontWeight: '800', marginTop: 6 }}>3 · Store & reheat</T>
          <Mute>Refrigerate within 2 hours and eat within 3–4 days; freeze anything for later. Reheat until steaming hot (165°F / 74°C). Add avocado, salsa, greens and sauces after reheating.</Mute>
        </Card>)) : <Empty>Build your week first; the prep guide comes from your plan.</Empty>)}

      {view === 'groc' && (<Card>
        <Row><H3 style={{ flex: 1 }}>Grocery list</H3>{groc.length > 0 && <Btn title="Share" small onPress={shareList} />}</Row>
        <Mute style={{ fontSize: 13 }}>Buy amounts: raw weight for meat and fish, dry weight for rice, pasta and quinoa.</Mute>
        {groc.length ? groc.map(g => (<View key={g.cat} style={{ gap: 2 }}>
          <T style={{ fontWeight: '800', marginTop: 10 }}>{g.cat}</T>
          {g.items.map(it => { const got = !!(w.got || {})[it.key];
            return (<Pressable key={it.key} onPress={() => { w.got = w.got || {}; w.got[it.key] = !got; save(); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, borderTopWidth: 1, borderColor: C.line }}>
              <Ionicons name={got ? 'checkbox' : 'square-outline'} size={22} color={got ? C.acc : C.mute} />
              <View style={{ flex: 1 }}><T style={got ? { textDecorationLine: 'line-through', color: C.mute } : null}>{it.name}</T>{it.hh ? <Mute style={{ fontSize: 12 }}>{it.hh.replace('≈', '≈ total')}</Mute> : null}</View>
              <T style={{ fontWeight: '700' }}>{it.amt}</T>
            </Pressable>); })}
        </View>)) : <Empty>Build your week to get a grocery list.</Empty>}
      </Card>)}
    </Screen>
  );
}
