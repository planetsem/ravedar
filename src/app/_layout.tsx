import {
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_700Bold,
  useFonts,
} from '@expo-google-fonts/space-grotesk';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { AccentProvider } from '../lib/accent';
import { AppProvider, useApp } from '../lib/store';
import { colors, fonts } from '../lib/theme';

/** Whole app in the colour of the selected type of rave. */
function ThemedApp() {
  const { accent } = useApp();
  const theme = {
    ...DarkTheme,
    colors: { ...DarkTheme.colors, background: accent.bg, card: accent.bg, text: colors.text, border: colors.border, primary: accent.a },
  };
  return (
    <ThemeProvider value={theme}>
      <AccentProvider value={accent}>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: accent.bg },
            headerTintColor: colors.text,
            headerTitleStyle: { fontFamily: fonts.bold },
            contentStyle: { backgroundColor: accent.bg },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="event/[id]" options={{ headerTransparent: true, headerStyle: { backgroundColor: 'transparent' }, title: '', headerBackTitle: 'Back' }} />
          <Stack.Screen name="submit" options={{ presentation: 'modal', title: 'Submit a rave' }} />
        </Stack>
      </AccentProvider>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts({ SpaceGrotesk_400Regular, SpaceGrotesk_500Medium, SpaceGrotesk_700Bold });

  // Tap on a presale notification → open that rave
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      const id = r.notification.request.content.data?.eventId;
      if (typeof id === 'string') router.push(`/event/${id}`);
    });
    return () => sub.remove();
  }, []);

  if (!loaded) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;

  return (
    <AppProvider>
      <ThemedApp />
    </AppProvider>
  );
}
