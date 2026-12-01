// Food logging tools shared by every screen: snap a meal, barcode scanner, label reader, food search.
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, Modal, ActivityIndicator, Alert, ActionSheetIOS, Platform, SafeAreaView, StyleSheet } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { DB, save } from './store';
import { lookupBarcode, readLabel, estimateMeal, hasAI } from './api';
import { FOODS, F, BYNAME, r0, r1, uid, sum, getDay } from './engine';
import { C, Sheet, Field, Btn, Row, T, Mute, H3, MacroLine, Seg, Card } from './ui';

const Ctx = createContext(null);
export const useTools = () => useContext(Ctx);
const libKey = s => String(s || '').replace(/\D/g, '').replace(/^0+/, '');
const later = fn => setTimeout(fn, 450); // let one iOS modal finish closing before the next opens
export const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];
export const mealNow = () => { const h = new Date().getHours(); return h < 10 ? 'Breakfast' : h < 15 ? 'Lunch' : h < 17 ? 'Snacks' : 'Dinner'; };

export function logEntry(date, entry) {
  const day = getDay(date);
  const e = { id: uid(), ...entry };
  day.foods.push(e);
  save();
  return e.id;
}

// Ask: camera or photo library. Returns base64 JPEG or null.
export function pickPhoto() {
  return new Promise(resolve => {
    const run = async lib => {
      try {
        const perm = lib ? await ImagePicker.requestMediaLibraryPermissionsAsync() : await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) { Alert.alert('Permission needed', `Allow ${lib ? 'photo' : 'camera'} access in Settings to use this.`); return resolve(null); }
        const opts = { mediaTypes: ['images'], quality: 0.35, base64: true, allowsEditing: false };
        const r = lib ? await ImagePicker.launchImageLibraryAsync(opts) : await ImagePicker.launchCameraAsync(opts);
        resolve(r.canceled ? null : r.assets?.[0]?.base64 || null);
      } catch (e) { Alert.alert('Camera error', String(e.message || e)); resolve(null); }
    };
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions({ options: ['Take photo', 'Choose from library', 'Cancel'], cancelButtonIndex: 2 }, i => {
        if (i === 0) run(false); else if (i === 1) run(true); else resolve(null);
      });
    } else run(false);
  });
}

export function ToolsProvider({ children }) {
  const [sheet, setSheet] = useState(null); // {mode:'food'|'meal'|'add', date, ...}
  const [scan, setScan] = useState(null);   // {date}
  const [busy, setBusy] = useState('');
  const needKey = () => { Alert.alert('Claude API key needed', 'Photo and label logging use Claude. Add your API key in Profile → Settings.'); };

  const api = {
    async snapMeal(date, place = '', desc = '') {
      if (!hasAI()) return needKey();
      const b64 = await pickPhoto(); if (!b64) return;
      setBusy('Estimating your meal…');
      try { const r = await estimateMeal({ b64, place, desc }); later(() => setSheet({ mode: 'meal', date, est: r, name: (place ? place + ': ' : '') + r.name })); }
      catch (e) { Alert.alert('Couldn’t estimate that', e.message); } finally { setBusy(''); }
    },
    async describe(date, place, desc) {
      if (!hasAI()) return needKey();
      setBusy('Estimating your order…');
      try { const r = await estimateMeal({ place, desc }); setSheet({ mode: 'meal', date, est: r, name: (place ? place + ': ' : '') + r.name }); }
      catch (e) { Alert.alert('Couldn’t estimate that', e.message); } finally { setBusy(''); }
    },
    async label(date) {
      if (!hasAI()) return needKey();
      const b64 = await pickPhoto(); if (!b64) return;
      setBusy('Reading the label…');
      try { const r = await readLabel(b64); later(() => setSheet({ mode: 'food', date, food: r || {}, note: r ? 'Read from the label. Check the numbers, then save.' : 'No nutrition label found. Type the values or try again.' })); }
      catch (e) { Alert.alert('Couldn’t read that', e.message); } finally { setBusy(''); }
    },
    scan(date) { setScan({ date }); },
    add(date) { setSheet({ mode: 'add', date }); },
  };

  async function onCode(code) {
    const date = scan.date; setScan(null);
    const hit = DB.lib.find(x => x.bc && libKey(x.bc) === libKey(code));
    if (hit) return later(() => setSheet({ mode: 'food', date, food: hit, note: 'From your saved foods.' }));
    setBusy('Looking up barcode…');
    let off = null; try { off = await lookupBarcode(code); } catch (e) { /* offline */ }
    setBusy('');
    later(() => setSheet(off
      ? { mode: 'food', date, food: off, note: 'Found in Open Food Facts (community data). Check it against the label before saving.' }
      : { mode: 'food', date, food: { bc: code }, note: `Barcode ${code} wasn’t found. Snap the label or type the values; it’s saved so the next scan is instant.` }));
  }

  return (
    <Ctx.Provider value={api}>
      {children}
      <Scanner visible={!!scan} onClose={() => setScan(null)} onCode={onCode} />
      {sheet?.mode === 'food' && <FoodSheet sheet={sheet} close={() => setSheet(null)} />}
      {sheet?.mode === 'meal' && <MealSheet sheet={sheet} close={() => setSheet(null)} />}
      {sheet?.mode === 'add' && <AddSheet sheet={sheet} close={() => setSheet(null)} />}
      {busy ? <View style={st.busy}><View style={st.busyBox}><ActivityIndicator color={C.acc} /><T>{busy}</T></View></View> : null}
    </Ctx.Provider>
  );
}

function Scanner({ visible, onClose, onCode }) {
  const [perm, request] = useCameraPermissions();
  const done = useRef(false);
  useEffect(() => { if (visible) { done.current = false; if (perm && !perm.granted && perm.canAskAgain) request(); } }, [visible]);
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        {perm?.granted ? (
          <CameraView style={{ flex: 1 }} facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
            onBarcodeScanned={({ data }) => { if (done.current || !data) return; done.current = true; onCode(String(data)); }} />
        ) : (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 30 }}>
            <T style={{ textAlign: 'center' }}>FORGE needs camera access to scan barcodes.</T>
            <Btn title="Allow camera" kind="go" onPress={request} />
          </View>
        )}
        <View pointerEvents="none" style={st.frameWrap}><View style={st.frame} /><Text style={st.frameT}>Center the barcode in the frame</Text></View>
        <SafeAreaView style={{ position: 'absolute', top: 0, left: 0, right: 0 }}>
          <Row style={{ padding: 16, justifyContent: 'flex-end' }}><Btn title="Cancel" kind="dark" small onPress={onClose} /></Row>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

function MealPicker({ value, onChange }) { return <Seg options={MEALS.map(m => [m, m === 'Breakfast' ? 'Bkfst' : m])} value={value} onChange={onChange} />; }

function FoodSheet({ sheet, close }) {
  const f0 = sheet.food || {};
  const [v, setV] = useState({ name: f0.name || '', brand: f0.brand || '', bc: f0.bc || '', sd: f0.sd || '', sg: f0.sg ? String(r1(f0.sg)) : '', k: f0.k != null ? String(r1(f0.k)) : '', p: f0.p != null ? String(r1(f0.p)) : '', c: f0.c != null ? String(r1(f0.c)) : '', f: f0.f != null ? String(r1(f0.f)) : '', n: '1' });
  const [meal, setMeal] = useState(mealNow());
  const [note, setNote] = useState(sheet.note || '');
  const [reading, setReading] = useState(false);
  const set = k => t => setV(o => ({ ...o, [k]: t }));
  const n = +v.n || 1, per = { k: +v.k || 0, p: +v.p || 0, c: +v.c || 0, f: +v.f || 0 };
  async function snapLabel() {
    if (!hasAI()) return Alert.alert('Claude API key needed', 'Add your API key in Profile → Settings.');
    const b64 = await pickPhoto(); if (!b64) return;
    setReading(true); setNote('Claude is reading the label…');
    try { const r = await readLabel(b64);
      if (!r) setNote('No nutrition label found. Try again straight-on with good light.');
      else { setV(o => ({ ...o, name: r.name || o.name, brand: r.brand || o.brand, sd: r.sd, sg: r.sg ? String(r.sg) : '', k: String(r.k), p: String(r.p), c: String(r.c), f: String(r.f) })); setNote('Read from the label. Check the numbers, then save.'); } }
    catch (e) { setNote(e.message); } finally { setReading(false); }
  }
  function log(saveIt) {
    const name = v.name.trim() || 'Food';
    if (saveIt) {
      const item = { id: f0.id || uid(), name, brand: v.brand.trim(), bc: v.bc.replace(/\D/g, ''), sd: v.sd.trim(), sg: +v.sg || 0, ...per };
      DB.lib = [item, ...DB.lib.filter(x => x.id !== item.id && !(item.bc && libKey(x.bc) === libKey(item.bc)) && x.name.toLowerCase() !== name.toLowerCase())].slice(0, 400);
    }
    logEntry(sheet.date, { meal, name: n !== 1 ? `${name} ×${n}` : name, g: (+v.sg || 0) * n, k: per.k * n, p: per.p * n, c: per.c * n, f: per.f * n });
    close();
  }
  return (
    <Sheet visible onClose={close} title={v.name || 'New food'}>
      {note ? <Mute>{note}</Mute> : null}
      <Btn title={reading ? 'Reading…' : 'Snap the Nutrition Facts label'} kind="dark" onPress={snapLabel} disabled={reading} />
      <Row><Field label="Name" value={v.name} onChangeText={set('name')} /><Field label="Brand" value={v.brand} onChangeText={set('brand')} /></Row>
      <Row><Field label="Serving" placeholder="e.g. 1 bar" value={v.sd} onChangeText={set('sd')} /><Field label="Serving (g)" keyboardType="decimal-pad" value={v.sg} onChangeText={set('sg')} /><Field label="Barcode" keyboardType="number-pad" value={v.bc} onChangeText={set('bc')} /></Row>
      <Row><Field label="kcal / serving" keyboardType="decimal-pad" value={v.k} onChangeText={set('k')} /><Field label="Protein g" keyboardType="decimal-pad" value={v.p} onChangeText={set('p')} /></Row>
      <Row><Field label="Carbs g" keyboardType="decimal-pad" value={v.c} onChangeText={set('c')} /><Field label="Fat g" keyboardType="decimal-pad" value={v.f} onChangeText={set('f')} /></Row>
      <Field label="Servings eaten" keyboardType="decimal-pad" value={v.n} onChangeText={set('n')} />
      <MealPicker value={meal} onChange={setMeal} />
      <Card><MacroLine x={{ k: per.k * n, p: per.p * n, c: per.c * n, f: per.f * n }} style={{ fontSize: 15 }} /></Card>
      <Btn title="Save to my foods & log" kind="go" onPress={() => log(true)} />
      <Btn title="Log once" onPress={() => log(false)} />
    </Sheet>
  );
}

function MealSheet({ sheet, close }) {
  const e = sheet.est, s0 = sum(e.items);
  const [v, setV] = useState({ name: sheet.name, k: String(r0(s0.k)), p: String(r0(s0.p)), c: String(r0(s0.c)), f: String(r0(s0.f)) });
  const [meal, setMeal] = useState(mealNow());
  const set = k => t => setV(o => ({ ...o, [k]: t }));
  return (
    <Sheet visible onClose={close} title={e.name}>
      <Card>
        {e.items.map((x, i) => (
          <Row key={i} style={{ justifyContent: 'space-between' }}><T style={{ flex: 1 }}>{x.food}</T><Mute>{r0(x.g)} g · {r0(x.k)} kcal</Mute></Row>
        ))}
      </Card>
      {e.note ? <Mute>Check: {e.note}</Mute> : null}
      <Field label="Name" value={v.name} onChangeText={set('name')} />
      <Row><Field label="kcal" keyboardType="decimal-pad" value={v.k} onChangeText={set('k')} /><Field label="Protein g" keyboardType="decimal-pad" value={v.p} onChangeText={set('p')} /></Row>
      <Row><Field label="Carbs g" keyboardType="decimal-pad" value={v.c} onChangeText={set('c')} /><Field label="Fat g" keyboardType="decimal-pad" value={v.f} onChangeText={set('f')} /></Row>
      <MealPicker value={meal} onChange={setMeal} />
      <Mute style={{ fontSize: 12 }}>Photo and description estimates can be off by 20% or more, especially oils and sauces. Adjust anything you know better.</Mute>
      <Btn title="Log it" kind="go" onPress={() => { logEntry(sheet.date, { meal, name: v.name || e.name, g: 0, k: +v.k || 0, p: +v.p || 0, c: +v.c || 0, f: +v.f || 0 }); close(); }} />
    </Sheet>
  );
}

function AddSheet({ sheet, close }) {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(null); // {type:'lib'|'db', item}
  const [amt, setAmt] = useState('');
  const [meal, setMeal] = useState(mealNow());
  const [custom, setCustom] = useState({ k: '', p: '', c: '', f: '' });
  const ql = q.trim().toLowerCase();
  const results = ql ? [...DB.lib.filter(x => x.name.toLowerCase().includes(ql)).map(x => ({ type: 'lib', item: x })), ...FOODS.filter(f => f.n.toLowerCase().includes(ql)).map(f => ({ type: 'db', item: f }))].slice(0, 20) : DB.lib.slice(0, 8).map(x => ({ type: 'lib', item: x }));
  let macros = null;
  if (sel) {
    const a = +amt || 0, it = sel.item;
    if (sel.type === 'db') { const m = a / 100; macros = { k: it.k * m, p: it.p * m, c: it.c * m, f: it.f * m }; }
    else { const m = it.sg ? a / it.sg : a; macros = { k: it.k * m, p: it.p * m, c: it.c * m, f: it.f * m }; }
  }
  const unit = sel && sel.type === 'lib' && !sel.item.sg ? 'Servings' : 'Grams';
  return (
    <Sheet visible onClose={close} title="Add food">
      <Field placeholder="Search foods" value={q} onChangeText={t => { setQ(t); setSel(null); }} autoFocus />
      {!sel && results.map((r, i) => (
        <Pressable key={i} onPress={() => { setSel(r); setAmt(String(r.type === 'lib' ? r.item.sg || 1 : 100)); }} style={st.res}>
          <T>{r.type === 'lib' ? r.item.name : r.item.n}</T>
          <Mute style={{ fontSize: 12 }}>{r.type === 'lib' ? `${r0(r.item.k)} kcal per ${r.item.sd || 'serving'} · saved` : `${r.item.k} kcal per 100 g`}</Mute>
        </Pressable>
      ))}
      {!sel && !results.length && <Mute>No match. Enter it as a custom food below, or scan its barcode.</Mute>}
      {sel && (<>
        <H3>{sel.type === 'lib' ? sel.item.name : sel.item.n}</H3>
        <Field label={unit} keyboardType="decimal-pad" value={amt} onChangeText={setAmt} />
        <MacroLine x={macros} style={{ fontSize: 15 }} />
        <MealPicker value={meal} onChange={setMeal} />
        <Btn title="Add to log" kind="go" onPress={() => { logEntry(sheet.date, { meal, name: sel.type === 'lib' ? sel.item.name : sel.item.n, g: unit === 'Grams' ? +amt || 0 : 0, ...macros }); close(); }} />
        <Btn title="Back to search" kind="ghost" onPress={() => setSel(null)} />
      </>)}
      {!sel && (<Card>
        <H3>Custom food</H3>
        <Row><Field label="kcal" keyboardType="decimal-pad" value={custom.k} onChangeText={t => setCustom(o => ({ ...o, k: t }))} /><Field label="Protein g" keyboardType="decimal-pad" value={custom.p} onChangeText={t => setCustom(o => ({ ...o, p: t }))} /></Row>
        <Row><Field label="Carbs g" keyboardType="decimal-pad" value={custom.c} onChangeText={t => setCustom(o => ({ ...o, c: t }))} /><Field label="Fat g" keyboardType="decimal-pad" value={custom.f} onChangeText={t => setCustom(o => ({ ...o, f: t }))} /></Row>
        <MealPicker value={meal} onChange={setMeal} />
        <Btn title="Log custom food" onPress={() => { logEntry(sheet.date, { meal, name: q.trim() || 'Custom food', g: 0, k: +custom.k || 0, p: +custom.p || 0, c: +custom.c || 0, f: +custom.f || 0 }); close(); }} />
      </Card>)}
    </Sheet>
  );
}

const st = StyleSheet.create({
  busy: { ...StyleSheet.absoluteFillObject, backgroundColor: '#0008', alignItems: 'center', justifyContent: 'center' },
  busyBox: { backgroundColor: C.card, padding: 22, borderRadius: 18, alignItems: 'center', gap: 10, minWidth: 200 },
  frameWrap: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', gap: 16 },
  frame: { width: 270, height: 170, borderRadius: 18, borderWidth: 3, borderColor: C.acc },
  frameT: { color: '#fff', fontSize: 15, fontWeight: '600' },
  res: { paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: C.line },
});
