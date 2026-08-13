import { CombatAgent } from './combat/CombatAgent';
import { InventoryAgent } from './inventory/InventoryAgent';
import { CraftingAgent } from './crafting/CraftingAgent';
import { ExplorationAgent } from './exploration/ExplorationAgent';
import { MetaAgent } from './meta/MetaAgent';
import { FactCheckerAgent } from './factChecker/FactCheckerAgent';
import type { BaseAgent } from './base/BaseAgent';
import type {
  AgentId,
  AgentRequest,
  AgentResult,
  OrchestratorResult,
  ToolMode,
} from '../types';
import { retrieveKnowledge } from '../services/rag/retriever';
import { refineWithLLM } from '../services/ai/chatService';

const MODE_BIAS: Record<ToolMode, AgentId[]> = {
  coach: ['combat', 'inventory', 'crafting', 'exploration', 'meta'],
  analyzer: ['inventory', 'combat'],
  craft: ['crafting', 'exploration', 'inventory'],
};

export class AgentOrchestrator {
  private agents: BaseAgent[];
  private factChecker = new FactCheckerAgent();

  constructor(agents?: BaseAgent[]) {
    this.agents =
      agents ??
      [
        new CombatAgent(),
        new InventoryAgent(),
        new CraftingAgent(),
        new ExplorationAgent(),
        new MetaAgent(),
      ];
  }

  async handle(request: Omit<AgentRequest, 'knowledge'>): Promise<OrchestratorResult> {
    const knowledge = retrieveKnowledge(request.gameSlug, request.message, {
      imageHint: Boolean(request.imageBase64),
      mode: request.mode,
    });

    const fullRequest: AgentRequest = { ...request, knowledge };

    const scored = this.agents
      .map((agent) => ({
        agent,
        score: agent.canHandle(fullRequest) + modeBonus(agent.id, request.mode),
      }))
      .sort((a, b) => b.score - a.score);

    const primary = scored[0];
    const secondary = scored[1];
    const selected: BaseAgent[] = [primary.agent];
    if (secondary && secondary.score >= 0.55 && secondary.score >= primary.score - 0.25) {
      selected.push(secondary.agent);
    }

    const results: AgentResult[] = [];
    for (const agent of selected) {
      results.push(await agent.run(fullRequest));
    }

    const merged = mergeAgentResults(results);
    const checked = this.factChecker.check(merged, knowledge);

    const greetingBoost =
      isGreeting(request.message) && request.history.filter((m) => m.role !== 'system').length === 0;

    let content = greetingBoost
      ? `Hi, I'm your AI Game Coach. How can I help you?\n\nI am synced to **${request.gameSlug}**. Ask about bosses, builds, crafts, or drop a screenshot.`
      : checked.content;

    content = await refineWithLLM({
      userMessage: request.message,
      draft: content,
      gameSlug: request.gameSlug,
      citations: checked.citations,
      mode: request.mode,
    });

    return {
      content,
      agentsUsed: results.map((r) => r.agentId),
      citations: checked.citations,
      unknownClaims: checked.unknownClaims,
      sessionPatch: {
        lastAgents: results.map((r) => r.agentId),
        notes: checked.unknownClaims.length
          ? [`Unresolved: ${checked.unknownClaims.join('; ')}`]
          : undefined,
      },
    };
  }
}

function modeBonus(id: AgentId, mode: ToolMode): number {
  return MODE_BIAS[mode].includes(id) ? 0.08 : 0;
}

function isGreeting(message: string): boolean {
  return /^(hi|hello|hey|yo|sup)\b/i.test(message.trim()) || message.trim().length < 3;
}

function mergeAgentResults(results: AgentResult[]): AgentResult {
  if (results.length === 1) return results[0];
  const content = results.map((r) => r.content).join('\n\n');
  const citations = results.flatMap((r) => r.citations);
  const confidence =
    results.reduce((sum, r) => sum + r.confidence, 0) / Math.max(results.length, 1);
  return {
    agentId: results[0].agentId,
    content,
    confidence,
    citations,
    suggestedFollowUps: results.flatMap((r) => r.suggestedFollowUps ?? []).slice(0, 3),
  };
}

export const orchestrator = new AgentOrchestrator();
