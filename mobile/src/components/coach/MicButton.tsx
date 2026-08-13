import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useEffect } from 'react';
import { colors, radii } from '../../theme/tokens';

type Props = {
  active: boolean;
  disabled?: boolean;
  onPressIn: () => void;
  onPressOut: () => void;
};

export function MicButton({ active, disabled, onPressIn, onPressOut }: Props) {
  const scale = useSharedValue(1);
  const wave = useSharedValue(0);

  useEffect(() => {
    if (active) {
      wave.value = withRepeat(
        withTiming(1, { duration: 900, easing: Easing.inOut(Easing.ease) }),
        -1,
        true,
      );
    } else {
      wave.value = withTiming(0, { duration: 200 });
    }
  }, [active, wave]);

  const btnStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const haloStyle = useAnimatedStyle(() => ({
    opacity: 0.25 + wave.value * 0.45,
    transform: [{ scale: 1 + wave.value * 0.22 }],
  }));

  return (
    <View style={styles.wrap}>
      <Animated.View
        style={[
          styles.halo,
          haloStyle,
          { backgroundColor: active ? colors.amber : colors.cyan },
        ]}
      />
      <Pressable
        disabled={disabled}
        onPressIn={() => {
          scale.value = withSpring(0.94);
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
          onPressIn();
        }}
        onPressOut={() => {
          scale.value = withSpring(1);
          onPressOut();
        }}
      >
        <Animated.View
          style={[
            styles.button,
            btnStyle,
            {
              backgroundColor: active ? colors.micActive : colors.micIdle,
              borderColor: active ? colors.amber : colors.borderStrong,
              opacity: disabled ? 0.5 : 1,
            },
          ]}
        >
          <Ionicons
            name={active ? 'mic' : 'mic-outline'}
            size={36}
            color={active ? colors.amber : colors.cyan}
          />
        </Animated.View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: 92,
    height: 92,
    alignItems: 'center',
    justifyContent: 'center',
  },
  halo: {
    position: 'absolute',
    width: 92,
    height: 92,
    borderRadius: 46,
  },
  button: {
    width: 76,
    height: 76,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
