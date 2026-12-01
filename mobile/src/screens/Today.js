import React, { useState } from 'react';
import { View, Text, Pressable, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDB, save, DB } from '../store';
import { today, addDays, nice, targetsFor, sum, getDay, getWeek, mondayOf, r0, r1, LB, trendSeries, trendAt, expenditure, readiness, base, PHASE, fmtT } from '../engine';
import { C, Card, H1, H2, H3, T, Mute, Num, Row, Btn, Bar, Ring, Field, Stat, MacroLine, Tag, Empty, s as ui } from '../ui';
import { Screen, Band, BandStat, TrendChart, useNav } from '../frame';
import { useTools, logEntry, MEALS } from '../tools';

export default function Today() {
  const db = useDB(); const tools = useTools(); const { go } = useNav();
  const [date, setDate] = useState(today());
  const [wi, setWi] = useState('');
  const p = db.profile, imp = p.units === 'imp', u = imp ? 'lb' : 'kg', cv = kg => (imp ? kg * LB : kg);
  const day = getDay(date), t = targetsFor(date), tot = sum(day.foods), left = t.k - tot.k;
  const ser = trendSeries(), tNow = ser.length ? ser[ser.length - 1].t : null, t7 = ser.length > 1 ? trendAt(ser, addDays(today(), -7)) : null;
  const wk = tNow != null && t7 != null ? cv(tNow - t7) : null, ex = expenditure();
  const todayW = (p.bw || []).find(x => x.d === today());
  const ready = readiness(today()).score;
  const mon = mondayOf(today()), sessions = db.workouts.filter(w => w.date >= mon && w.date <= today()).length;
  const plan = getWeek(mondayOf(date)).days[date];
  const h = new Date().getHours(), greet = h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';

  function logWeight() {
    const v = +wi; if (!(v > 0)) return;
    p.bw = (p.bw || []).filter(x => x.d !== today()); p.bw.push({ d: today(), kg: Math.round((imp ? v / LB : v) * 10) / 10 });
    p.wKg = p.bw.find(x => x.d === today()).kg; setWi(''); save();
  }
  function applyCheckin(k) {
    const P = base().p, Fg = Math.max(r0(p.wKg * 0.8), r0((k * 0.25) / 9));
    p.ct = { k, p: P, f: Fg, c: Math.max(50, r0((k - P * 4 - Fg * 9) / 4)) }; p.custom = true; save();
    Alert.alert('Targets updated', `New target: ${k.toLocaleString()} kcal/day, based on what you actually burn.`);
  }
  function logPlanMeal(i) {
    const w = getWeek(mondayOf(date)), m = w.days[date].meals[i], s = sum(m.items);
    m.logId = logEntry(date, { meal: { B: 'Breakfast', L: 'Lunch', D: 'Dinner' }[m.code] || 'Snacks', name: m.name, g: 0, k: r0(s.k), p: r1(s.p), c: r1(s.c), f: r1(s.f) });
    m.logged = true; save();
  }
  function removeFood(id) {
    day.foods = day.foods.filter(x => x.id !== id);
    if (plan) plan.meals.forEach(m => { if (m.logId === id) { m.logged = false; delete m.logId; } });
    save();
  }
  const sug = ex.ready ? r0(ex.tdee + (+p.goal)) : 0, diff = sug - base().k;

  return (
    <Screen>
      <Band>
        <View>
          <Mute>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</Mute>
          <Text style={[ui.h1, { marginTop: 4 }]}>Good <Text style={{ fontWeight: '900' }}>{greet}</Text>.</Text>
        </View>
        <Row style={{ flexWrap: 'nowrap', gap: 14 }}>
          <BandStat value={ready} label="Readiness" onPress={() => go('recover')} />
          <BandStat value={tNow != null ? r1(cv(tNow)) : '—'} label={`Trend (${u})`} />
          <BandStat value={sessions} label="Sessions" onPress={() => go('train')} />
        </Row>
      </Band>

      {/* Quick log */}
      <Row style={{ flexWrap: 'nowrap', gap: 8 }}>
        {[['camera', 'Snap meal', () => tools.snapMeal(date), true], ['barcode-outline', 'Scan', () => tools.scan(date)], ['document-text-outline', 'Label', () => tools.label(date)], ['search', 'Search', () => tools.add(date)]].map(([ic, l, fn, hot]) => (
          <Pressable key={l} onPress={fn} style={({ pressed }) => [{ flex: 1, backgroundColor: hot ? C.acc : C.card, borderRadius: 16, paddingVertical: 14, alignItems: 'center', gap: 4, borderWidth: 1, borderColor: hot ? C.acc : C.line }, pressed && { opacity: 0.75 }]}>
            <Ionicons name={ic} size={22} color={hot ? '#fff' : C.ink} /><Text style={{ color: hot ? '#fff' : C.ink, fontSize: 12, fontWeight: '700' }}>{l}</Text>
          </Pressable>
        ))}
      </Row>

      <Card>
        <Row>
          <H2 style={{ flex: 1 }}>{date === today() ? 'Today' : nice(date)}</H2>
          <Tag kind={t.train ? 'hot' : undefined}>{t.train ? 'Training day' : 'Rest day'}</Tag>
        </Row>
        <Row style={{ justifyContent: 'space-between' }}>
          <Btn title="‹" kind="ghost" small onPress={() => setDate(addDays(date, -1))} />
          <Mute>{nice(date)}</Mute>
          <Btn title="›" kind="ghost" small onPress={() => setDate(addDays(date, 1))} />
        </Row>
        <View style={{ alignItems: 'center', marginVertical: 6 }}>
          <Ring value={tot.k} max={t.k} size={210}>
            <Num style={{ fontSize: 52 }}>{Math.abs(r0(left)).toLocaleString()}</Num>
            <Mute>{left >= 0 ? 'kcal left' : 'kcal over'}</Mute>
            <Mute style={{ fontSize: 12 }}>{r0(tot.k).toLocaleString()} of {t.k.toLocaleString()}</Mute>
          </Ring>
        </View>
        {[['Protein', 'p', C.p], ['Carbs', 'c', C.c], ['Fat', 'f', C.f]].map(([n, k, col]) => (
          <View key={k} style={{ gap: 5 }}>
            <Row style={{ justifyContent: 'space-between' }}><T style={{ fontWeight: '700' }}>{n}</T><T><Text style={{ fontWeight: '800' }}>{r0(tot[k])}</Text><Text style={{ color: C.mute }}> / {t[k]} g</Text></T></Row>
            <Bar value={tot[k]} max={t[k]} color={col} />
          </View>
        ))}
      </Card>

      {/* Weight trend (MacroFactor-style) */}
      <Card>
        <Row><H3 style={{ flex: 1 }}>Weight trend</H3>{wk != null && <Tag>{`${wk > 0 ? '+' : ''}${r1(wk)} ${u}/week`}</Tag>}</Row>
        {todayW ? <Mute>Today: {r1(cv(todayW.kg))} {u}. Weigh in each morning after the bathroom, before food or water.</Mute> : (
          <Row style={{ alignItems: 'flex-end' }}>
            <Field label={`Morning weigh-in (${u})`} keyboardType="decimal-pad" value={wi} onChangeText={setWi} />
            <Btn title="Log" kind="go" onPress={logWeight} />
          </Row>
        )}
        <TrendChart pts={ser.slice(-60).map(x => ({ d: x.d, w: cv(x.w), t: cv(x.t) }))} />
        <Row style={{ flexWrap: 'nowrap' }}>
          <Stat value={tNow != null ? r1(cv(tNow)) : '—'} label={`trend (${u})`} />
          <Stat value={wk != null ? `${wk > 0 ? '+' : ''}${r1(wk)}` : '—'} label={`${u} / week`} />
          <Stat value={ex.ready ? ex.tdee.toLocaleString() : '—'} label={ex.ready ? 'kcal you burn' : `${ex.days}/10 days, ${ex.w}/6 weigh-ins`} />
        </Row>
        {ex.ready ? (Math.abs(diff) < 75 ? <Mute>Weekly check-in: your targets match your measured expenditure.</Mute> : (
          <View style={{ backgroundColor: C.card2, borderRadius: 14, padding: 12, gap: 10 }}>
            <T style={{ fontSize: 14 }}><Text style={{ fontWeight: '800' }}>Weekly check-in: </Text>you burn about {ex.tdee.toLocaleString()} kcal a day. For your {(PHASE[String(p.goal)] || 'goal').toLowerCase()} phase, eat <Text style={{ fontWeight: '800' }}>{sug.toLocaleString()} kcal</Text> ({diff > 0 ? '+' : ''}{diff} vs now).</T>
            <Btn title="Update my targets" kind="go" small onPress={() => applyCheckin(sug)} />
          </View>)) : <Mute style={{ fontSize: 13 }}>Log food and weigh in most mornings for ~2 weeks and FORGE measures what you actually burn, then suggests weekly target changes.</Mute>}
      </Card>

      {/* Water */}
      <Card>
        <Row><H3 style={{ flex: 1 }}>Water</H3><Mute>{imp ? `${r0((day.water || 0) / 29.57)} of ${r0((t.water * 1000) / 29.57)} oz` : `${r1((day.water || 0) / 1000)} of ${t.water} L`}</Mute></Row>
        <Bar value={day.water || 0} max={t.water * 1000} color={C.water} h={14} />
        <Row>
          {(imp ? [[237, '+8 oz'], [473, '+16 oz'], [710, '+24 oz']] : [[250, '+250 ml'], [500, '+500 ml'], [750, '+750 ml']]).map(([v, l]) => (
            <Btn key={l} title={l} small onPress={() => { day.water = (day.water || 0) + v; save(); }} />))}
          <Btn title="Undo" kind="ghost" small onPress={() => { day.water = Math.max(0, (day.water || 0) - (imp ? 237 : 250)); save(); }} />
        </Row>
      </Card>

      {/* Plan */}
      <Card>
        <Row><H3 style={{ flex: 1 }}>Today's plan</H3><Btn title="Full plan" kind="ghost" small onPress={() => go('plan')} /></Row>
        {plan ? plan.meals.map((m, i) => (
          <Row key={i} style={{ flexWrap: 'nowrap', borderTopWidth: 1, borderColor: C.line, paddingTop: 10 }}>
            <Num style={{ width: 70, fontSize: 15 }}>{fmtT(m.t)}</Num>
            <View style={{ flex: 1 }}><Mute style={{ fontSize: 12 }}>{m.slot}{m.role ? ` · ${m.role}-workout` : ''}</Mute><T style={{ fontWeight: '700' }}>{m.name}</T><MacroLine x={sum(m.items)} /></View>
            {m.logged ? <Tag kind="ok">✓</Tag> : <Btn title="Log" small onPress={() => logPlanMeal(i)} />}
          </Row>)) : <Empty>No plan for this day yet. Build your week in Plan.</Empty>}
      </Card>

      {/* Food log */}
      <Card>
        <H3>Food log</H3>
        {day.foods.length ? MEALS.map(m => {
          const it = day.foods.filter(x => x.meal === m); if (!it.length) return null;
          return (<View key={m} style={{ gap: 6 }}>
            <Row style={{ justifyContent: 'space-between', marginTop: 6 }}><T style={{ fontWeight: '800' }}>{m}</T><MacroLine x={sum(it)} /></Row>
            {it.map(x => (
              <Row key={x.id} style={{ flexWrap: 'nowrap', borderTopWidth: 1, borderColor: C.line, paddingTop: 8 }}>
                <View style={{ flex: 1 }}><T>{x.name}</T><MacroLine x={x} /></View>
                <Pressable accessibilityLabel={`Remove ${x.name}`} hitSlop={10} onPress={() => removeFood(x.id)}><Ionicons name="close" size={20} color={C.mute} /></Pressable>
              </Row>))}
          </View>);
        }) : <Empty>Nothing logged yet. Snap a meal, scan a barcode or log a planned meal.</Empty>}
      </Card>
    </Screen>
  );
}
