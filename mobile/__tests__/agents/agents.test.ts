import { CombatAgent } from '../../src/agents/combat/CombatAgent';
import { CraftingAgent } from '../../src/agents/crafting/CraftingAgent';
import { FactCheckerAgent } from '../../src/agents/factChecker/FactCheckerAgent';
import { AgentOrchestrator } from '../../src/agents/orchestrator';
import type { AgentRequest, ChatMessage, SessionContext } from '../../src/types';
import { getVerifiedWardogsKnowledge } from '../../src/games/wardogs';
import { UNKNOWN_ANSWER } from '../../src/games/wardogs/knowledge/schema';

const session: SessionContext = { activeGameSlug: 'wardogs' };

function baseRequest(message: string, mode: AgentRequest['mode'] = 'coach'): AgentRequest {
  return {
    message,
    gameSlug: 'wardogs',
    mode,
    session,
    knowledge: getVerifiedWardogsKnowledge(),
    history: [] as ChatMessage[],
  };
}

describe('CombatAgent', () => {
  it('handles boss loss queries with verified knowledge', async () => {
    const agent = new CombatAgent();
    const req = baseRequest('I keep losing against this boss Iron Hounds');
    // Pass only retrieval-like subset
    req.knowledge = getVerifiedWardogsKnowledge().filter((k) =>
      /iron-hounds|breach|strategy/i.test(k.slug + k.title),
    );
    expect(agent.canHandle(req)).toBeGreaterThan(0.5);
    const result = await agent.run(req);
    expect(result.content).toMatch(/Iron Hounds|armor/i);
    expect(result.citations.length).toBeGreaterThan(0);
    expect(result.citations.every((c) => c.verified)).toBe(true);
  });
});

describe('CraftingAgent', () => {
  it('warns against premature crafts in craft mode', async () => {
    const agent = new CraftingAgent();
    const req = baseRequest('Should I craft this weapon now?', 'craft');
    req.knowledge = getVerifiedWardogsKnowledge().filter((k) =>
      ['recipe', 'strategy'].includes(k.category),
    );
    const result = await agent.run(req);
    expect(result.content).toMatch(/Pulse|wait|AP Rounds|interim/i);
    expect(result.agentId).toBe('crafting');
  });
});

describe('FactCheckerAgent', () => {
  it('returns unknown when draft has no verified support', () => {
    const checker = new FactCheckerAgent();
    const checked = checker.check(
      {
        agentId: 'combat',
        content: 'This is definitely always true with no sources.',
        confidence: 0.2,
        citations: [],
      },
      [],
      { matched: false },
    );
    expect(checked.passed).toBe(false);
    expect(checked.content).toBe(UNKNOWN_ANSWER);
  });
});

describe('AgentOrchestrator', () => {
  it('routes farming questions toward exploration knowledge', async () => {
    const orch = new AgentOrchestrator();
    const result = await orch.handle({
      message: 'Where should I farm primer caps?',
      gameSlug: 'wardogs',
      mode: 'coach',
      session,
      history: [{ id: '1', role: 'user', content: 'hi', createdAt: new Date().toISOString() }],
    });
    expect(result.content).toMatch(/Scrapyard|primer|farm/i);
    expect(result.agentsUsed.length).toBeGreaterThan(0);
    expect(result.citations.every((c) => c.verified)).toBe(true);
  });

  it('admits unknown when knowledge is missing', async () => {
    const orch = new AgentOrchestrator();
    const result = await orch.handle({
      message: 'What is the xyzzy plugh skybox fog density for zone Q?',
      gameSlug: 'wardogs',
      mode: 'coach',
      session,
      history: [{ id: '1', role: 'user', content: 'ready', createdAt: new Date().toISOString() }],
    });
    expect(result.content).toBe(UNKNOWN_ANSWER);
    expect(result.citations).toHaveLength(0);
  });
});
