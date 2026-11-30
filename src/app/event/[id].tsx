import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import * as Linking from 'expo-linking';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AccentGlow } from '../../components/AccentGlow';
import { Flyer } from '../../components/Flyer';
import { FlyerViewer } from '../../components/FlyerViewer';
import { Empty, GenreTag, NeonButton, Txt } from '../../components/ui';
import { AccentProvider, useAccent } from '../../lib/accent';
import { fmtLong, fmtPrice, fmtTime, galleryOf } from '../../lib/api';
import { distanceKm, fmtDistance } from '../../lib/location';
import { useApp } from '../../lib/store';
import { accentFor, colors, radius } from '../../lib/theme';
import type { RaveEvent } from '../../lib/types';

const SOURCE_LABEL: Record<RaveEvent['source'], string> = {
  ticketmaster: 'Ticketmaster',
  website: 'organiser/club website',
  demo: 'sample (demo)',
};

export default function EventScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { events } = useApp();
  const event = events.find((e) => e.id === decodeURIComponent(id ?? ''));
  if (!event) return <Empty icon="alert-circle-outline" title="Rave not found" body="It may be over or no longer listed." />;

  // The whole page takes the colour of this type of rave
  return (
    <AccentProvider value={accentFor(event.genres[0])}>
      <EventView event={event} />
    </AccentProvider>
  );
}

function EventView({ event }: { event: RaveEvent }) {
  const insets = useSafeAreaInsets();
  const accent = useAccent();
  const { location } = useApp();
  const [viewer, setViewer] = useState<number | null>(null);
  const gallery = galleryOf(event);
  const distance = location && event.lat != null && event.lng != null ? distanceKm(location, { lat: event.lat, lng: event.lng }) : null;
  const place = [event.venue, event.address, event.city].filter(Boolean).join(', ');

  const directions = () => {
    const q = encodeURIComponent(place);
    const url =
      event.lat != null && Platform.OS === 'android'
        ? `geo:${event.lat},${event.lng}?q=${event.lat},${event.lng}(${encodeURIComponent(event.venue)})`
        : `https://www.google.com/maps/search/?api=1&query=${event.lat != null ? `${event.lat},${event.lng}` : q}`;
    Linking.openURL(url);
  };

  return (
    <View style={{ flex: 1, backgroundColor: accent.bg }}>
      <AccentGlow height={700} />
      <ScrollView contentContainerStyle={{ paddingBottom: 130 }}>
        <Pressable onPress={() => gallery.length && setViewer(0)} disabled={!gallery.length} accessibilityLabel="View flyer">
          <Flyer event={event} big bare={!gallery.length} fit="contain" style={{ height: 420, width: '100%' }} />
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
          <Txt weight="bold" size={32} style={{ letterSpacing: -1, marginTop: 10 }}>{event.title}</Txt>
          {event.organizer && <Txt color={colors.muted} style={{ marginTop: 2 }}>by {event.organizer}</Txt>}

          <View style={styles.infoCard}>
            <Info icon="calendar-outline" label={fmtLong(event.starts_at)} sub={`${fmtTime(event.starts_at)}${event.ends_at ? ` – ${fmtTime(event.ends_at)}` : ''}${event.doors_at ? ` · doors ${fmtTime(event.doors_at)}` : ''}`} />
            <View style={styles.divider} />
            <Pressable onPress={directions} accessibilityRole="button" accessibilityLabel="Directions">
              <Info
                icon="location-outline"
                label={event.venue}
                sub={[event.address, event.city, distance != null ? `${fmtDistance(distance)} away` : null].filter(Boolean).join(' · ')}
                right={<Ionicons name="navigate-circle" size={30} color={accent.a} />}
              />
            </Pressable>
            {(event.price_from != null || event.min_age || event.presale_at) && (
              <>
                <View style={styles.divider} />
                <Info
                  icon="ticket-outline"
                  label={fmtPrice(event.price_from) ?? 'Tickets'}
                  sub={[
                    event.min_age ? `${event.min_age}+ · bring your ID` : null,
                    event.presale_at ? `sale starts ${fmtLong(event.presale_at)} ${fmtTime(event.presale_at)}` : null,
                  ].filter(Boolean).join(' · ') || undefined}
                />
              </>
            )}
          </View>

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

          {event.description && (
            <>
              <Txt weight="bold" size={20} style={styles.h}>About this rave</Txt>
              <Txt color={colors.muted} style={{ lineHeight: 22 }}>{event.description}</Txt>
            </>
          )}

          <Txt size={12} color={colors.dim} style={{ marginTop: 24 }}>
            Source: {SOURCE_LABEL[event.source]}
            {event.source_url ? '  ·  ' : ''}
            {event.source_url && <Txt size={12} color={accent.a} onPress={() => Linking.openURL(event.source_url!)}>view original</Txt>}
          </Txt>
        </View>
      </ScrollView>

      <View style={[styles.bar, { paddingBottom: insets.bottom + 12, backgroundColor: accent.bg + 'F2' }]}>
        <Pressable onPress={directions} style={styles.iconBtn} accessibilityLabel="Directions">
          <Ionicons name="navigate-outline" size={22} color={colors.text} />
        </Pressable>
        <Pressable
          onPress={() => Share.share({ message: `${event.title} · ${fmtLong(event.starts_at)} ${fmtTime(event.starts_at)} · ${event.venue}, ${event.city}${event.ticket_url ? `\n${event.ticket_url}` : ''}` })}
          style={styles.iconBtn}
          accessibilityLabel="Share"
        >
          <Ionicons name="share-social-outline" size={22} color={colors.text} />
        </Pressable>
        <NeonButton
          style={{ flex: 1 }}
          icon="ticket"
          label={event.ticket_url ? 'Tickets' : 'No tickets online'}
          disabled={!event.ticket_url}
          onPress={() => event.ticket_url && Linking.openURL(event.ticket_url)}
        />
      </View>
      {viewer !== null && <FlyerViewer images={gallery} start={viewer} title={event.title} onClose={() => setViewer(null)} />}
    </View>
  );
}

function Info({ icon, label, sub, right }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; sub?: string; right?: React.ReactNode }) {
  const { a } = useAccent();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={[styles.infoIcon, { backgroundColor: a + '1A' }]}><Ionicons name={icon} size={18} color={a} /></View>
      <View style={{ flex: 1 }}>
        <Txt weight="medium" size={15}>{label.charAt(0).toUpperCase() + label.slice(1)}</Txt>
        {!!sub && <Txt size={13} color={colors.muted}>{sub}</Txt>}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, marginTop: -30 },
  tags: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  infoCard: { marginTop: 20, padding: 16, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: 14 },
  infoIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  divider: { height: 1, backgroundColor: colors.border },
  h: { marginTop: 28, marginBottom: 12 },
  lineup: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  artist: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.sm, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  zoom: { position: 'absolute', right: 16, bottom: 46, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: '#000000AA', borderWidth: 1, borderColor: '#FFFFFF33' },
  thumb: { width: 110, height: 140, borderRadius: radius.sm, overflow: 'hidden', borderWidth: 2, backgroundColor: colors.surface },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border },
  iconBtn: { width: 52, height: 52, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
});
