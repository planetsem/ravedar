import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { countdown, fmtPrice, fmtTime, galleryOf, presaleState } from '../lib/api';
import { useApp } from '../lib/store';
import { colors, pairFor, radius } from '../lib/theme';
import type { RaveEvent } from '../lib/types';
import { Flyer } from './Flyer';
import { GenreTag, tap, Txt } from './ui';

export function EventCard({ event }: { event: RaveEvent }) {
  const { favorites, toggleFavorite } = useApp();
  const fav = favorites.has(event.id);
  const presale = presaleState(event);
  const [ga] = pairFor(event.genres[0]);
  const photos = galleryOf(event).length;

  return (
    <Pressable
      onPress={() => router.push(`/event/${event.id}`)}
      style={({ pressed }) => [styles.card, { borderColor: ga + '44', transform: [{ scale: pressed ? 0.985 : 1 }] }]}
      accessibilityRole="button"
      accessibilityLabel={`${event.title} in ${event.city}`}
    >
      <View>
        <Flyer event={event} style={styles.flyer} />
        {presale === 'soon' && (
          <View style={[styles.badge, { backgroundColor: colors.lime }]}>
            <Ionicons name="flash" size={12} color={colors.bg} />
            <Txt weight="bold" size={11} color={colors.bg}>PRESALE IN {countdown(event.presale_at!).toUpperCase()}</Txt>
          </View>
        )}
        <View pointerEvents="none" style={[styles.genreBar, { backgroundColor: ga }]} />
        {photos > 1 && (
          <View style={styles.photos}>
            <Ionicons name="images-outline" size={12} color={colors.text} />
            <Txt weight="medium" size={11}>{photos}</Txt>
          </View>
        )}
        <Pressable
          hitSlop={12}
          onPress={() => { tap(); toggleFavorite(event.id); }}
          style={styles.heart}
          accessibilityLabel={fav ? 'Remove from favourites' : 'Save as favourite'}
        >
          <Ionicons name={fav ? 'heart' : 'heart-outline'} size={22} color={fav ? ga : colors.text} />
        </Pressable>
      </View>
      <View style={styles.body}>
        <View style={styles.row}>
          {event.genres.slice(0, 3).map((g) => <GenreTag key={g} genre={g} />)}
        </View>
        <Txt weight="bold" size={19} numberOfLines={1}>{event.title}</Txt>
        <View style={styles.meta}>
          <Ionicons name="location-outline" size={14} color={colors.muted} />
          <Txt size={13} color={colors.muted} numberOfLines={1} style={{ flex: 1 }}>
            {event.venue}, {event.city} · {fmtTime(event.starts_at)}
          </Txt>
          {event.price_from != null && <Txt weight="medium" size={13} color={colors.cyan}>{fmtPrice(event.price_from)}</Txt>}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.border, marginBottom: 18 },
  flyer: { height: 220, width: '100%' },
  body: { padding: 16, gap: 8 },
  row: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  heart: { position: 'absolute', top: 12, right: 12, width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#000000AA' },
  genreBar: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 3 },
  photos: { position: 'absolute', bottom: 12, right: 12, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, backgroundColor: '#000000AA' },
  badge: { position: 'absolute', top: 14, left: 14, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
});
