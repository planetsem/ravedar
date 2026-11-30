import { useMemo } from 'react';
import { FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AccentGlow } from '../../components/AccentGlow';
import { EventCard } from '../../components/EventCard';
import { useAccent } from '../../lib/accent';
import { Empty, Txt } from '../../components/ui';
import { useApp } from '../../lib/store';
import { colors } from '../../lib/theme';

export default function Favorites() {
  const insets = useSafeAreaInsets();
  const { events, favorites, followedGenres } = useApp();
  const accent = useAccent();
  const saved = useMemo(() => events.filter((e) => favorites.has(e.id)), [events, favorites]);
  const forYou = useMemo(
    () => (followedGenres.length ? events.filter((e) => !favorites.has(e.id) && e.genres.some((g) => followedGenres.includes(g))).slice(0, 5) : []),
    [events, favorites, followedGenres],
  );

  return (
    <View style={{ flex: 1, backgroundColor: accent.bg }}>
    <AccentGlow />
    <FlatList
      data={saved}
      keyExtractor={(e) => e.id}
      renderItem={({ item }) => <EventCard event={item} />}
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 40 }}
      ListHeaderComponent={
        <View style={{ marginBottom: 16 }}>
          <Txt weight="bold" size={30} style={{ letterSpacing: -1 }}>Favourites</Txt>
          <Txt size={13} color={colors.muted}>Your saved raves, sorted by date.</Txt>
        </View>
      }
      ListEmptyComponent={<Empty icon="heart-outline" title="Nothing saved yet" body="Tap the heart on a rave to keep it here." />}
      ListFooterComponent={
        forYou.length ? (
          <View style={{ marginTop: 12 }}>
            <Txt weight="bold" size={20} style={{ marginBottom: 12 }}>For you: {followedGenres.join(', ')}</Txt>
            {forYou.map((e) => <EventCard key={e.id} event={e} />)}
          </View>
        ) : undefined
      }
    />
    </View>
  );
}
