import { useEffect } from 'react';
import { Platform } from 'react-native';
import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { EntraGate } from '../auth/EntraGate';
import { NotificationBridge } from '../notifications/NotificationBridge';
import { colors } from '../theme';

export default function RootLayout() {
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const body = (globalThis as { document?: { body?: { style: { backgroundColor: string } } } })
      .document?.body;
    if (body) body.style.backgroundColor = colors.bg;
  }, []);

  return (
    <EntraGate>
      <StatusBar style="light" />
      <NotificationBridge />
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.text,
          tabBarInactiveTintColor: colors.muted,
          sceneStyle: {
            flex: 1,
            width: '100%',
            backgroundColor: colors.bg,
          },
          tabBarStyle: {
            backgroundColor: colors.bg,
            borderTopColor: colors.line,
          },
          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: '600',
          },
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Cameras' }} />
        <Tabs.Screen name="events" options={{ title: 'Events' }} />
        <Tabs.Screen name="today" options={{ title: 'Today' }} />
        <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
      </Tabs>
    </EntraGate>
  );
}
