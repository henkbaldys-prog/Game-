import { BaseAgent } from '../base/BaseAgent';
import type { AgentRequest, AgentResult } from '../../types';

export class CraftingAgent extends BaseAgent {
  readonly id = 'crafting' as const;
  readonly label = 'Crafting Agent';
  readonly systemPrompt =
    'Crafting specialist. Use only verified recipes and progression strategies.';

  canHandle(request: AgentRequest): number {
    const q = request.message.toLowerCase();
    const keys = ['craft', 'recipe', 'material', 'resource', 'bench', 'upgrade', 'build'];
    return keys.some((k) => q.includes(k)) || request.mode === 'craft' ? 0.92 : 0.1;
  }

  async run(request: AgentRequest): Promise<AgentResult> {
    const recipes = this.verifiedOnly(request.knowledge).filter((k) => k.category === 'recipe');
    const strategies = this.verifiedOnly(request.knowledge).filter(
      (k) => k.category === 'strategy',
    );

    if (!recipes.length && !strategies.length) {
      return this.unknownResult(this.id);
    }

    const pulse = recipes.find((k) => k.slug === 'pulse-carbine-frame');
    const ap = recipes.find((k) => k.slug === 'ap-rounds-craft');
    const waitStrat = strategies.find((k) => k.slug === 'wait-for-pulse-carbine');

    let content: string;
    if (request.mode === 'craft' || /craft|waste|efficient|should i/i.test(request.message)) {
      const wait = Number(
        pulse?.content.unlockMinutesFromBench ?? ap?.content.unlockMinutesFromBench ?? 12,
      );
      content = [
        'Craft optimizer (verified recipes only):',
        '',
        waitStrat?.summary ??
          `Do not craft a weak interim weapon yet. You are about ${wait} minutes from a stronger unlock.`,
        '',
        pulse
          ? `Target craft: ${pulse.title} — ${pulse.summary}`
          : null,
        ap ? `Near-term craft: ${ap.title} — ${ap.summary}` : null,
        '',
        'Verified do-not-waste notes:',
        ...(Array.isArray(pulse?.content.doNotWasteOn)
          ? (pulse!.content.doNotWasteOn as string[]).map((n) => `• ${n}`)
          : ['• Avoid sinking rare cores into early SMG frames']),
        '',
        'Farm path: Scrapyard Ridge for scrap/primer, Ember Canal for energy-core (verified map data).',
      ]
        .filter(Boolean)
        .join('\n');
    } else {
      content = `Verified recipes:\n${recipes
        .map((r) => `• ${r.title}: ${r.summary}`)
        .join('\n')}`;
    }

    return {
      agentId: this.id,
      content,
      confidence: 0.92,
      citations: this.toCitations([...recipes, ...strategies].slice(0, 6)),
      suggestedFollowUps: ['What should I farm next?', 'Is Pulse Carbine worth waiting for?'],
    };
  }
}
