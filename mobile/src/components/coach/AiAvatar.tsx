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

type AvatarState = 'idle' | 'listening' | 'thinking' | 'speaking';

export function AiAvatar({ state = 'idle' }: { state?: AvatarState }) {
  const pulse = useSharedValue(0);
  const spin = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(
      withTiming(1, { duration: state === 'idle' ? 2400 : 1100, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    );
    spin.value = withRepeat(
      withTiming(1, { duration: state === 'thinking' ? 4000 : 9000, easing: Easing.linear }),
      -1,
      false,
    );
  }, [state, pulse, spin]);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(pulse.value, [0, 1], [1, state === 'listening' ? 1.18 : 1.08]) }],
    opacity: interpolate(pulse.value, [0, 1], [0.35, 0.85]),
  }));

  const coreStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value * 360}deg` }],
  }));

  const accent =
    state === 'listening' ? colors.amber : state === 'speaking' ? colors.cyan : colors.cyanDim;

  return (
    <View style={styles.wrap}>
      <Animated.View style={[styles.ring, ringStyle, { borderColor: accent }]} />
      <LinearGradient
        colors={['#123047', '#0A1628', '#071018']}
        style={styles.core}
      >
        <Animated.View style={[styles.innerRing, coreStyle, { borderColor: accent }]} />
        <View style={[styles.dot, { backgroundColor: accent }]} />
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: 96,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 1.5,
  },
  core: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  innerRing: {
    position: 'absolute',
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
});
