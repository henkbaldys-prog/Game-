import { BaseAgent } from '../base/BaseAgent';
import type { AgentRequest, AgentResult } from '../../types';

export class CraftingAgent extends BaseAgent {
  readonly id = 'crafting' as const;
  readonly label = 'Crafting Agent';
  readonly systemPrompt =
    'You optimize crafting paths, materials, and what not to waste resources on. Prefer verified recipes.';

  canHandle(request: AgentRequest): number {
    const q = request.message.toLowerCase();
    const keys = ['craft', 'recipe', 'material', 'resource', 'bench', 'upgrade', 'build'];
    return keys.some((k) => q.includes(k)) || request.mode === 'craft' ? 0.92 : 0.1;
  }

  async run(request: AgentRequest): Promise<AgentResult> {
    const recipes = request.knowledge.filter((k) => k.category === 'recipe');
    const pulse = recipes.find((k) => k.slug === 'pulse-carbine-frame');
    const ap = recipes.find((k) => k.slug === 'ap-rounds-craft');

    let content: string;
    if (!recipes.length) {
      content =
        'No verified recipes matched. Tell me the item you want to craft and I will check the knowledge base.';
    } else if (request.mode === 'craft' || /craft|waste|efficient|should i/i.test(request.message)) {
      const wait = Number(
        pulse?.content.unlockMinutesFromBench ?? ap?.content.unlockMinutesFromBench ?? 12,
      );
      content = [
        'Craft optimizer recommendation:',
        '',
        `Do not craft a weak interim weapon yet.`,
        `You are about ${wait} minutes away from unlocking a stronger version (${pulse?.title ?? 'Pulse Carbine Frame'}).`,
        '',
        ap
          ? `Efficient near-term craft: ${ap.title} — ${ap.summary}`
          : 'Prioritize AP ammo materials while you wait.',
        '',
        'What not to waste: rare energy cores on early SMG frames; scrap alloy should go to AP rounds and the upcoming pulse frame.',
        '',
        'Farm next: Scrapyard Ridge for scrap alloy + primer caps, then Ember Canal for an energy core.',
      ].join('\n');
    } else {
      content = `Verified recipes:\n${recipes
        .map((r) => `• ${r.title}: ${r.summary}`)
        .join('\n')}`;
    }

    return {
      agentId: this.id,
      content,
      confidence: recipes.length ? 0.9 : 0.35,
      citations: this.toCitations(recipes.slice(0, 5)),
      suggestedFollowUps: ['What should I farm next?', 'Is Pulse Carbine worth waiting for?'],
    };
  }
}
