import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  FadeInRight,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { colors, radii, spacing, typography } from '../../theme/tokens';
import type { ChatMessage } from '../../types';

function StreamingCaret() {
  const opacity = useSharedValue(1);
  useEffect(() => {
    opacity.value = withRepeat(
      withSequence(
        withTiming(0.15, { duration: 420, easing: Easing.linear }),
        withTiming(1, { duration: 420, easing: Easing.linear }),
      ),
      -1,
      false,
    );
  }, [opacity]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.Text style={[styles.caret, style]}>▍</Animated.Text>;
}

function ThinkingDots() {
  return (
    <View style={styles.dotsRow}>
      {[0, 1, 2].map((i) => (
        <ThinkingDot key={i} delay={i * 140} />
      ))}
    </View>
  );
}

function ThinkingDot({ delay }: { delay: number }) {
  const y = useSharedValue(0);
  useEffect(() => {
    const t = setTimeout(() => {
      y.value = withRepeat(
        withSequence(
          withTiming(-4, { duration: 280, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 280, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      );
    }, delay);
    return () => clearTimeout(t);
  }, [delay, y]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value }],
  }));
  return <Animated.View style={[styles.dot, style]} />;
}

export function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user';
  const isStreamingEmpty = Boolean(message.streaming && !message.content);
  const entering = isUser
    ? FadeInRight.duration(280).springify().damping(18)
    : FadeInDown.duration(320).springify().damping(16);

  return (
    <Animated.View
      entering={entering}
      style={[styles.row, isUser ? styles.rowUser : styles.rowAi]}
    >
      {!isUser ? <View style={styles.aiRail} /> : null}
      <View style={[styles.bubble, isUser ? styles.user : styles.ai]}>
        {!isUser ? (
          <Text style={styles.speaker}>Coach</Text>
        ) : message.inputModality === 'voice' ? (
          <Text style={styles.speakerUser}>You · voice</Text>
        ) : (
          <Text style={styles.speakerUser}>You</Text>
        )}

        {isStreamingEmpty ? (
          <ThinkingDots />
        ) : (
          <Text style={styles.text}>
            {message.content}
            {message.streaming ? <StreamingCaret /> : null}
          </Text>
        )}

        {!isUser && !message.streaming && message.citations && message.citations.length > 0 ? (
          <Text style={styles.meta} numberOfLines={1}>
            Verified · {message.citations.map((c) => c.title).join(' · ')}
          </Text>
        ) : null}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    marginBottom: spacing.md,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  rowUser: { justifyContent: 'flex-end' },
  rowAi: { justifyContent: 'flex-start' },
  aiRail: {
    width: 2,
    marginRight: spacing.sm,
    borderRadius: 1,
    backgroundColor: 'rgba(94, 234, 212, 0.35)',
  },
  bubble: {
    maxWidth: '88%',
    borderRadius: radii.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 6,
    borderWidth: 1,
  },
  user: {
    backgroundColor: 'rgba(22, 50, 74, 0.92)',
    borderColor: 'rgba(45, 212, 191, 0.22)',
    borderBottomRightRadius: 6,
  },
  ai: {
    backgroundColor: 'rgba(15, 27, 46, 0.88)',
    borderColor: colors.border,
    borderBottomLeftRadius: 6,
  },
  speaker: {
    fontFamily: typography.brandRegular,
    color: colors.cyan,
    fontSize: 10,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  speakerUser: {
    fontFamily: typography.brandRegular,
    color: colors.textDim,
    fontSize: 10,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 6,
    textAlign: 'right',
  },
  text: {
    fontFamily: typography.body,
    color: colors.text,
    fontSize: 17,
    lineHeight: 25,
  },
  caret: {
    color: colors.cyan,
    fontFamily: typography.bodyBold,
  },
  meta: {
    marginTop: spacing.sm,
    fontFamily: typography.bodyLight,
    color: colors.textDim,
    fontSize: 12,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 22,
    paddingVertical: 4,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.cyan,
  },
});
