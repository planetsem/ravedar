import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import type { ComponentProps, ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import { useAccent } from '../lib/accent';
import { colors, fonts, onAccent, pairFor, radius } from '../lib/theme';

export const tap = () => {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
};

type TxtProps = TextProps & { weight?: keyof typeof fonts; size?: number; color?: string; style?: StyleProp<TextStyle> };

export function Txt({ weight = 'regular', size = 15, color = colors.text, style, ...rest }: TxtProps) {
  return <Text {...rest} style={[{ fontFamily: fonts[weight], fontSize: size, color }, style]} />;
}

export function Chip({
  label, active, onPress, genre, icon,
}: { label: string; active?: boolean; onPress?: () => void; genre?: string; icon?: ComponentProps<typeof Ionicons>['name'] }) {
  const acc = useAccent();
  const [a, b] = genre ? pairFor(genre) : [acc.a, acc.b];
  const fg = onAccent(a);
  const inner = (
    <View style={[s.chip, active && { backgroundColor: 'transparent', borderColor: 'transparent' }]}>
      {icon && <Ionicons name={icon} size={14} color={active ? fg : colors.muted} />}
      <Txt weight="medium" size={13} color={active ? fg : colors.text}>{label}</Txt>
    </View>
  );
  return (
    <Pressable onPress={() => { tap(); onPress?.(); }} accessibilityRole="button" accessibilityState={{ selected: !!active }}>
      {active ? (
        <LinearGradient colors={[a, b]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.chipGrad}>{inner}</LinearGradient>
      ) : inner}
    </Pressable>
  );
}

export function GenreTag({ genre }: { genre: string }) {
  const [a] = pairFor(genre);
  return (
    <View style={[s.tag, { borderColor: a + '66', backgroundColor: a + '1A' }]}>
      <Txt weight="medium" size={11} color={a} style={{ letterSpacing: 0.5 }}>{genre.toUpperCase()}</Txt>
    </View>
  );
}

export function NeonButton({
  label, onPress, icon, variant = 'primary', style, disabled,
}: {
  label: string; onPress?: () => void; icon?: ComponentProps<typeof Ionicons>['name'];
  variant?: 'primary' | 'ghost'; style?: StyleProp<ViewStyle>; disabled?: boolean;
}) {
  const acc = useAccent();
  const fg = variant === 'primary' ? onAccent(acc.a) : colors.text;
  const content = (
    <View style={s.btnInner}>
      {icon && <Ionicons name={icon} size={18} color={fg} />}
      <Txt weight="bold" size={15} color={fg}>{label}</Txt>
    </View>
  );
  return (
    <Pressable
      disabled={disabled}
      onPress={() => { tap(); onPress?.(); }}
      style={({ pressed }) => [{ opacity: disabled ? 0.5 : pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] }, style]}
      accessibilityRole="button"
    >
      {variant === 'primary' ? (
        <LinearGradient colors={[acc.a, acc.b]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[s.btn, glowFor(acc.a)]}>{content}</LinearGradient>
      ) : (
        <View style={[s.btn, s.ghost]}>{content}</View>
      )}
    </Pressable>
  );
}

const glowFor = (c: string): ViewStyle =>
  Platform.select({
    ios: { shadowColor: c, shadowOpacity: 0.6, shadowRadius: 16, shadowOffset: { width: 0, height: 4 } },
    android: { elevation: 8 },
    default: { boxShadow: `0 6px 24px ${c}66` } as ViewStyle,
  })!;

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <View style={s.section}>
      <Txt weight="bold" size={20}>{children}</Txt>
      {right}
    </View>
  );
}

export function Empty({ icon, title, body }: { icon: ComponentProps<typeof Ionicons>['name']; title: string; body: string }) {
  const { a } = useAccent();
  return (
    <View style={s.empty}>
      <Ionicons name={icon} size={42} color={a} />
      <Txt weight="bold" size={18} style={{ marginTop: 12, textAlign: 'center' }}>{title}</Txt>
      <Txt color={colors.muted} style={{ marginTop: 6, textAlign: 'center', lineHeight: 21 }}>{body}</Txt>
    </View>
  );
}

const s = StyleSheet.create({
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 14, height: 36, borderRadius: radius.pill,
    backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.border,
  },
  chipGrad: { borderRadius: radius.pill },
  tag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, borderWidth: 1 },
  btn: { height: 52, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  btnInner: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ghost: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  section: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  empty: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 32 },
});
