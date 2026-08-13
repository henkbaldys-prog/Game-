import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MicButton } from './MicButton';
import { colors, radii, spacing, typography } from '../../theme/tokens';
import type { VoiceStatus } from '../../services/voice/voiceService';

type Props = {
  disabled?: boolean;
  sending?: boolean;
  voiceStatus: VoiceStatus;
  canInterrupt?: boolean;
  onSend: (text: string) => void;
  onMicStart: () => void;
  onMicEnd: () => void;
  onInterrupt?: () => void;
};

function hintFor(status: VoiceStatus, sending?: boolean): string {
  if (status === 'listening') return 'Listening — release to send';
  if (status === 'transcribing') return 'Understanding your voice…';
  if (sending) return 'Your coach is responding…';
  return 'Hold to talk to your coach';
}

export function ChatComposer({
  disabled,
  sending,
  voiceStatus,
  canInterrupt,
  onSend,
  onMicStart,
  onMicEnd,
  onInterrupt,
}: Props) {
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [showText, setShowText] = useState(false);
  const listening = voiceStatus === 'listening';
  const transcribing = voiceStatus === 'transcribing';
  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(
      withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
  }, [pulse]);

  const statusGlow = useAnimatedStyle(() => ({
    opacity: listening || transcribing ? 0.55 + pulse.value * 0.4 : 0.35,
  }));

  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
      {(listening || transcribing) && (
        <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(160)} style={styles.listenBanner}>
          <Animated.View
            style={[
              styles.listenDot,
              statusGlow,
              { backgroundColor: listening ? colors.amber : colors.cyan },
            ]}
          />
          <Text style={[styles.listenText, { color: listening ? colors.amber : colors.cyan }]}>
            {listening ? 'Open channel' : 'Decoding speech'}
          </Text>
        </Animated.View>
      )}

      <View style={styles.micRow}>
        <MicButton
          active={listening}
          busy={transcribing}
          disabled={disabled && !listening}
          onPressIn={onMicStart}
          onPressOut={onMicEnd}
        />
        <Text style={styles.hint}>{hintFor(voiceStatus, sending)}</Text>
        {canInterrupt && onInterrupt ? (
          <Pressable onPress={onInterrupt} hitSlop={12} style={styles.interruptBtn}>
            <Ionicons name="stop-circle-outline" size={16} color={colors.amber} />
            <Text style={styles.interrupt}>Tap to interrupt</Text>
          </Pressable>
        ) : null}
      </View>

      <Pressable onPress={() => setShowText((v) => !v)} style={styles.toggleText}>
        <Text style={styles.toggleLabel}>
          {showText ? 'Hide keyboard' : 'Or type a message'}
        </Text>
      </Pressable>

      {showText ? (
        <Animated.View entering={FadeIn.duration(200)} style={styles.row}>
          <TextInput
            style={[styles.input, listening && styles.inputListening]}
            placeholder={listening ? 'Listening…' : 'Message your coach…'}
            placeholderTextColor={colors.textDim}
            value={text}
            onChangeText={setText}
            editable={!disabled && !listening}
            multiline
            autoFocus
            onSubmitEditing={() => {
              if (!text.trim()) return;
              onSend(text);
              setText('');
            }}
          />
          <Pressable
            style={[styles.send, (!text.trim() || disabled) && styles.sendDisabled]}
            disabled={!text.trim() || disabled}
            onPress={() => {
              onSend(text);
              setText('');
            }}
          >
            {sending ? (
              <ActivityIndicator color={colors.bg} />
            ) : (
              <Ionicons name="arrow-up" size={20} color={colors.bg} />
            )}
          </Pressable>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: 'rgba(5, 8, 15, 0.94)',
  },
  listenBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  listenDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  listenText: {
    fontFamily: typography.brandRegular,
    fontSize: 11,
    letterSpacing: 1.8,
    textTransform: 'uppercase',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  input: {
    flex: 1,
    minHeight: 48,
    maxHeight: 120,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bgElevated,
    color: colors.text,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontFamily: typography.body,
    fontSize: 16,
  },
  inputListening: {
    borderColor: colors.amber,
  },
  send: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.cyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendDisabled: {
    opacity: 0.4,
  },
  micRow: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  hint: {
    fontFamily: typography.body,
    color: colors.textMuted,
    fontSize: 15,
  },
  interruptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.xs,
    paddingVertical: 4,
  },
  interrupt: {
    fontFamily: typography.bodyBold,
    color: colors.amber,
    fontSize: 13,
  },
  toggleText: {
    alignItems: 'center',
    paddingTop: spacing.sm,
  },
  toggleLabel: {
    fontFamily: typography.body,
    color: colors.textDim,
    fontSize: 13,
    letterSpacing: 0.3,
  },
});
