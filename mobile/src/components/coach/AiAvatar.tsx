import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, spacing, typography } from '../../theme/tokens';

export type AvatarState = 'idle' | 'listening' | 'thinking' | 'speaking';

const STATUS_COPY: Record<AvatarState, string> = {
  idle: 'Online · ready',
  listening: 'Listening to you…',
  thinking: 'Processing…',
  speaking: 'Speaking…',
};

/**
 * Animated AI presence — the visual "teammate" the player talks to.
 */
export function AiAvatar({
  state = 'idle',
  size = 'large',
  showStatus = true,
}: {
  state?: AvatarState;
  size?: 'large' | 'compact';
  showStatus?: boolean;
}) {
  const isCompact = size === 'compact';
  const dim = isCompact ? 72 : 112;
  const core = isCompact ? 52 : 78;

  const breath = useSharedValue(0);
  const orbit = useSharedValue(0);
  const sweep = useSharedValue(0);
  const energy = useSharedValue(0);

  useEffect(() => {
    const breathMs = state === 'idle' ? 2800 : state === 'thinking' ? 900 : 1400;
    breath.value = withRepeat(
      withTiming(1, { duration: breathMs, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
    orbit.value = withRepeat(
      withTiming(1, {
        duration: state === 'thinking' ? 3200 : state === 'listening' ? 5000 : 10000,
        easing: Easing.linear,
      }),
      -1,
      false,
    );
    sweep.value = withRepeat(
      withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
    energy.value = withRepeat(
      withSequence(
        withTiming(1, { duration: state === 'speaking' ? 220 : 480 }),
        withTiming(0.35, { duration: state === 'speaking' ? 180 : 420 }),
      ),
      -1,
      false,
    );
  }, [state, breath, orbit, sweep, energy]);

  const accent =
    state === 'listening'
      ? colors.amber
      : state === 'thinking'
        ? colors.cyanMuted
        : colors.cyan;

  const outerRing = useAnimatedStyle(() => {
    const listenBoost = state === 'listening' ? 0.16 : 0.07;
    return {
      transform: [{ scale: interpolate(breath.value, [0, 1], [1, 1 + listenBoost]) }],
      opacity: interpolate(breath.value, [0, 1], [0.28, 0.75]),
      borderColor: accent,
    };
  });

  const midRing = useAnimatedStyle(() => ({
    transform: [{ rotate: `${orbit.value * 360}deg` }],
    borderColor: accent,
    opacity: state === 'idle' ? 0.45 : 0.8,
  }));

  const reverseRing = useAnimatedStyle(() => ({
    transform: [{ rotate: `${-orbit.value * 360}deg` }],
    opacity: interpolate(sweep.value, [0, 1], [0.25, 0.65]),
  }));

  const coreGlow = useAnimatedStyle(() => ({
    opacity: interpolate(energy.value, [0, 1], [0.55, 1]),
    transform: [{ scale: interpolate(energy.value, [0, 1], [0.92, 1.05]) }],
  }));

  const bars = [0, 1, 2, 3, 4];

  return (
    <View style={styles.container}>
      <View style={[styles.wrap, { width: dim, height: dim }]}>
        <Animated.View
          style={[
            styles.ring,
            { width: dim, height: dim, borderRadius: dim / 2 },
            outerRing,
          ]}
        />
        <Animated.View
          style={[
            styles.mid,
            {
              width: dim - 14,
              height: dim - 14,
              borderRadius: (dim - 14) / 2,
            },
            midRing,
          ]}
        />
        <Animated.View
          style={[
            styles.reverse,
            {
              width: dim - 28,
              height: dim - 28,
              borderRadius: (dim - 28) / 2,
            },
            reverseRing,
          ]}
        />

        <LinearGradient
          colors={['#18425A', '#0C1A2C', '#060D16']}
          style={[
            styles.core,
            {
              width: core,
              height: core,
              borderRadius: core / 2,
              borderColor: accent,
            },
          ]}
        >
          <Animated.View style={[styles.coreInner, coreGlow]}>
            {state === 'speaking' || state === 'listening' ? (
              <View style={styles.waveRow}>
                {bars.map((i) => (
                  <WaveBar key={i} index={i} active color={accent} />
                ))}
              </View>
            ) : (
              <View style={[styles.dot, { backgroundColor: accent }]} />
            )}
          </Animated.View>
        </LinearGradient>
      </View>

      {showStatus ? (
        <Text style={[styles.status, { color: accent }]}>{STATUS_COPY[state]}</Text>
      ) : null}
    </View>
  );
}

function WaveBar({
  index,
  active,
  color,
}: {
  index: number;
  active: boolean;
  color: string;
}) {
  const h = useSharedValue(0.3);
  useEffect(() => {
    if (!active) return;
    h.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 220 + index * 55, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.25, { duration: 200 + index * 40, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
  }, [active, h, index]);

  const style = useAnimatedStyle(() => ({
    height: 6 + h.value * 14,
    opacity: 0.55 + h.value * 0.45,
    backgroundColor: color,
  }));

  return <Animated.View style={[styles.bar, style]} />;
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    borderWidth: 1.5,
  },
  mid: {
    position: 'absolute',
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  reverse: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: 'rgba(94, 234, 212, 0.2)',
    borderTopColor: 'transparent',
    borderLeftColor: 'transparent',
  },
  core: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  coreInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  waveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    height: 22,
  },
  bar: {
    width: 3,
    borderRadius: 2,
  },
  status: {
    fontFamily: typography.brandRegular,
    fontSize: 10,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
  },
});
