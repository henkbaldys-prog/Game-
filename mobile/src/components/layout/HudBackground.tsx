import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../../theme/tokens';

/** Atmospheric HUD backdrop with a living ambient pulse. */
export function HudBackground({
  children,
  intensity = 'normal',
}: {
  children: React.ReactNode;
  intensity?: 'normal' | 'listening' | 'thinking';
}) {
  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(
      withTiming(1, {
        duration: intensity === 'listening' ? 1400 : intensity === 'thinking' ? 1800 : 4200,
        easing: Easing.inOut(Easing.sin),
      }),
      -1,
      true,
    );
  }, [intensity, pulse]);

  const glowStyle = useAnimatedStyle(() => {
    const base = intensity === 'listening' ? 0.14 : intensity === 'thinking' ? 0.11 : 0.07;
    return {
      opacity: interpolate(pulse.value, [0, 1], [base, base + 0.08]),
      transform: [{ scale: interpolate(pulse.value, [0, 1], [1, 1.08]) }],
    };
  });

  const glowColor =
    intensity === 'listening'
      ? 'rgba(245, 185, 66, 0.22)'
      : 'rgba(45, 212, 191, 0.16)';

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={['#07111F', '#05080F', '#081422']}
        start={{ x: 0.15, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Animated.View style={[styles.glow, glowStyle, { backgroundColor: glowColor }]} />
      <View style={styles.vignette} pointerEvents="none" />
      <View style={styles.grid} pointerEvents="none">
        {Array.from({ length: 10 }).map((_, i) => (
          <View key={`h-${i}`} style={[styles.hLine, { top: 36 + i * 64 }]} />
        ))}
        {Array.from({ length: 6 }).map((_, i) => (
          <View key={`v-${i}`} style={[styles.vLine, { left: 28 + i * 58 }]} />
        ))}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  glow: {
    position: 'absolute',
    top: -60,
    alignSelf: 'center',
    width: 320,
    height: 320,
    borderRadius: 160,
  },
  vignette: {
    ...StyleSheet.absoluteFill,
  },
  grid: {
    ...StyleSheet.absoluteFill,
  },
  hLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.gridLine,
  },
  vLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: StyleSheet.hairlineWidth,
    backgroundColor: colors.gridLine,
  },
});
