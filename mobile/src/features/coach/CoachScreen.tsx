import { useRef } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { FadeIn, Layout } from 'react-native-reanimated';
import { useNavigation } from 'expo-router';
import { DrawerActions } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { AiAvatar, type AvatarState } from '../../components/coach/AiAvatar';
import { ChatComposer } from '../../components/coach/ChatComposer';
import { MessageBubble } from '../../components/coach/MessageBubble';
import { AppHeader } from '../../components/layout/AppHeader';
import { HudBackground } from '../../components/layout/HudBackground';
import { EmptyState, SessionLoader } from '../../components/ui/Primitives';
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

function resolveAvatarState(input: {
  listening: boolean;
  transcribing: boolean;
  sending: boolean;
  speaking: boolean;
}): AvatarState {
  if (input.listening) return 'listening';
  if (input.transcribing || input.sending) return 'thinking';
  if (input.speaking) return 'speaking';
  return 'idle';
}

export function CoachScreen({
  mode = 'coach',
  title = 'AI Coach',
  subtitle,
}: Props) {
  const navigation = useNavigation();
  const { activeGameSlug, voiceEnabled, setVoiceEnabled } = useAppState();
  const game = getGame(activeGameSlug).config;
  const listRef = useRef<FlatList>(null);
  const {
    messages,
    loading,
    sending,
    speaking,
    error,
    sendMessage,
    clearSession,
    interrupt,
  } = useCoachChat(mode);
  const voice = useVoiceInput();

  const listening = voice.status === 'listening';
  const transcribing = voice.status === 'transcribing';
  const avatarState = resolveAvatarState({
    listening,
    transcribing,
    sending,
    speaking,
  });
  const hasConversation = messages.length > 0;
  const hudIntensity = listening
    ? 'listening'
    : sending || transcribing
      ? 'thinking'
      : 'normal';

  return (
    <HudBackground intensity={hudIntensity}>
      <AppHeader
        title={title}
        onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())}
        rightSlot={
          <View style={styles.headerActions}>
            <Pressable onPress={() => setVoiceEnabled(!voiceEnabled)} hitSlop={10}>
              <Ionicons
                name={voiceEnabled ? 'volume-high' : 'volume-mute'}
                size={20}
                color={voiceEnabled ? colors.cyan : colors.textDim}
              />
            </Pressable>
            <Pressable onPress={clearSession} hitSlop={10}>
              <Ionicons name="refresh" size={18} color={colors.textMuted} />
            </Pressable>
          </View>
        }
      />

      <Animated.View
        layout={Layout.springify().damping(18)}
        style={[styles.presence, hasConversation && styles.presenceCompact]}
      >
        <AiAvatar
          state={avatarState}
          size={hasConversation ? 'compact' : 'large'}
          showStatus
        />
        {!hasConversation ? (
          <Animated.View entering={FadeIn.duration(400)} style={styles.presenceCopy}>
            <Text style={styles.brand}>Game AI Coach</Text>
            <Text style={styles.sub}>
              {subtitle ?? `Your teammate for ${game.name}`}
            </Text>
          </Animated.View>
        ) : (
          <Text style={styles.synced}>{game.name} link active</Text>
        )}
      </Animated.View>

      {loading ? (
        <SessionLoader label="Bringing your coach online…" />
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={hasConversation ? styles.list : styles.listEmpty}
          onContentSizeChange={() =>
            listRef.current?.scrollToEnd({ animated: true })
          }
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <EmptyState
              title="Hi, I'm your AI Game Coach."
              subtitle="How can I help you? Hold the mic — talk naturally about bosses, builds, or crafts. I'm listening."
            />
          }
          renderItem={({ item }) => <MessageBubble message={item} />}
        />
      )}

      {error || voice.error ? (
        <View style={styles.errorBox}>
          <Text style={styles.error}>{error || voice.error}</Text>
        </View>
      ) : null}

      <ChatComposer
        disabled={sending || loading || transcribing}
        sending={sending}
        voiceStatus={voice.status}
        canInterrupt={sending || speaking}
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
  presence: {
    alignItems: 'center',
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  presenceCompact: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.md,
  },
  presenceCopy: {
    alignItems: 'center',
    gap: 4,
  },
  brand: {
    fontFamily: typography.brand,
    color: colors.cyan,
    fontSize: 22,
    letterSpacing: 1.8,
    textTransform: 'uppercase',
  },
  sub: {
    fontFamily: typography.body,
    color: colors.textMuted,
    fontSize: 16,
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
  },
  synced: {
    fontFamily: typography.brandRegular,
    color: colors.textDim,
    fontSize: 10,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    alignSelf: 'center',
  },
  list: {
    paddingVertical: spacing.sm,
    paddingBottom: spacing.xl,
  },
  listEmpty: {
    flexGrow: 1,
  },
  errorBox: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.xs,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.35)',
    backgroundColor: 'rgba(248, 113, 113, 0.08)',
  },
  error: {
    color: colors.danger,
    fontFamily: typography.body,
    textAlign: 'center',
    fontSize: 14,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
});
