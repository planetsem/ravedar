import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { fmtDate } from '../lib/api';
import { colors, pairFor } from '../lib/theme';
import type { RaveEvent } from '../lib/types';
import { Txt } from './ui';

/**
 * Stylised map without Google/Apple Maps (web, or Android without a Maps key):
 * the Netherlands with the raves at their coordinates.
 * With a key, Android uses the real map (RaveMap.tsx).
 */
const BOUNDS = { minLat: 50.4, maxLat: 54.3, minLng: 2.9, maxLng: 7.6 };

export function RaveMapFallback({ events }: { events: RaveEvent[] }) {
  const pins = events.filter((e) => e.lat != null && e.lng != null);
  const [sel, setSel] = useState<string | null>(null);
  const pos = (e: RaveEvent) => ({
    left: `${((e.lng! - BOUNDS.minLng) / (BOUNDS.maxLng - BOUNDS.minLng)) * 100}%` as const,
    top: `${(1 - (e.lat! - BOUNDS.minLat) / (BOUNDS.maxLat - BOUNDS.minLat)) * 100}%` as const,
  });

  return (
    <View style={[StyleSheet.absoluteFill, styles.bg]}>
      {Array.from({ length: 12 }).map((_, i) => (
        <View key={`h${i}`} style={[styles.gridH, { top: `${(i + 1) * 8}%` }]} />
      ))}
      {Array.from({ length: 8 }).map((_, i) => (
        <View key={`v${i}`} style={[styles.gridV, { left: `${(i + 1) * 11}%` }]} />
      ))}
      {pins.map((e) => {
        const [a, b] = pairFor(e.genres[0]);
        return (
          <View key={e.id} style={[styles.pinWrap, pos(e), sel === e.id && { zIndex: 10 }]}>
            <Pressable onPress={() => setSel(sel === e.id ? null : e.id)} hitSlop={10}>
              <View style={[styles.pin, { backgroundColor: a, borderColor: b }]} />
            </Pressable>
            {sel === e.id && (
              <Pressable onPress={() => router.push(`/event/${encodeURIComponent(e.id)}`)} style={styles.label}>
                <Txt weight="bold" size={13}>{e.title}</Txt>
                <Txt size={11} color={colors.muted}>{fmtDate(e.starts_at)} · {e.venue}, {e.city}</Txt>
                <Txt weight="medium" size={11} color={colors.cyan}>View rave →</Txt>
              </Pressable>
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { backgroundColor: '#0B0912' },
  gridH: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: colors.border, opacity: 0.5 },
  gridV: { position: 'absolute', top: 0, bottom: 0, width: 1, backgroundColor: colors.border, opacity: 0.5 },
  pinWrap: { position: 'absolute', alignItems: 'center', transform: [{ translateX: -11 }, { translateY: -11 }] },
  pin: { width: 22, height: 22, borderRadius: 11, borderWidth: 3 },
  label: { marginTop: 6, minWidth: 170, backgroundColor: colors.surface2 + 'EE', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: colors.border },
});
