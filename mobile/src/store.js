// App state: one object kept in memory and saved to the phone with AsyncStorage.
import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const DEF_PROFILE = {
  units: 'imp', sex: 'm', age: 30, wKg: 80, hCm: 178, act: 1.55, goal: 0, meals: 4, diet: 'any', notes: '',
  custom: false, ct: null, bw: [], set: false, trainDays: [0, 1, 3, 4], trainTime: '17:30', wake: '06:30',
  cook: 'mod', cycle: true, prefs: {}, prefsDone: false,
};

export const DB = {
  profile: { ...DEF_PROFILE },
  days: {},      // 'YYYY-MM-DD' -> { foods: [], water: ml, rec: {sleep,q,sore,stress,energy} }
  weeks: {},     // monday 'YYYY-MM-DD' -> { days: {date: plan}, got: {}, seed }
  workouts: [],  // { id, date, name, unit, ex: [{ name, sets: [{ w, r }] }] }
  lib: [],       // saved foods: { id, name, brand, bc, sd, sg, k, p, c, f }
  chat: [],      // coach messages
  settings: { apiKey: '', model: 'claude-sonnet-5-5' },
};

const KEY = 'forge:v1';
const listeners = new Set();
let ready = false;

export function emit() { listeners.forEach(f => f()); }

export async function load() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) {
      const v = JSON.parse(raw);
      Object.assign(DB, v);
      DB.profile = { ...DEF_PROFILE, ...(v.profile || {}), prefs: { ...((v.profile || {}).prefs || {}) } };
      DB.settings = { apiKey: '', model: 'claude-sonnet-5-5', ...(v.settings || {}) };
    }
  } catch (e) { console.warn('load failed', e); }
  ready = true;
  emit();
}

let timer;
// Call after any change: re-renders the app, then writes to storage shortly after.
export function save() {
  emit();
  clearTimeout(timer);
  timer = setTimeout(() => { AsyncStorage.setItem(KEY, JSON.stringify(DB)).catch(e => console.warn('save failed', e)); }, 250);
}

export function useDB() {
  const [, setTick] = useState(0);
  useEffect(() => { const f = () => setTick(t => t + 1); listeners.add(f); return () => listeners.delete(f); }, []);
  return DB;
}
export const isReady = () => ready;
