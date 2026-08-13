import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MicButton } from './MicButton';
import { colors, radii, spacing, typography } from '../../theme/tokens';
import type { VoiceStatus } from '../../services/voice/voiceService';

type Props = {
  disabled?: boolean;
  sending?: boolean;
  voiceStatus: VoiceStatus;
  onSend: (text: string) => void;
  onMicStart: () => void;
  onMicEnd: () => void;
  onInterrupt?: () => void;
};

export function ChatComposer({
  disabled,
  sending,
  voiceStatus,
  onSend,
  onMicStart,
  onMicEnd,
  onInterrupt,
}: Props) {
  const [text, setText] = useState('');
  const listening = voiceStatus === 'listening';

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <TextInput
          style={styles.input}
          placeholder={listening ? 'Listening…' : 'Ask your coach…'}
          placeholderTextColor={colors.textDim}
          value={text}
          onChangeText={setText}
          editable={!disabled && !listening}
          multiline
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
      </View>

      <View style={styles.micRow}>
        <MicButton
          active={listening}
          disabled={disabled}
          onPressIn={onMicStart}
          onPressOut={onMicEnd}
        />
        <Text style={styles.hint}>
          {listening
            ? 'Release to send'
            : voiceStatus === 'transcribing'
              ? 'Transcribing…'
              : 'Hold to talk'}
        </Text>
        {onInterrupt ? (
          <Pressable onPress={onInterrupt} hitSlop={12}>
            <Text style={styles.interrupt}>Interrupt</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: 'rgba(5, 8, 15, 0.92)',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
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
    marginTop: spacing.md,
    alignItems: 'center',
    gap: spacing.xs,
  },
  hint: {
    fontFamily: typography.body,
    color: colors.textMuted,
    fontSize: 14,
  },
  interrupt: {
    fontFamily: typography.bodyBold,
    color: colors.amber,
    fontSize: 13,
    marginTop: spacing.xs,
  },
});
