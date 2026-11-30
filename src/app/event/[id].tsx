import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Linking from 'expo-linking';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { AccentGlow } from '../../components/AccentGlow';
import { Flyer } from '../../components/Flyer';
import { FlyerViewer } from '../../components/FlyerViewer';
import { Empty, GenreTag, NeonButton, tap, Txt } from '../../components/ui';
import { countdown, fetchEvent, fmtLong, fmtPrice, fmtTime, galleryOf, presaleState } from '../../lib/api';
import { alertsSupported } from '../../lib/notifications';
import { AccentProvider, useAccent } from '../../lib/accent';
import { useApp } from '../../lib/store';
import { accentFor, colors, radius, type Accent } from '../../lib/theme';
import type { RaveEvent } from '../../lib/types';

const SOURCE_LABEL: Record<RaveEvent['source'], string> = {
  ticketmaster: 'Ticketmaster',
  website: 'organiser/club website',
  organizer: 'submitted by organiser',
  admin: 'RAVEDAR editors',
  demo: 'sample (demo)',
};

export default function EventScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { events } = useApp();
  const [event, setEvent] = useState<RaveEvent | null | undefined>(() => events.find((e) => e.id === id));

  useEffect(() => {
    if (!event && id) fetchEvent(id).then(setEvent).catch(() => setEvent(null));
  }, [id, event]);

  if (event === undefined) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  if (event === null) return <Empty icon="alert-circle-outline" title="Rave not found" body="It may be over or removed." />;

  // The whole page takes the colour of this type of rave
  const accent = accentFor(event.genres[0]);
  return (
    <AccentProvider value={accent}>
      <EventView event={event} accent={accent} insetsBottom={insets.bottom} />
    </AccentProvider>
  );
}

function EventView({ event, accent, insetsBottom }: { event: RaveEvent; accent: Accent; insetsBottom: number }) {
  const { favorites, toggleFavorite, alerts, toggleAlert } = useApp();
  const [viewer, setViewer] = useState<number | null>(null);
  const gallery = galleryOf(event);

  const fav = favorites.has(event.id);
  const presale = presaleState(event);
  const alertOn = !!alerts[event.id];
  const say = (t: string, m: string) => (Platform.OS === 'web' ? window.alert(`${t}\n${m}`) : Alert.alert(t, m));

  const onAlert = async () => {
    if (!alertsSupported) return say('App only', 'Presale notifications work on iPhone and Android.');
    const r = await toggleAlert(event);
    if (r === 'on') say('Alert is on 🔔', 'You\'ll get a notification 15 minutes before the presale and when it opens.');
    if (r === 'denied') say('Notifications are off', 'Turn on notifications for RAVEDAR in your settings.');
  };

  const openMaps = () => {
    const q = encodeURIComponent(`${event.venue}, ${event.city}`);
    const url = event.lat != null
      ? Platform.select({ ios: `maps://?q=${q}&ll=${event.lat},${event.lng}`, android: `geo:${event.lat},${event.lng}?q=${q}`, default: `https://maps.google.com/?q=${q}` })!
      : `https://maps.google.com/?q=${q}`;
    Linking.openURL(url);
  };

  return (
    <View style={{ flex: 1, backgroundColor: accent.bg }}>
      <AccentGlow height={700} />
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }}>
        <Pressable onPress={() => gallery.length && setViewer(0)} disabled={!gallery.length} accessibilityLabel="View flyer">
          <Flyer event={event} big bare={!gallery.length} fit="contain" style={{ height: 460, width: '100%' }} />
          <LinearGradient pointerEvents="none" colors={['#00000088', 'transparent', 'transparent', accent.bg]} locations={[0, 0.25, 0.75, 1]} style={StyleSheet.absoluteFill} />
          {gallery.length > 0 && (
            <View style={styles.zoom}>
              <Ionicons name="expand" size={14} color={colors.text} />
              <Txt weight="medium" size={12}>{gallery.length > 1 ? `${gallery.length} photos` : 'View flyer'}</Txt>
            </View>
          )}
        </Pressable>

        <View style={styles.content}>
          <View style={styles.tags}>{event.genres.map((g) => <GenreTag key={g} genre={g} />)}</View>
          <Txt weight="bold" size={34} style={{ letterSpacing: -1, marginTop: 10 }}>{event.title}</Txt>
          {event.organizer && <Txt color={colors.muted} style={{ marginTop: 2 }}>by {event.organizer}</Txt>}

          <View style={styles.infoCard}>
            <Info icon="calendar-outline" label={fmtLong(event.starts_at)} sub={`${fmtTime(event.starts_at)}${event.ends_at ? ` – ${fmtTime(event.ends_at)}` : ''}`} />
            <View style={styles.divider} />
            <Pressable onPress={openMaps}>
              <Info icon="location-outline" label={event.venue} sub={`${event.city} · open in maps`} />
            </Pressable>
            {(event.price_from != null || event.min_age) && (
              <>
                <View style={styles.divider} />
                <Info icon="ticket-outline" label={fmtPrice(event.price_from) ?? 'Price unknown'} sub={event.min_age ? `${event.min_age}+ · bring your ID` : undefined} />
              </>
            )}
          </View>

          {presale !== 'none' && (
            <LinearGradient colors={[colors.lime + '26', colors.cyan + '14']} style={styles.presale}>
              <View style={{ flex: 1 }}>
                <Txt weight="bold" size={13} color={colors.lime} style={{ letterSpacing: 1 }}>
                  {presale === 'soon' ? `PRESALE OPENS IN ${countdown(event.presale_at!).toUpperCase()}` : 'PRESALE IS OPEN'}
                </Txt>
                <Txt size={13} color={colors.muted} style={{ marginTop: 2 }}>
                  {fmtLong(event.presale_at!)} at {fmtTime(event.presale_at!)}
                </Txt>
              </View>
              {presale === 'soon' && (
                <Pressable onPress={onAlert} style={[styles.bell, alertOn && { backgroundColor: colors.lime }]} accessibilityLabel="Presale alert">
                  <Ionicons name={alertOn ? 'notifications' : 'notifications-outline'} size={20} color={alertOn ? colors.bg : colors.lime} />
                </Pressable>
              )}
            </LinearGradient>
          )}

          {gallery.length > 1 && (
            <>
              <Txt weight="bold" size={20} style={styles.h}>Photos & flyers</Txt>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                {gallery.map((uri, i) => (
                  <Pressable key={uri} onPress={() => setViewer(i)} style={[styles.thumb, { borderColor: i === 0 ? accent.a : colors.border }]}>
                    <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
                  </Pressable>
                ))}
              </ScrollView>
            </>
          )}

          {event.lineup.length > 0 && (
            <>
              <Txt weight="bold" size={20} style={styles.h}>Line-up</Txt>
              <View style={styles.lineup}>
                {event.lineup.map((a, i) => (
                  <View key={a} style={[styles.artist, i === 0 && { borderColor: accent.a, backgroundColor: accent.a + '1A' }]}>
                    <Txt weight={i === 0 ? 'bold' : 'medium'} size={i === 0 ? 16 : 14}>{a}</Txt>
                  </View>
                ))}
              </View>
            </>
          )}

          {event.description && (
            <>
              <Txt weight="bold" size={20} style={styles.h}>About this rave</Txt>
              <Txt color={colors.muted} style={{ lineHeight: 22 }}>{event.description}</Txt>
            </>
          )}

          <Txt size={12} color={colors.dim} style={{ marginTop: 24 }}>
            Source: {SOURCE_LABEL[event.source]}
            {event.source_url ? '  ·  ' : ''}
            {event.source_url && <Txt size={12} color={colors.cyan} onPress={() => Linking.openURL(event.source_url!)}>view original</Txt>}
          </Txt>
        </View>
      </ScrollView>

      <View style={[styles.bar, { paddingBottom: insetsBottom + 12, backgroundColor: accent.bg + 'F2' }]}>
        <Pressable onPress={() => { tap(); toggleFavorite(event.id); }} style={styles.iconBtn} accessibilityLabel="Favourite">
          <Ionicons name={fav ? 'heart' : 'heart-outline'} size={24} color={fav ? accent.a : colors.text} />
        </Pressable>
        <Pressable
          onPress={() => Share.share({ message: `${event.title} · ${fmtLong(event.starts_at)} · ${event.venue}, ${event.city}${event.ticket_url ? `\n${event.ticket_url}` : ''}` })}
          style={styles.iconBtn}
          accessibilityLabel="Share"
        >
          <Ionicons name="share-outline" size={22} color={colors.text} />
        </Pressable>
        <NeonButton
          style={{ flex: 1 }}
          icon="ticket"
          label={presale === 'soon' ? (alertOn ? 'Alert is on' : 'Set presale alert') : event.ticket_url ? 'Tickets' : 'No tickets online'}
          disabled={presale !== 'soon' && !event.ticket_url}
          onPress={() => (presale === 'soon' ? onAlert() : event.ticket_url && Linking.openURL(event.presale_url ?? event.ticket_url))}
        />
      </View>
      {viewer !== null && <FlyerViewer images={gallery} start={viewer} title={event.title} onClose={() => setViewer(null)} />}
    </View>
  );
}

function Info({ icon, label, sub }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; sub?: string }) {
  const { a } = useAccent();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={[styles.infoIcon, { backgroundColor: a + '1A' }]}><Ionicons name={icon} size={18} color={a} /></View>
      <View style={{ flex: 1 }}>
        <Txt weight="medium" size={15}>{label.charAt(0).toUpperCase() + label.slice(1)}</Txt>
        {sub && <Txt size={13} color={colors.muted}>{sub}</Txt>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, marginTop: -30 },
  tags: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  infoCard: { marginTop: 20, padding: 16, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: 14 },
  infoIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  divider: { height: 1, backgroundColor: colors.border },
  presale: { marginTop: 14, padding: 16, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.lime + '44', flexDirection: 'row', alignItems: 'center', gap: 12 },
  bell: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.lime, alignItems: 'center', justifyContent: 'center' },
  h: { marginTop: 28, marginBottom: 12 },
  lineup: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  artist: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.sm, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  zoom: { position: 'absolute', right: 16, bottom: 46, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: '#000000AA', borderWidth: 1, borderColor: '#FFFFFF33' },
  thumb: { width: 110, height: 140, borderRadius: radius.sm, overflow: 'hidden', borderWidth: 2, backgroundColor: colors.surface },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingTop: 12, backgroundColor: colors.bg + 'F2', borderTopWidth: 1, borderTopColor: colors.border },
  iconBtn: { width: 52, height: 52, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
});
