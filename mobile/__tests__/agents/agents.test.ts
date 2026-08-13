import { CombatAgent } from '../../src/agents/combat/CombatAgent';
import { CraftingAgent } from '../../src/agents/crafting/CraftingAgent';
import { FactCheckerAgent } from '../../src/agents/factChecker/FactCheckerAgent';
import { AgentOrchestrator } from '../../src/agents/orchestrator';
import type { AgentRequest, ChatMessage, SessionContext } from '../../src/types';
import { getWardogsKnowledge } from '../../src/games/wardogs';

const session: SessionContext = { activeGameSlug: 'wardogs' };

function baseRequest(message: string, mode: AgentRequest['mode'] = 'coach'): AgentRequest {
  return {
    message,
    gameSlug: 'wardogs',
    mode,
    session,
    knowledge: getWardogsKnowledge(),
    history: [] as ChatMessage[],
  };
}

describe('CombatAgent', () => {
  it('handles boss loss queries with verified knowledge', async () => {
    const agent = new CombatAgent();
    const req = baseRequest('I keep losing against this boss Iron Hounds');
    expect(agent.canHandle(req)).toBeGreaterThan(0.5);
    const result = await agent.run(req);
    expect(result.content).toMatch(/Iron Hounds|armor/i);
    expect(result.citations.length).toBeGreaterThan(0);
  });
});

describe('CraftingAgent', () => {
  it('warns against premature crafts in craft mode', async () => {
    const agent = new CraftingAgent();
    const req = baseRequest('Should I craft this weapon now?', 'craft');
    const result = await agent.run(req);
    expect(result.content).toMatch(/Do not craft|12 minutes|Pulse/i);
    expect(result.agentId).toBe('crafting');
  });
});

describe('FactCheckerAgent', () => {
  it('flags low-confidence unverified drafts', () => {
    const checker = new FactCheckerAgent();
    const checked = checker.check(
      {
        agentId: 'combat',
        content: 'This is definitely always true with no sources.',
        confidence: 0.2,
        citations: [],
      },
      [],
    );
    expect(checked.unknownClaims.length).toBeGreaterThan(0);
    expect(checked.content.toLowerCase()).not.toContain('definitely always');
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
  });
});
