import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router/tabs';
import type { ComponentProps } from 'react';
import { useAccent } from '../../lib/accent';
import { colors, fonts } from '../../lib/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];
const icon = (on: IconName, off: IconName) =>
  ({ color, focused }: { color: import("react-native").ColorValue; focused: boolean }) => <Ionicons name={focused ? on : off} size={24} color={typeof color === "number" ? undefined : (color ?? undefined)} />;

export default function TabLayout() {
  const accent = useAccent();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: accent.a,
        tabBarInactiveTintColor: colors.dim,
        sceneStyle: { backgroundColor: accent.bg },
        tabBarStyle: { backgroundColor: accent.bg, borderTopColor: colors.border, height: 72, paddingTop: 6, paddingBottom: 10 },
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 11 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Nearby', tabBarIcon: icon('location', 'location-outline') }} />
      <Tabs.Screen name="map" options={{ title: 'Map', tabBarIcon: icon('map', 'map-outline') }} />
    </Tabs>
  );
}
