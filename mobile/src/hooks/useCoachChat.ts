import { useCallback, useEffect, useRef, useState } from 'react';
import { orchestrator } from '../agents';
import { streamTokens } from '../services/ai/chatService';
import {
  emptyConversation,
  loadConversation,
  saveConversation,
  type ConversationRecord,
} from '../services/conversation/conversationService';
import { speak, stopSpeaking } from '../services/voice/voiceService';
import { useAppState } from '../store/AppState';
import type { ChatMessage, InputModality, ToolMode } from '../types';

function createId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function useCoachChat(mode: ToolMode = 'coach') {
  const { user, activeGameSlug, session, patchSession, voiceEnabled } = useAppState();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversation, setConversation] = useState<ConversationRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cancelRef = useRef({ cancelled: false });

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      const userId = user?.id ?? 'demo-user';
      const record = await loadConversation(userId, activeGameSlug, mode);
      if (!mounted) return;
      setConversation(record);
      setMessages(record.messages);
      patchSession(record.session);
      setLoading(false);
    })().catch((e) => {
      if (!mounted) return;
      setError(e instanceof Error ? e.message : 'Failed to load conversation');
      setConversation(emptyConversation(user?.id ?? 'demo-user', activeGameSlug, mode));
      setLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, [user?.id, activeGameSlug, mode]);

  const persist = useCallback(
    async (nextMessages: ChatMessage[], sessionPatch?: Partial<typeof session>) => {
      const userId = user?.id ?? 'demo-user';
      const base =
        conversation ?? emptyConversation(userId, activeGameSlug, mode);
      const nextSession = { ...base.session, ...session, ...sessionPatch };
      const record: ConversationRecord = {
        ...base,
        messages: nextMessages,
        session: nextSession,
        updatedAt: new Date().toISOString(),
      };
      setConversation(record);
      await saveConversation(userId, record);
    },
    [user?.id, conversation, activeGameSlug, mode, session],
  );

  const sendMessage = useCallback(
    async (text: string, modality: InputModality = 'text', imageBase64?: string) => {
      const trimmed = text.trim();
      if (!trimmed || sending) return;

      setError(null);
      setSending(true);
      stopSpeaking();
      cancelRef.current.cancelled = false;

      const userMessage: ChatMessage = {
        id: createId(),
        role: 'user',
        content: trimmed,
        createdAt: new Date().toISOString(),
        inputModality: modality,
        mediaUrls: imageBase64 ? ['local-screenshot'] : undefined,
      };

      const assistantId = createId();
      const placeholder: ChatMessage = {
        id: assistantId,
        role: 'assistant',
        content: '',
        createdAt: new Date().toISOString(),
        streaming: true,
      };

      const withUser = [...messages, userMessage, placeholder];
      setMessages(withUser);

      try {
        const result = await orchestrator.handle({
          message: trimmed,
          gameSlug: activeGameSlug,
          mode,
          session: { ...session, activeGameSlug },
          history: messages,
          imageBase64,
        });

        if (result.sessionPatch) patchSession(result.sessionPatch);

        let assembled = '';
        await streamTokens(
          result.content,
          (chunk) => {
            assembled += chunk;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? {
                      ...m,
                      content: assembled,
                      agentsUsed: result.agentsUsed,
                      citations: result.citations,
                      streaming: true,
                    }
                  : m,
              ),
            );
          },
          cancelRef.current,
        );

        const finalMessages: ChatMessage[] = withUser.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                content: assembled || result.content,
                agentsUsed: result.agentsUsed,
                citations: result.citations,
                streaming: false,
              }
            : m,
        );
        setMessages(finalMessages);
        await persist(finalMessages, result.sessionPatch);

        if (voiceEnabled) {
          setSpeaking(true);
          speak(assembled || result.content, () => setSpeaking(false));
        }
      } catch (e) {
        const message = e instanceof Error ? e.message : 'Coach failed to respond';
        setError(message);
        setMessages((prev) => prev.filter((m) => m.id !== assistantId));
        setSpeaking(false);
      } finally {
        setSending(false);
      }
    },
    [
      sending,
      messages,
      activeGameSlug,
      mode,
      session,
      patchSession,
      persist,
      voiceEnabled,
    ],
  );

  const clearSession = useCallback(async () => {
    stopSpeaking();
    setSpeaking(false);
    const userId = user?.id ?? 'demo-user';
    const fresh = emptyConversation(userId, activeGameSlug, mode);
    setConversation(fresh);
    setMessages([]);
    await saveConversation(userId, fresh);
  }, [user?.id, activeGameSlug, mode]);

  const interrupt = useCallback(() => {
    cancelRef.current.cancelled = true;
    stopSpeaking();
    setSpeaking(false);
  }, []);

  return {
    messages,
    loading,
    sending,
    speaking,
    error,
    sendMessage,
    clearSession,
    interrupt,
  };
}
