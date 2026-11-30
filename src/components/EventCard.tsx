import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { fmtPrice, fmtTime, relativeDay, type Listed } from '../lib/api';
import { fmtDistance } from '../lib/location';
import { colors, pairFor, radius } from '../lib/theme';
import { Flyer } from './Flyer';
import { GenreTag, Txt } from './ui';

export function EventCard({ event }: { event: Listed }) {
  const [ga] = pairFor(event.genres[0]);

  return (
    <Pressable
      onPress={() => router.push(`/event/${encodeURIComponent(event.id)}`)}
      style={({ pressed }) => [styles.card, { borderColor: ga + '44', transform: [{ scale: pressed ? 0.985 : 1 }] }]}
      accessibilityRole="button"
      accessibilityLabel={`${event.title}, ${event.venue}, ${event.city}`}
    >
      <View>
        <Flyer event={event} style={styles.flyer} />
        <View pointerEvents="none" style={[styles.genreBar, { backgroundColor: ga }]} />
        {event.distance != null && (
          <View style={styles.distance}>
            <Ionicons name="navigate" size={12} color={colors.bg} />
            <Txt weight="bold" size={12} color={colors.bg}>{fmtDistance(event.distance)}</Txt>
          </View>
        )}
      </View>
      <View style={styles.body}>
        <View style={styles.row}>{event.genres.slice(0, 3).map((g) => <GenreTag key={g} genre={g} />)}</View>
        <Txt weight="bold" size={19} numberOfLines={2}>{event.title}</Txt>
        <View style={styles.meta}>
          <Ionicons name="time-outline" size={15} color={ga} />
          <Txt weight="medium" size={14}>
            {relativeDay(event.starts_at)} · {fmtTime(event.starts_at)}
            {event.ends_at ? ` – ${fmtTime(event.ends_at)}` : ''}
          </Txt>
        </View>
        <View style={styles.meta}>
          <Ionicons name="location-outline" size={15} color={ga} />
          <Txt size={14} color={colors.muted} numberOfLines={1} style={{ flex: 1 }}>
            {event.venue}, {event.city}
          </Txt>
          {event.price_from != null && <Txt weight="medium" size={13} color={colors.text}>{fmtPrice(event.price_from)}</Txt>}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, marginBottom: 16 },
  flyer: { height: 190, width: '100%' },
  body: { padding: 16, gap: 8 },
  row: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  genreBar: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 3 },
  distance: { position: 'absolute', top: 12, right: 12, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: colors.lime },
});
