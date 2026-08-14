export type AgentId =
  | 'combat'
  | 'inventory'
  | 'crafting'
  | 'exploration'
  | 'meta'
  | 'factChecker'
  | 'general';

export type ToolMode = 'coach' | 'analyzer' | 'craft';

export type InputModality = 'text' | 'voice' | 'screenshot';

export type KnowledgeCategory =
  | 'item'
  | 'weapon'
  | 'equipment'
  | 'boss'
  | 'recipe'
  | 'location'
  | 'patch'
  | 'enemy'
  | 'mechanic'
  | 'strategy';

export interface KnowledgeEntry {
  id: string;
  gameId: string;
  category: KnowledgeCategory;
  slug: string;
  title: string;
  summary: string;
  content: Record<string, unknown>;
  tags: string[];
  verified: boolean;
  source?: string;
  version?: string;
}

export interface Citation {
  entryId: string;
  title: string;
  category: KnowledgeCategory;
  verified: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: string;
  inputModality?: InputModality;
  agentsUsed?: AgentId[];
  citations?: Citation[];
  mediaUrls?: string[];
  streaming?: boolean;
}

export interface SessionContext {
  activeGameSlug: string;
  goals?: string[];
  lastLoadoutSummary?: string;
  lastAgents?: AgentId[];
  notes?: string[];
}

export interface AgentRequest {
  message: string;
  gameSlug: string;
  mode: ToolMode;
  session: SessionContext;
  knowledge: KnowledgeEntry[];
  imageBase64?: string;
  history: ChatMessage[];
}

export interface AgentResult {
  agentId: AgentId;
  content: string;
  confidence: number;
  citations: Citation[];
  suggestedFollowUps?: string[];
}

export interface OrchestratorResult {
  content: string;
  agentsUsed: AgentId[];
  citations: Citation[];
  unknownClaims: string[];
  sessionPatch?: Partial<SessionContext>;
}

export interface GameFeatureFlags {
  combat: boolean;
  inventory: boolean;
  crafting: boolean;
  exploration: boolean;
  meta: boolean;
  vision: boolean;
}

export interface GameConfig {
  slug: string;
  name: string;
  version: string;
  greetingName: string;
  features: GameFeatureFlags;
  knowledgePackageId: string;
}
