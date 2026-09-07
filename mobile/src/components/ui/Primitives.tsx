import { useEffect } from 'react';
import { StyleSheet, Text, View, type TextProps, type ViewProps } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { colors, radii, spacing, typography } from '../../theme/tokens';

export function Screen({ style, ...props }: ViewProps) {
  return <View style={[styles.screen, style]} {...props} />;
}

export function Title({ style, ...props }: TextProps) {
  return <Text style={[styles.title, style]} {...props} />;
}

export function Body({ style, ...props }: TextProps) {
  return <Text style={[styles.body, style]} {...props} />;
}

export function Muted({ style, ...props }: TextProps) {
  return <Text style={[styles.muted, style]} {...props} />;
}

export function Panel({ style, ...props }: ViewProps) {
  return <View style={[styles.panel, style]} {...props} />;
}

export function EmptyState({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  const glow = useSharedValue(0);
  useEffect(() => {
    glow.value = withRepeat(
      withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
  }, [glow]);
  const lineStyle = useAnimatedStyle(() => ({
    opacity: 0.35 + glow.value * 0.5,
    transform: [{ scaleX: 0.7 + glow.value * 0.3 }],
  }));

  return (
    <Animated.View entering={FadeIn.duration(500)} style={styles.empty}>
      <Text style={styles.emptyEyebrow}>Teammate online</Text>
      <Title style={styles.emptyTitle}>{title}</Title>
      <Animated.View style={[styles.emptyRule, lineStyle]} />
      <Muted style={styles.emptySub}>{subtitle}</Muted>
    </Animated.View>
  );
}

export function SessionLoader({ label = 'Syncing session…' }: { label?: string }) {
  const spin = useSharedValue(0);
  useEffect(() => {
    spin.value = withRepeat(
      withTiming(1, { duration: 1600, easing: Easing.linear }),
      -1,
      false,
    );
  }, [spin]);
  const ring = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value * 360}deg` }],
  }));

  return (
    <View style={styles.loader}>
      <Animated.View style={[styles.loaderRing, ring]} />
      <Text style={styles.loaderLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  title: {
    fontFamily: typography.brand,
    color: colors.text,
    fontSize: 28,
    letterSpacing: 0.6,
  },
  body: {
    fontFamily: typography.body,
    color: colors.text,
    fontSize: 17,
    lineHeight: 24,
  },
  muted: {
    fontFamily: typography.body,
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 22,
  },
  panel: {
    backgroundColor: colors.bgPanel,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.md,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  emptyEyebrow: {
    fontFamily: typography.brandRegular,
    color: colors.cyanMuted,
    fontSize: 11,
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
  },
  emptyTitle: {
    fontSize: 24,
    textAlign: 'center',
    color: colors.text,
    lineHeight: 32,
  },
  emptyRule: {
    width: 64,
    height: 1,
    backgroundColor: colors.cyan,
    marginVertical: spacing.md,
  },
  emptySub: {
    textAlign: 'center',
    maxWidth: 300,
  },
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  loaderRing: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 2,
    borderColor: colors.border,
    borderTopColor: colors.cyan,
  },
  loaderLabel: {
    fontFamily: typography.brandRegular,
    color: colors.textMuted,
    fontSize: 11,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
});
