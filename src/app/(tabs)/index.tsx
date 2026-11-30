import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AccentGlow } from '../../components/AccentGlow';
import { EventCard } from '../../components/EventCard';
import { Flyer } from '../../components/Flyer';
import { Chip, Empty, SectionTitle, Txt } from '../../components/ui';
import { applyFilters, countdown, presaleState } from '../../lib/api';
import { useAccent } from '../../lib/accent';
import { useApp } from '../../lib/store';
import { isLive } from '../../lib/supabase';
import { colors, fonts, radius } from '../../lib/theme';
import { CITIES, GENRES, type Filters } from '../../lib/types';

const WHEN: { key: Filters['when']; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'tonight', label: 'Tonight' },
  { key: 'weekend', label: 'This weekend' },
  { key: 'month', label: '30 days' },
];

export default function Feed() {
  const insets = useSafeAreaInsets();
  const { events, loading, refresh, filters, setFilters, error } = useApp();
  const accent = useAccent();

  const shown = useMemo(() => applyFilters(events, filters), [events, filters]);
  const presales = useMemo(
    () =>
      events
        .filter((e) => presaleState(e) === 'soon' && (!filters.genres.length || e.genres.some((g) => filters.genres.includes(g))))
        .sort((a, b) => a.presale_at!.localeCompare(b.presale_at!)),
    [events, filters.genres],
  );

  const toggleGenre = (g: (typeof GENRES)[number]) =>
    setFilters({ ...filters, genres: filters.genres.includes(g) ? filters.genres.filter((x) => x !== g) : [...filters.genres, g] });

  const header = (
    <View>
      <View style={styles.top}>
        <View>
          <Txt weight="bold" size={30} style={styles.logo}>RAVE<Txt weight="bold" size={30} color={accent.a}>DAR</Txt></Txt>
          <Txt size={13} color={accent.label === 'RAVEDAR' ? colors.muted : accent.a}>
            {accent.label === 'RAVEDAR' ? 'Every rave in the Netherlands. Every genre.' : `${accent.label} mode · all ${accent.label.toLowerCase()} raves in NL`}
          </Txt>
        </View>
        <Pressable onPress={() => router.push('/submit')} style={[styles.addBtn, { borderColor: accent.a + '66' }]} accessibilityLabel="Submit a rave">
          <Ionicons name="add" size={24} color={accent.a} />
        </Pressable>
      </View>

      {!isLive && (
        <View style={styles.demo}>
          <Ionicons name="flask-outline" size={14} color={colors.lime} />
          <Txt size={12} color={colors.lime}>Demo mode: sample raves. Connect Supabase for real data.</Txt>
        </View>
      )}

      <View style={styles.search}>
        <Ionicons name="search" size={18} color={colors.muted} />
        <TextInput
          value={filters.query}
          onChangeText={(query) => setFilters({ ...filters, query })}
          placeholder="Search rave, DJ, club or city"
          placeholderTextColor={colors.dim}
          style={styles.input}
          returnKeyType="search"
        />
        {!!filters.query && (
          <Pressable onPress={() => setFilters({ ...filters, query: '' })} hitSlop={10}>
            <Ionicons name="close-circle" size={18} color={colors.muted} />
          </Pressable>
        )}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {WHEN.map((w) => (
          <Chip key={w.key} label={w.label} active={filters.when === w.key} onPress={() => setFilters({ ...filters, when: w.key })} />
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {GENRES.map((g) => (
          <Chip key={g} label={g} genre={g} active={filters.genres.includes(g)} onPress={() => toggleGenre(g)} />
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        <Chip label="All of NL" icon="globe-outline" active={!filters.city} onPress={() => setFilters({ ...filters, city: null })} />
        {CITIES.map((c) => (
          <Chip key={c} label={c} active={filters.city === c} onPress={() => setFilters({ ...filters, city: filters.city === c ? null : c })} />
        ))}
      </ScrollView>

      {presales.length > 0 && !filters.query && (
        <View style={{ marginTop: 18 }}>
          <SectionTitle right={<Ionicons name="flash" size={18} color={colors.lime} />}>Presales coming up</SectionTitle>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 20 }}>
            {presales.map((e) => (
              <Pressable key={e.id} onPress={() => router.push(`/event/${e.id}`)} style={styles.presale}>
                <Flyer event={e} style={StyleSheet.absoluteFill} />
                <View style={styles.presaleTimer}>
                  <Txt weight="bold" size={11} color={colors.bg}>OPENS IN {countdown(e.presale_at!).toUpperCase()}</Txt>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      <View style={{ marginTop: 22 }}>
        <SectionTitle right={<Txt size={13} color={colors.muted}>{shown.length} raves</Txt>}>Upcoming raves</SectionTitle>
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
            <Empty icon="cloud-offline-outline" title="Could not load raves" body={error} />
          ) : (
            <Empty icon="moon-outline" title="No raves found" body="Try another genre, city or time period." />
          )
        }
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} tintColor={accent.a} />}
        keyboardShouldPersistTaps="handled"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  logo: { letterSpacing: -1 },
  addBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  demo: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12, padding: 10, borderRadius: radius.sm, backgroundColor: colors.lime + '14', borderWidth: 1, borderColor: colors.lime + '33' },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, paddingHorizontal: 14, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  input: { flex: 1, color: colors.text, fontFamily: fonts.regular, fontSize: 15, height: '100%' },
  chips: { gap: 8, paddingTop: 12, paddingRight: 20 },
  presale: { width: 240, height: 150, borderRadius: radius.md, overflow: 'hidden', borderWidth: 1, borderColor: colors.lime + '55' },
  presaleTimer: { position: 'absolute', top: 10, left: 10, backgroundColor: colors.lime, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
});
