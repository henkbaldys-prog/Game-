import { StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing, typography } from '../../theme/tokens';
import type { ChatMessage } from '../../types';

export function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user';

  return (
    <View style={[styles.row, isUser ? styles.rowUser : styles.rowAi]}>
      <View style={[styles.bubble, isUser ? styles.user : styles.ai]}>
        <Text style={styles.text}>{message.content || (message.streaming ? '…' : '')}</Text>
        {!isUser && message.agentsUsed && message.agentsUsed.length > 0 ? (
          <Text style={styles.meta}>
            Agents: {message.agentsUsed.join(' · ')}
            {message.streaming ? ' · streaming' : ''}
          </Text>
        ) : null}
        {!isUser && message.citations && message.citations.length > 0 ? (
          <Text style={styles.meta}>
            Sources: {message.citations.map((c) => c.title).join(', ')}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    marginBottom: spacing.md,
    paddingHorizontal: spacing.md,
  },
  rowUser: { alignItems: 'flex-end' },
  rowAi: { alignItems: 'flex-start' },
  bubble: {
    maxWidth: '92%',
    borderRadius: radii.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    borderWidth: 1,
  },
  user: {
    backgroundColor: colors.userBubble,
    borderColor: 'rgba(45, 212, 191, 0.25)',
  },
  ai: {
    backgroundColor: colors.aiBubble,
    borderColor: colors.border,
  },
  text: {
    fontFamily: typography.body,
    color: colors.text,
    fontSize: 17,
    lineHeight: 24,
  },
  meta: {
    marginTop: spacing.sm,
    fontFamily: typography.bodyLight,
    color: colors.textDim,
    fontSize: 12,
  },
});
