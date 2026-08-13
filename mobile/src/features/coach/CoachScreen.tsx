import { useRef } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from 'expo-router';
import { DrawerActions } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { AiAvatar } from '../../components/coach/AiAvatar';
import { ChatComposer } from '../../components/coach/ChatComposer';
import { MessageBubble } from '../../components/coach/MessageBubble';
import { AppHeader } from '../../components/layout/AppHeader';
import { HudBackground } from '../../components/layout/HudBackground';
import { EmptyState, Muted } from '../../components/ui/Primitives';
import { useCoachChat } from '../../hooks/useCoachChat';
import { useVoiceInput } from '../../hooks/useVoiceInput';
import { useAppState } from '../../store/AppState';
import { colors, spacing, typography } from '../../theme/tokens';
import type { ToolMode } from '../../types';
import { getGame } from '../../games';

type Props = {
  mode?: ToolMode;
  title?: string;
  subtitle?: string;
};

export function CoachScreen({
  mode = 'coach',
  title = 'AI Coach',
  subtitle,
}: Props) {
  const navigation = useNavigation();
  const { activeGameSlug, voiceEnabled, setVoiceEnabled } = useAppState();
  const game = getGame(activeGameSlug).config;
  const listRef = useRef<FlatList>(null);
  const { messages, loading, sending, error, sendMessage, clearSession, interrupt } =
    useCoachChat(mode);
  const voice = useVoiceInput();

  const avatarState = voice.status === 'listening'
    ? 'listening'
    : sending
      ? 'thinking'
      : 'idle';

  return (
    <HudBackground>
      <AppHeader
        title={title}
        onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())}
        rightSlot={
          <View style={styles.headerActions}>
            <Pressable onPress={() => setVoiceEnabled(!voiceEnabled)} hitSlop={10}>
              <Ionicons
                name={voiceEnabled ? 'volume-high' : 'volume-mute'}
                size={22}
                color={voiceEnabled ? colors.cyan : colors.textDim}
              />
            </Pressable>
            <Pressable onPress={clearSession} hitSlop={10}>
              <Ionicons name="refresh" size={20} color={colors.textMuted} />
            </Pressable>
          </View>
        }
      />

      <View style={styles.hero}>
        <AiAvatar state={avatarState} />
        <Text style={styles.brand}>Game AI Coach</Text>
        <Muted style={styles.sub}>
          {subtitle ?? `Synced to ${game.name} · voice-first companion`}
        </Muted>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.cyan} />
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={
            messages.length ? styles.list : styles.listEmpty
          }
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          ListEmptyComponent={
            <EmptyState
              title="Hi, I'm your AI Game Coach."
              subtitle="How can I help you? Hold the mic or type — ask about bosses, builds, crafts, or drop a screenshot in Analyzer."
            />
          }
          renderItem={({ item }) => <MessageBubble message={item} />}
        />
      )}

      {error || voice.error ? (
        <Text style={styles.error}>{error || voice.error}</Text>
      ) : null}

      <ChatComposer
        disabled={sending || loading}
        sending={sending}
        voiceStatus={voice.status}
        onSend={(text) => sendMessage(text, 'text')}
        onMicStart={() => {
          interrupt();
          voice.begin();
        }}
        onMicEnd={async () => {
          const transcript = await voice.finish();
          if (transcript) await sendMessage(transcript, 'voice');
        }}
        onInterrupt={interrupt}
      />
    </HudBackground>
  );
}

const styles = StyleSheet.create({
  hero: {
    alignItems: 'center',
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.xs,
  },
  brand: {
    fontFamily: typography.brand,
    color: colors.cyan,
    fontSize: 20,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  sub: {
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
  },
  list: {
    paddingVertical: spacing.md,
    paddingBottom: spacing.xl,
  },
  listEmpty: {
    flexGrow: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: {
    color: colors.danger,
    fontFamily: typography.body,
    textAlign: 'center',
    paddingHorizontal: spacing.md,
    marginBottom: spacing.xs,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
});
