import React from 'react';
import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { COLORS, FONT } from '../../lib/theme';

function TabIcon({ emoji, focused }: { emoji: string; focused: boolean }) {
  return <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.45 }}>{emoji}</Text>;
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: COLORS.panel, borderTopWidth: 3, borderTopColor: COLORS.saffron, height: 64, paddingBottom: 8 },
        tabBarLabelStyle: { fontFamily: FONT, fontSize: 7 },
        tabBarActiveTintColor: COLORS.saffron,
        tabBarInactiveTintColor: COLORS.textDim,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'PLAY', tabBarIcon: (p) => <TabIcon emoji="⚔️" focused={p.focused} /> }} />
      <Tabs.Screen name="ranks" options={{ title: 'RANKS', tabBarIcon: (p) => <TabIcon emoji="🏆" focused={p.focused} /> }} />
      <Tabs.Screen name="create" options={{ title: 'CREATE', tabBarIcon: (p) => <TabIcon emoji="✏️" focused={p.focused} /> }} />
      <Tabs.Screen name="profile" options={{ title: 'ME', tabBarIcon: (p) => <TabIcon emoji="👳" focused={p.focused} /> }} />
    </Tabs>
  );
}
