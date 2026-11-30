import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Chip, NeonButton, Txt } from '../components/ui';
import { submitEvent } from '../lib/api';
import { isLive } from '../lib/supabase';
import { colors, fonts, radius } from '../lib/theme';
import { GENRES } from '../lib/types';

/** Parse "25-12-2026 23:00" (dd-mm-yyyy hh:mm) to ISO. */
function parseNl(s: string): string | null {
  const m = s.trim().match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})(?:\s+(\d{1,2})[:.](\d{2}))?$/);
  if (!m) return null;
  const d = new Date(+m[3], +m[2] - 1, +m[1], m[4] ? +m[4] : 22, m[5] ? +m[5] : 0);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

export default function Submit() {
  const [f, setF] = useState({ title: '', date: '', venue: '', city: '', lineup: '', ticket: '', presale: '', image: '', extra: '', organizer: '', email: '', description: '' });
  const [genres, setGenres] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const say = (t: string, m: string) => (Platform.OS === 'web' ? window.alert(`${t}\n${m}`) : Alert.alert(t, m));

  async function send() {
    const starts = parseNl(f.date);
    const presale = f.presale ? parseNl(f.presale) : undefined;
    const missing = [!f.title && 'name', !starts && 'date (dd-mm-yyyy hh:mm)', !f.venue && 'venue', !f.city && 'city', !genres.length && 'genre', !f.email.includes('@') && 'email'].filter(Boolean);
    if (missing.length) return say('Almost there', `Missing or invalid: ${missing.join(', ')}.`);
    if (f.presale && !presale) return say('Invalid presale date', 'Use dd-mm-yyyy hh:mm, for example 12-12-2026 19:00.');
    setBusy(true);
    try {
      await submitEvent({
        title: f.title.trim(), starts_at: starts!, venue: f.venue.trim(), city: f.city.trim(), genres,
        lineup: f.lineup.split(',').map((s) => s.trim()).filter(Boolean),
        ticket_url: f.ticket || undefined, presale_at: presale ?? undefined, image_url: f.image || undefined,
        images: f.extra.split(/[\s,]+/).map((s) => s.trim()).filter((s) => s.startsWith('http')),
        organizer: f.organizer || undefined, contact_email: f.email.trim(), description: f.description || undefined,
      });
      say('Submission received 🎉', isLive ? 'We\'ll check your rave and then put it live.' : 'Demo mode: nothing was sent.');
      router.back();
    } catch (e) {
      say('Sending failed', e instanceof Error ? e.message : 'Please try again later.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <Txt color={colors.muted} style={{ lineHeight: 21, marginBottom: 18 }}>
          Organising a rave? Submit it here. Your flyer must be your own (or you have permission), because we show it in the app.
        </Txt>
        <Field label="Rave name *" value={f.title} onChange={set('title')} placeholder="NEON BUNKER" />
        <Field label="Date and start time *" value={f.date} onChange={set('date')} placeholder="20-12-2026 23:00" />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Field label="Venue *" value={f.venue} onChange={set('venue')} placeholder="Club / site" /></View>
          <View style={{ flex: 1 }}><Field label="City *" value={f.city} onChange={set('city')} placeholder="Amsterdam" /></View>
        </View>
        <Txt weight="medium" size={13} color={colors.muted} style={{ marginBottom: 8 }}>Genres *</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
          {GENRES.map((g) => (
            <Chip key={g} label={g} genre={g} active={genres.includes(g)} onPress={() => setGenres(genres.includes(g) ? genres.filter((x) => x !== g) : [...genres, g])} />
          ))}
        </View>
        <Field label="Line-up (comma-separated)" value={f.lineup} onChange={set('lineup')} placeholder="DJ A, DJ B, DJ C" />
        <Field label="Ticket link" value={f.ticket} onChange={set('ticket')} placeholder="https://…" url />
        <Field label="Presale opens at" value={f.presale} onChange={set('presale')} placeholder="12-12-2026 19:00" />
        <Field label="Flyer link (image)" value={f.image} onChange={set('image')} placeholder="https://…/flyer.jpg" url />
        <Field label="Extra photos (links, comma-separated)" value={f.extra} onChange={set('extra')} placeholder="https://…/photo1.jpg, https://…/photo2.jpg" url />
        <Field label="Organiser" value={f.organizer} onChange={set('organizer')} placeholder="Collective name" />
        <Field label="Your email *" value={f.email} onChange={set('email')} placeholder="you@example.com" email />
        <Field label="Description" value={f.description} onChange={set('description')} placeholder="What makes this rave special?" multiline />
        <NeonButton label={busy ? 'Sending…' : 'Submit'} icon="send" disabled={busy} onPress={send} style={{ marginTop: 8 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({ label, value, onChange, placeholder, multiline, url, email }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; multiline?: boolean; url?: boolean; email?: boolean;
}) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Txt weight="medium" size={13} color={colors.muted} style={{ marginBottom: 6 }}>{label}</Txt>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.dim}
        multiline={multiline}
        autoCapitalize={url || email ? 'none' : 'sentences'}
        keyboardType={email ? 'email-address' : url ? 'url' : 'default'}
        style={[styles.input, multiline && { height: 100, paddingTop: 12, textAlignVertical: 'top' }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  input: { height: 50, borderRadius: radius.sm, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, color: colors.text, fontFamily: fonts.regular, fontSize: 15 },
});
