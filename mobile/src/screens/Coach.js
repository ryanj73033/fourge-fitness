import React, { useRef, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, KeyboardAvoidingView, Platform, SafeAreaView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { DB, useDB, save } from '../store';
import { today, targetsFor, base, getDay, sum, r0, r1, LB, DAYN, PHASE, trendSeries, readiness } from '../engine';
import { C, T, Mute, Row, Btn, H2 } from '../ui';
import { chat, hasAI } from '../api';
import { useNav } from '../frame';

export function coachContext() {
  const p = DB.profile, t = targetsFor(today()), day = getDay(today()), s = sum(day.foods), b = base(), imp = p.units === 'imp';
  const ws = DB.workouts.slice(0, 6).map(w => `${w.date} ${w.name}: ` + w.ex.map(e => `${e.name} ${e.sets.map(x => `${x.w}x${x.r}`).join(',')}`).join('; ')).join('\n');
  const ser = trendSeries(), cv = kg => r1(imp ? kg * LB : kg);
  const bw = ser.slice(-8).map(x => `${x.d}: ${cv(x.w)} (trend ${cv(x.t)})`).join(', ');
  const rec = day.rec;
  return `You are FORGE Coach, an evidence-based strength and nutrition coach inside the FORGE app. Be direct, practical and specific to this person's numbers. Keep answers under ~200 words unless they ask for a full program. Use short paragraphs or "- " bullets. You are not a doctor: for pain, injury, medical conditions, medications or signs of disordered eating, recommend a qualified professional. Don't invent the user's data.
PROFILE: ${p.sex === 'm' ? 'male' : 'female'}, ${p.age} y, ${cv(p.wKg)} ${imp ? 'lb' : 'kg'}, ${r0(p.hCm)} cm. Goal: ${PHASE[String(p.goal)] || 'custom'}. Training days: ${(p.trainDays || []).map(i => DAYN[i]).join(', ')} at ${p.trainTime}. Diet: ${p.diet}. Notes: ${p.notes || 'none'}.
TARGETS avg: ${b.k} kcal, ${b.p} P, ${b.c} C, ${b.f} F. TODAY (${t.train ? 'training' : 'rest'}): ${t.k} kcal, ${t.p} P, ${t.c} C, ${t.f} F. Logged today: ${r0(s.k)} kcal, ${r0(s.p)} P, ${r0(s.c)} C, ${r0(s.f)} F. Water ${r1((day.water || 0) / 1000)} of ${t.water} L.
CHECK-IN: ${rec ? `sleep ${rec.sleep ?? '?'} h, quality ${rec.q}/5, soreness ${rec.sore}/5, stress ${rec.stress}/5, energy ${rec.energy}/5` : 'not done'}. Readiness ${readiness(today()).score}/100.
BODYWEIGHT: ${bw || 'none logged'}.
RECENT SESSIONS:\n${ws || 'none logged'}`;
}

const STARTERS = ['How much protein do I actually need?', 'My bench has stalled for 3 weeks — what do I change?', 'What should I eat before a morning lift?', 'Build me a 4-day upper/lower split', 'Am I losing weight at a good rate?', 'Is creatine worth taking?'];

export default function Coach() {
  const db = useDB(); const { go } = useNav();
  const [text, setText] = useState(''); const [busy, setBusy] = useState(false);
  const scroller = useRef(null);
  async function send(msg) {
    msg = msg.trim(); if (!msg || busy) return;
    db.chat.push({ role: 'user', content: msg }); setText(''); save(); setBusy(true);
    try { const reply = await chat(coachContext(), db.chat.slice(-14)); db.chat.push({ role: 'assistant', content: reply }); }
    catch (e) { db.chat.push({ role: 'assistant', content: e.message }); }
    finally { db.chat = db.chat.slice(-40); save(); setBusy(false); setTimeout(() => scroller.current?.scrollToEnd({ animated: true }), 100); }
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={0}>
        <Row style={{ padding: 16, paddingBottom: 4 }}><H2 style={{ flex: 1 }}>Coach</H2>{db.chat.length > 0 && <Btn title="New chat" kind="ghost" small onPress={() => { db.chat = []; save(); }} />}</Row>
        <ScrollView ref={scroller} contentContainerStyle={{ padding: 16, gap: 10 }} onContentSizeChange={() => scroller.current?.scrollToEnd({ animated: false })}>
          {!hasAI() && <View style={{ backgroundColor: C.card, borderRadius: 16, padding: 14, gap: 8 }}><T>Coach runs on Claude. Add your API key to start chatting.</T><Btn title="Open settings" kind="go" small onPress={() => go('profile')} /></View>}
          {db.chat.length === 0 && <View style={{ alignSelf: 'flex-start', backgroundColor: C.card2, borderRadius: 18, padding: 14, maxWidth: '88%' }}><T>I’m your FORGE coach. I can see your goal, today’s targets, what you’ve logged, your check-in and recent sessions. Ask me anything about training, nutrition or recovery.</T></View>}
          {db.chat.map((m, i) => (
            <View key={i} style={{ alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start', backgroundColor: m.role === 'user' ? C.ink : C.card2, borderRadius: 18, padding: 13, maxWidth: '88%' }}>
              <Text style={{ color: m.role === 'user' ? C.bg : C.ink, fontSize: 15, lineHeight: 21 }}>{m.content.replace(/\*\*/g, '')}</Text>
            </View>))}
          {busy && <Mute>Coach is typing…</Mute>}
          {db.chat.length === 0 && hasAI() && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{STARTERS.map(q => <Btn key={q} title={q} small onPress={() => send(q)} />)}</View>}
        </ScrollView>
        <Row style={{ padding: 12, flexWrap: 'nowrap', borderTopWidth: 1, borderColor: C.line }}>
          <TextInput value={text} onChangeText={setText} placeholder="Ask your coach…" placeholderTextColor="#666a70" multiline editable={hasAI()}
            style={{ flex: 1, color: C.ink, backgroundColor: C.card, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10, maxHeight: 120, fontSize: 16 }} />
          <Pressable accessibilityLabel="Send" onPress={() => send(text)} disabled={busy || !hasAI()} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.acc, alignItems: 'center', justifyContent: 'center', opacity: busy || !hasAI() ? 0.4 : 1 }}>
            <Ionicons name="arrow-up" size={22} color="#fff" />
          </Pressable>
        </Row>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
