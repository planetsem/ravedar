import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet } from 'react-native';
import { useAccent } from '../lib/accent';

/** Neon glow at the top of the screen in the colour of the current type of rave. */
export function AccentGlow({ height = 420 }: { height?: number }) {
  const { a, b, bg } = useAccent();
  return (
    <LinearGradient
      pointerEvents="none"
      colors={[a + '40', b + '1A', bg + '00']}
      locations={[0, 0.45, 1]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0.6, y: 1 }}
      style={[StyleSheet.absoluteFill, { height, bottom: undefined }]}
    />
  );
}
