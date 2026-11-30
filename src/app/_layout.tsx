import {
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_700Bold,
  useFonts,
} from '@expo-google-fonts/space-grotesk';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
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
          <Stack.Screen name="event/[id]" options={{ headerTransparent: true, headerStyle: { backgroundColor: 'transparent' }, title: '' }} />
        </Stack>
      </AccentProvider>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts({ SpaceGrotesk_400Regular, SpaceGrotesk_500Medium, SpaceGrotesk_700Bold });
  if (!loaded) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  return (
    <AppProvider>
      <ThemedApp />
    </AppProvider>
  );
}
