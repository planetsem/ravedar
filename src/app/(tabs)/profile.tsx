import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AccentGlow } from '../../components/AccentGlow';
import { Chip, NeonButton, Txt } from '../../components/ui';
import { useAccent } from '../../lib/accent';
import { useApp } from '../../lib/store';
import { isLive, supabase } from '../../lib/supabase';
import { colors, fonts, radius } from '../../lib/theme';
import { GENRES } from '../../lib/types';

export default function Profile() {
  const insets = useSafeAreaInsets();
  const { session, followedGenres, setFollowedGenres, favorites, alerts } = useApp();
  const accent = useAccent();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<'login' | 'signup'>('login');

  const notify = (title: string, msg: string) => (Platform.OS === 'web' ? window.alert(`${title}\n${msg}`) : Alert.alert(title, msg));

  async function auth() {
    if (!supabase) return notify('Demo mode', 'Connect Supabase first (see README) to use accounts.');
    if (!email.includes('@') || password.length < 8) return notify('Check your details', 'Enter a valid email address and a password of at least 8 characters.');
    setBusy(true);
    const { error } =
      mode === 'login'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });
    setBusy(false);
    if (error) return notify('That didn\'t work', error.message);
    if (mode === 'signup') notify('Almost done', 'Check your email to confirm your account.');
  }

  const toggle = (g: (typeof GENRES)[number]) =>
    setFollowedGenres(followedGenres.includes(g) ? followedGenres.filter((x) => x !== g) : [...followedGenres, g]);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: accent.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <AccentGlow />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <Txt weight="bold" size={30} style={{ letterSpacing: -1 }}>Profile</Txt>

        <View style={styles.stats}>
          <Stat n={favorites.size} label="favourites" color={accent.a} />
          <Stat n={Object.keys(alerts).length} label="presale alerts" color={colors.lime} />
          <Stat n={followedGenres.length} label="genres" color={colors.cyan} />
        </View>

        <View style={styles.card}>
          {session ? (
            <>
              <Txt weight="bold" size={17}>Signed in</Txt>
              <Txt color={colors.muted} style={{ marginTop: 4 }}>{session.user.email}</Txt>
              <Txt size={13} color={colors.muted} style={{ marginTop: 8 }}>Your favourites are synced across your devices.</Txt>
              <NeonButton label="Sign out" variant="ghost" icon="log-out-outline" style={{ marginTop: 16 }} onPress={() => supabase?.auth.signOut()} />
            </>
          ) : (
            <>
              <Txt weight="bold" size={17}>{mode === 'login' ? 'Sign in' : 'Create account'}</Txt>
              <Txt size={13} color={colors.muted} style={{ marginTop: 4, marginBottom: 14 }}>
                Keep your favourites on all your devices.{!isLive && ' (Works once Supabase is connected.)'}
              </Txt>
              <TextInput style={styles.input} placeholder="Email" placeholderTextColor={colors.dim} autoCapitalize="none" keyboardType="email-address" autoComplete="email" value={email} onChangeText={setEmail} />
              <TextInput style={styles.input} placeholder="Password" placeholderTextColor={colors.dim} secureTextEntry autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChangeText={setPassword} />
              <NeonButton label={busy ? 'One moment…' : mode === 'login' ? 'Sign in' : 'Create account'} disabled={busy} onPress={auth} style={{ marginTop: 6 }} />
              <Txt size={13} color={colors.cyan} style={{ marginTop: 14, textAlign: 'center' }} onPress={() => setMode(mode === 'login' ? 'signup' : 'login')}>
                {mode === 'login' ? 'No account yet? Create one' : 'Already have an account? Sign in'}
              </Txt>
            </>
          )}
        </View>

        <Txt weight="bold" size={20} style={{ marginTop: 28 }}>Genres you follow</Txt>
        <Txt size={13} color={colors.muted} style={{ marginTop: 4 }}>Raves in these genres show up under ‘For you’ in Favourites. Your first genre also sets the app’s colour.</Txt>
        <View style={styles.genres}>
          {GENRES.map((g) => <Chip key={g} label={g} genre={g} active={followedGenres.includes(g)} onPress={() => toggle(g)} />)}
        </View>

        <View style={[styles.card, { marginTop: 28 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="megaphone-outline" size={20} color={accent.a} />
            <Txt weight="bold" size={17}>Organising a rave?</Txt>
          </View>
          <Txt size={13} color={colors.muted} style={{ marginTop: 6, lineHeight: 19 }}>
            Submit your party with flyer, line-up and presale time. After a quick check it goes live in the app.
          </Txt>
          <NeonButton label="Submit a rave" icon="add-circle-outline" style={{ marginTop: 14 }} onPress={() => router.push('/submit')} />
        </View>

        <Txt size={12} color={colors.dim} style={{ marginTop: 28, lineHeight: 18 }}>
          Raves come from organisers themselves, from Ticketmaster and from club and party websites. Every rave shows its source. Something wrong? Report it via the source or the organiser.
        </Txt>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Stat({ n, label, color }: { n: number; label: string; color: string }) {
  return (
    <View style={styles.stat}>
      <Txt weight="bold" size={26} color={color}>{n}</Txt>
      <Txt size={12} color={colors.muted}>{label}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', gap: 10, marginTop: 16, marginBottom: 16 },
  stat: { flex: 1, padding: 14, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  card: { padding: 18, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  input: { height: 50, borderRadius: radius.sm, backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, color: colors.text, fontFamily: fonts.regular, fontSize: 15, marginBottom: 10 },
  genres: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
});
