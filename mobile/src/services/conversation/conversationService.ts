import AsyncStorage from '@react-native-async-storage/async-storage';
import { getSupabase } from '../supabase/client';
import type { ChatMessage, SessionContext, ToolMode } from '../../types';

const LOCAL_PREFIX = '@game-ai-coach/conversation:';

export interface ConversationRecord {
  id: string;
  title: string;
  gameSlug: string;
  toolMode: ToolMode;
  session: SessionContext;
  messages: ChatMessage[];
  updatedAt: string;
}

function storageKey(userId: string, mode: ToolMode) {
  return `${LOCAL_PREFIX}${userId}:${mode}`;
}

export async function loadConversation(
  userId: string,
  gameSlug: string,
  mode: ToolMode,
): Promise<ConversationRecord> {
  const supabase = getSupabase();
  if (!supabase || userId === 'demo-user') {
    const raw = await AsyncStorage.getItem(storageKey(userId, mode));
    if (raw) return JSON.parse(raw) as ConversationRecord;
    return emptyConversation(userId, gameSlug, mode);
  }

  // Remote path: load latest conversation for mode (simplified)
  const { data: conv } = await supabase
    .from('conversations')
    .select('id, title, session_context, tool_mode, updated_at, games(slug)')
    .eq('user_id', userId)
    .eq('tool_mode', mode)
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!conv) return emptyConversation(userId, gameSlug, mode);

  const { data: messages } = await supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', conv.id)
    .order('created_at', { ascending: true });

  return {
    id: conv.id,
    title: conv.title,
    gameSlug,
    toolMode: mode,
    session: (conv.session_context as SessionContext) ?? {
      activeGameSlug: gameSlug,
    },
    messages: (messages ?? []).map((m) => ({
      id: m.id,
      role: m.role,
      content: m.content,
      createdAt: m.created_at,
      inputModality: m.input_modality,
      agentsUsed: m.agents_used,
      citations: m.citations,
      mediaUrls: m.media_urls,
    })),
    updatedAt: conv.updated_at,
  };
}

export async function saveConversation(
  userId: string,
  record: ConversationRecord,
): Promise<void> {
  await AsyncStorage.setItem(storageKey(userId, record.toolMode), JSON.stringify(record));

  const supabase = getSupabase();
  if (!supabase || userId === 'demo-user') return;

  // Best-effort remote sync; local cache remains source of truth for MVP offline
  await supabase.from('conversations').upsert({
    id: record.id,
    user_id: userId,
    title: record.title,
    tool_mode: record.toolMode,
    session_context: record.session,
    updated_at: new Date().toISOString(),
  });
}

export function emptyConversation(
  _userId: string,
  gameSlug: string,
  mode: ToolMode,
): ConversationRecord {
  return {
    id: `local-${mode}-${Date.now()}`,
    title: mode === 'coach' ? 'AI Coach session' : `${mode} session`,
    gameSlug,
    toolMode: mode,
    session: { activeGameSlug: gameSlug },
    messages: [],
    updatedAt: new Date().toISOString(),
  };
}
