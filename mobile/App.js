import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, ActivityIndicator, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { load, useDB, isReady } from './src/store';
import { C } from './src/ui';
import { Nav } from './src/frame';
import { ToolsProvider } from './src/tools';
import Today from './src/screens/Today';
import Plan from './src/screens/Plan';
import EatOut from './src/screens/EatOut';
import Train from './src/screens/Train';
import Recover from './src/screens/Recover';
import Coach from './src/screens/Coach';
import Profile from './src/screens/Profile';

const TABS = [
  ['today', 'Today', 'ellipse-outline', Today],
  ['plan', 'Plan', 'calendar-outline', Plan],
  ['eat', 'Eat out', 'restaurant-outline', EatOut],
  ['train', 'Train', 'barbell-outline', Train],
  ['recover', 'Recover', 'pulse-outline', Recover],
  ['coach', 'Coach', 'chatbubble-outline', Coach],
];

export default function App() {
  useDB();
  const [tab, setTab] = useState('today');
  useEffect(() => { load(); }, []);
  if (!isReady()) return <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={C.acc} /></View>;
  const Screen = tab === 'profile' ? Profile : TABS.find(t => t[0] === tab)[3];
  return (
    <Nav.Provider value={{ tab, go: setTab }}>
      <ToolsProvider>
        <StatusBar barStyle="light-content" />
        <View style={{ flex: 1, backgroundColor: C.bg }}>
          <View style={{ flex: 1 }}><Screen key={tab} /></View>
          <View style={{ flexDirection: 'row', backgroundColor: '#000', borderTopWidth: 1, borderColor: '#24272b', paddingTop: 6, paddingBottom: 26 }}>
            {TABS.map(([id, label, icon]) => { const on = tab === id;
              return (
                <Pressable key={id} onPress={() => setTab(id)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={{ flex: 1, alignItems: 'center', gap: 2, paddingVertical: 4 }}>
                  <Ionicons name={on ? icon.replace('-outline', '') : icon} size={22} color={on ? C.acc : C.mute} />
                  <Text style={{ color: on ? C.acc : C.mute, fontSize: 10.5, fontWeight: '700' }}>{label}</Text>
                </Pressable>); })}
          </View>
        </View>
      </ToolsProvider>
    </Nav.Provider>
  );
}
