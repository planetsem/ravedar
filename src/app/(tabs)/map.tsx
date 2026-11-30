import { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RaveMap } from '../../components/RaveMap';
import { Chip, Txt } from '../../components/ui';
import { applyFilters } from '../../lib/api';
import { useAccent } from '../../lib/accent';
import { useApp } from '../../lib/store';
import { colors } from '../../lib/theme';
import type { Filters } from '../../lib/types';

const WHEN: { key: Filters['when']; label: string }[] = [
  { key: 'tonight', label: 'Tonight' },
  { key: 'weekend', label: 'This weekend' },
  { key: 'month', label: '30 days' },
  { key: 'all', label: 'All' },
];

export default function MapScreen() {
  const insets = useSafeAreaInsets();
  const { events, filters, setFilters, location } = useApp();
  const accent = useAccent();
  const shown = useMemo(() => applyFilters(events, filters, location), [events, filters, location]);

  return (
    <View style={{ flex: 1, backgroundColor: accent.bg }}>
      <RaveMap events={shown} />
      <View style={[styles.overlay, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
        <View style={[styles.titleBox, { borderColor: accent.a + '55' }]}>
          <Txt weight="bold" size={22}>Raves on the map</Txt>
          <Txt size={12} color={colors.muted}>{shown.length} parties · filters from Nearby apply here too</Txt>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingTop: 10 }}>
          {WHEN.map((w) => (
            <Chip key={w.key} label={w.label} active={filters.when === w.key} onPress={() => setFilters({ ...filters, when: w.key })} />
          ))}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', top: 0, left: 0, right: 0 },
  titleBox: { marginHorizontal: 16, padding: 14, borderRadius: 16, backgroundColor: colors.bg + 'E6', borderWidth: 1, borderColor: colors.border },
});
