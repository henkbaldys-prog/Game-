import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { colors, radii } from '../../theme/tokens';

type Props = {
  active: boolean;
  busy?: boolean;
  disabled?: boolean;
  onPressIn: () => void;
  onPressOut: () => void;
};

export function MicButton({ active, busy, disabled, onPressIn, onPressOut }: Props) {
  const scale = useSharedValue(1);
  const wave = useSharedValue(0);
  const ring2 = useSharedValue(0);

  useEffect(() => {
    if (active) {
      wave.value = withRepeat(
        withTiming(1, { duration: 1000, easing: Easing.out(Easing.quad) }),
        -1,
        false,
      );
      ring2.value = withRepeat(
        withSequence(withTiming(0, { duration: 280 }), withTiming(1, { duration: 1100 })),
        -1,
        false,
      );
    } else if (busy) {
      wave.value = withRepeat(
        withTiming(1, { duration: 700, easing: Easing.inOut(Easing.sin) }),
        -1,
        true,
      );
      ring2.value = withTiming(0.4, { duration: 300 });
    } else {
      wave.value = withTiming(0, { duration: 220 });
      ring2.value = withTiming(0, { duration: 220 });
    }
  }, [active, busy, wave, ring2]);

  const btnStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const haloStyle = useAnimatedStyle(() => ({
    opacity: interpolate(wave.value, [0, 1], [0.2, 0]),
    transform: [{ scale: interpolate(wave.value, [0, 1], [1, 1.55]) }],
  }));

  const halo2Style = useAnimatedStyle(() => ({
    opacity: interpolate(ring2.value, [0, 1], [0.35, 0]),
    transform: [{ scale: interpolate(ring2.value, [0, 1], [1, 1.9]) }],
  }));

  const accent = active ? colors.amber : busy ? colors.cyanMuted : colors.cyan;

  return (
    <View style={styles.wrap}>
      <Animated.View style={[styles.halo, halo2Style, { borderColor: accent }]} />
      <Animated.View
        style={[
          styles.haloFill,
          haloStyle,
          { backgroundColor: active ? colors.amber : colors.cyan },
        ]}
      />
      <Pressable
        disabled={disabled}
        onPressIn={() => {
          scale.value = withSpring(0.92, { damping: 14, stiffness: 220 });
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
          onPressIn();
        }}
        onPressOut={() => {
          scale.value = withSpring(1, { damping: 12, stiffness: 180 });
          Haptics.selectionAsync().catch(() => undefined);
          onPressOut();
        }}
      >
        <Animated.View
          style={[
            styles.button,
            btnStyle,
            {
              backgroundColor: active ? '#134E4A' : colors.micIdle,
              borderColor: accent,
              opacity: disabled ? 0.45 : 1,
            },
          ]}
        >
          <Ionicons
            name={busy ? 'hourglass-outline' : active ? 'mic' : 'mic-outline'}
            size={34}
            color={accent}
          />
        </Animated.View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: 108,
    height: 108,
    alignItems: 'center',
    justifyContent: 'center',
  },
  halo: {
    position: 'absolute',
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 1.5,
  },
  haloFill: {
    position: 'absolute',
    width: 88,
    height: 88,
    borderRadius: 44,
  },
  button: {
    width: 80,
    height: 80,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
