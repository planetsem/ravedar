import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { fmtDate } from '../lib/api';
import { colors, pairFor } from '../lib/theme';
import type { RaveEvent } from '../lib/types';
import { Txt } from './ui';

/**
 * Shows the real flyer/photo of the rave.
 * - `fit="cover"`: fills the card (feed).
 * - `fit="contain"`: whole flyer visible on a blurred background of the same flyer
 *   (flyers are often portrait or square, so nothing gets cut off).
 * Without an image we draw a neon flyer in the genre's colours.
 */
export function Flyer({
  event, style, big, bare, fit = 'cover', uri,
}: { event: RaveEvent; style?: StyleProp<ViewStyle>; big?: boolean; bare?: boolean; fit?: 'cover' | 'contain'; uri?: string }) {
  const [a, b] = pairFor(event.genres[0]);
  const src = uri ?? event.image_url;

  if (src) {
    return (
      <View style={[styles.wrap, { backgroundColor: colors.bg }, style]}>
        <LinearGradient colors={[a + '33', colors.bg]} style={StyleSheet.absoluteFill} />
        {fit === 'contain' && (
          <>
            <Image source={{ uri: src }} style={StyleSheet.absoluteFill} contentFit="cover" blurRadius={40} />
            <LinearGradient colors={[a + '55', '#000000AA']} style={StyleSheet.absoluteFill} />
          </>
        )}
        <Image
          source={{ uri: src }}
          style={StyleSheet.absoluteFill}
          contentFit={fit}
          transition={300}
          accessibilityLabel={`Flyer for ${event.title}`}
        />
      </View>
    );
  }

  return (
    <View style={[styles.wrap, { backgroundColor: colors.bg }, style]}>
      <LinearGradient colors={[a + 'EE', b + 'AA', '#120F1C']} locations={[0, 0.6, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, styles.grid]}>
        {Array.from({ length: 14 }).map((_, i) => (
          <View key={i} style={[styles.line, { top: `${(i + 1) * 7}%` }]} />
        ))}
      </View>
      <View style={[styles.ring, { borderColor: colors.text + '55', width: big ? 260 : 180, height: big ? 260 : 180, right: big ? -60 : -50, top: -40 }]} />
      <View style={[styles.ring, { borderColor: b, width: big ? 160 : 110, height: big ? 160 : 110, right: big ? -10 : -15, top: big ? 10 : -5 }]} />
      {!bare && (
        <View style={styles.text}>
          <Txt weight="medium" size={big ? 14 : 11} color={colors.text + 'CC'} style={{ letterSpacing: 3 }}>
            {fmtDate(event.starts_at).toUpperCase()} · {event.city.toUpperCase()}
          </Txt>
          <Txt weight="bold" size={big ? 44 : 30} style={{ letterSpacing: -1 }} numberOfLines={2} adjustsFontSizeToFit>
            {event.title.toUpperCase()}
          </Txt>
          <Txt weight="medium" size={big ? 14 : 12} color={colors.text + 'DD'} numberOfLines={1}>
            {event.lineup.slice(0, 4).join(' · ')}
          </Txt>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden', backgroundColor: colors.surface },
  grid: { opacity: 0.12 },
  line: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: colors.text },
  ring: { position: 'absolute', borderWidth: 2, borderRadius: 999 },
  text: { position: 'absolute', left: 18, right: 18, bottom: 18, gap: 4 },
});
