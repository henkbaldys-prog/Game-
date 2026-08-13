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
import { retrieveKnowledgeDetailed } from '../services/rag/retriever';
import { refineWithLLM } from '../services/ai/chatService';
import { UNKNOWN_ANSWER } from '../games/wardogs/knowledge/schema';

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
    const greeting =
      isGreeting(request.message) &&
      request.history.filter((m) => m.role !== 'system').length === 0;

    if (greeting) {
      return {
        content: `Hi, I'm your AI Game Coach. How can I help you?\n\nI answer only from verified **${request.gameSlug}** knowledge — weapons, equipment, enemies, maps, strategies, and crafting. If I don't know, I'll say so.`,
        agentsUsed: ['general'],
        citations: [],
        unknownClaims: [],
        sessionPatch: { lastAgents: ['general'] },
      };
    }

    const retrieval = retrieveKnowledgeDetailed(request.gameSlug, request.message, {
      imageHint: Boolean(request.imageBase64),
      mode: request.mode,
      verifiedOnly: true,
    });

    const fullRequest: AgentRequest = { ...request, knowledge: retrieval.entries };

    if (!retrieval.matched) {
      return {
        content: UNKNOWN_ANSWER,
        agentsUsed: ['factChecker'],
        citations: [],
        unknownClaims: [retrieval.reason ?? 'No verified match'],
        sessionPatch: {
          lastAgents: ['factChecker'],
          notes: [`Unresolved: ${retrieval.reason ?? 'unknown'}`],
        },
      };
    }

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
    const checked = this.factChecker.check(merged, retrieval.entries, {
      matched: retrieval.matched,
    });

    let content = checked.content;
    if (checked.passed) {
      content = await refineWithLLM({
        userMessage: request.message,
        draft: content,
        gameSlug: request.gameSlug,
        citations: checked.citations,
        mode: request.mode,
        verifiedOnly: true,
      });
    }

    return {
      content,
      agentsUsed: checked.passed
        ? [...results.map((r) => r.agentId), 'factChecker']
        : ['factChecker'],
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
  const known = results.filter(
    (r) => r.confidence > 0 && r.content !== UNKNOWN_ANSWER && !r.content.startsWith("I don't know"),
  );
  const usable = known.length ? known : results;
  if (usable.length === 1) return usable[0];
  const content = usable.map((r) => r.content).join('\n\n');
  const citations = usable.flatMap((r) => r.citations);
  const confidence =
    usable.reduce((sum, r) => sum + r.confidence, 0) / Math.max(usable.length, 1);
  return {
    agentId: usable[0].agentId,
    content,
    confidence,
    citations,
    suggestedFollowUps: usable.flatMap((r) => r.suggestedFollowUps ?? []).slice(0, 3),
  };
}

export const orchestrator = new AgentOrchestrator();
