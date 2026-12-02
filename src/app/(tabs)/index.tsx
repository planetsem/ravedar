import { Ionicons } from '@expo/vector-icons';
import { useMemo } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AccentGlow } from '../../components/AccentGlow';
import { EventCard } from '../../components/EventCard';
import { Chip, Empty, Txt } from '../../components/ui';
import { useAccent } from '../../lib/accent';
import { applyFilters, isDemoList } from '../../lib/api';
import { useApp } from '../../lib/store';
import { colors, radius } from '../../lib/theme';
import { GENRES, type Filters } from '../../lib/types';

const RADIUS: { km: number | null; label: string }[] = [
  { km: 10, label: '10 km' },
  { km: 25, label: '25 km' },
  { km: 50, label: '50 km' },
  { km: 100, label: '100 km' },
  { km: null, label: 'All NL' },
];

const WHEN: { key: Filters['when']; label: string }[] = [
  { key: 'all', label: 'Any time' },
  { key: 'tonight', label: 'Tonight' },
  { key: 'weekend', label: 'This weekend' },
  { key: 'month', label: '30 days' },
];

export default function Nearby() {
  const insets = useSafeAreaInsets();
  const accent = useAccent();
  const { events, loading, refresh, error, filters, setFilters, location, locationState, retryLocation } = useApp();
  const shown = useMemo(() => applyFilters(events, filters, location), [events, filters, location]);
  const isDemo = isDemoList(events);

  const toggleGenre = (g: (typeof GENRES)[number]) =>
    setFilters({ ...filters, genres: filters.genres.includes(g) ? filters.genres.filter((x) => x !== g) : [...filters.genres, g] });

  const header = (
    <View>
      <Txt weight="bold" size={30} style={{ letterSpacing: -1 }}>
        RAVE<Txt weight="bold" size={30} color={accent.a}>DAR</Txt>
      </Txt>

      {/* Where am I */}
      <Pressable onPress={locationState === 'denied' ? retryLocation : undefined} style={[styles.where, { borderColor: accent.a + '44' }]}>
        <Ionicons name={location ? 'navigate' : 'navigate-outline'} size={18} color={accent.a} />
        <View style={{ flex: 1 }}>
          <Txt weight="bold" size={15}>
            {location ? `Raves near ${location.label}` : locationState === 'pending' ? 'Finding your location…' : 'Location is off'}
          </Txt>
          <Txt size={12} color={colors.muted}>
            {location ? 'Sorted by distance from you' : locationState === 'denied' ? 'Tap to allow location and see raves near you' : 'Showing all raves in the Netherlands'}
          </Txt>
        </View>
      </Pressable>

      {isDemo && (
        <View style={styles.demo}>
          <Ionicons name="flask-outline" size={14} color={colors.lime} />
          <Txt size={12} color={colors.lime} style={{ flex: 1 }}>Sample raves. Real raves will show up once the rave feed has run (see README).</Txt>
        </View>
      )}

      {location && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {RADIUS.map((r) => (
            <Chip key={r.label} label={r.label} icon={r.km ? 'radio-button-on-outline' : 'globe-outline'} active={filters.radiusKm === r.km} onPress={() => setFilters({ ...filters, radiusKm: r.km })} />
          ))}
        </ScrollView>
      )}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {GENRES.map((g) => (
          <Chip key={g} label={g} genre={g} active={filters.genres.includes(g)} onPress={() => toggleGenre(g)} />
        ))}
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {WHEN.map((w) => (
          <Chip key={w.key} label={w.label} active={filters.when === w.key} onPress={() => setFilters({ ...filters, when: w.key })} />
        ))}
      </ScrollView>

      <View style={styles.listHead}>
        <Txt weight="bold" size={20}>{shown.length} {shown.length === 1 ? 'rave' : 'raves'}</Txt>
        {location && (
          <View style={styles.sort}>
            {(['distance', 'date'] as const).map((s) => (
              <Pressable key={s} onPress={() => setFilters({ ...filters, sort: s })} style={[styles.sortBtn, filters.sort === s && { backgroundColor: accent.a + '26' }]}>
                <Txt weight="medium" size={13} color={filters.sort === s ? accent.a : colors.muted}>{s === 'distance' ? 'Nearest' : 'Soonest'}</Txt>
              </Pressable>
            ))}
          </View>
        )}
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: accent.bg }}>
      <AccentGlow />
      <FlatList
        data={shown}
        keyExtractor={(e) => e.id}
        renderItem={({ item }) => <EventCard event={item} />}
        ListHeaderComponent={header}
        ListEmptyComponent={
          loading ? undefined : error ? (
            <Empty icon="cloud-offline-outline" title="Could not load raves" body={`${error}. Pull down to try again.`} />
          ) : (
            <Empty icon="moon-outline" title="No raves found" body="Try a bigger distance, another genre or another time." />
          )
        }
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} tintColor={accent.a} colors={[accent.a]} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  where: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, padding: 14, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1 },
  demo: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, padding: 10, borderRadius: radius.sm, backgroundColor: colors.lime + '14', borderWidth: 1, borderColor: colors.lime + '33' },
  chips: { gap: 8, paddingTop: 12, paddingRight: 20 },
  listHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 22, marginBottom: 12 },
  sort: { flexDirection: 'row', gap: 4, padding: 3, borderRadius: 999, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  sortBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
});
