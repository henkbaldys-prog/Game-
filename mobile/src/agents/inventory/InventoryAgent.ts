import { BaseAgent } from '../base/BaseAgent';
import type { AgentRequest, AgentResult } from '../../types';

export class InventoryAgent extends BaseAgent {
  readonly id = 'inventory' as const;
  readonly label = 'Inventory Agent';
  readonly systemPrompt =
    'You analyze equipment and inventory. Compare items, spot weaknesses, recommend upgrades using verified knowledge only.';

  canHandle(request: AgentRequest): number {
    const q = request.message.toLowerCase();
    const keys = [
      'inventory',
      'equipment',
      'loadout',
      'gear',
      'upgrade',
      'compare',
      'item',
      'stat',
      'build',
    ];
    return keys.some((k) => q.includes(k)) || request.mode === 'analyzer'
      ? 0.88
      : 0.12;
  }

  async run(request: AgentRequest): Promise<AgentResult> {
    const relevant = request.knowledge.filter((k) =>
      ['item', 'weapon'].includes(k.category),
    );

    const razor = relevant.find((k) => k.slug === 'razor-smg');
    const breach = relevant.find((k) => k.slug === 'breach-marksman');

    let content: string;
    if (request.imageBase64 || /screenshot|loadout|equipment/i.test(request.message)) {
      content = [
        'Inventory analysis (verified arsenal context):',
        '',
        'Your current loadout reads strong for close range but weak against armored enemies.',
        '',
        'Recommended changes:',
        `1. ${breach ? `Replace or supplement with ${breach.title} for armor penetration.` : 'Add an armor-piercing primary from the verified arsenal.'}`,
        '2. Upgrade attachments toward AP rounds / compensator stability.',
        `3. ${razor ? `Keep ${razor.title} only as a secondary for unarmored clears.` : 'Reserve SMGs for unarmored packs.'}`,
        '',
        'Save currency for mid-tier energy frames instead of sinking into early SMG crafts.',
      ].join('\n');
    } else if (!relevant.length) {
      content =
        'I need a clearer look at your inventory. Upload a screenshot or list your weapons and I will compare them against verified item data.';
    } else {
      content = `Equipment notes from the verified database:\n${relevant
        .slice(0, 4)
        .map((i) => `• ${i.title}: ${i.summary}`)
        .join('\n')}`;
    }

    return {
      agentId: this.id,
      content,
      confidence: relevant.length ? 0.84 : 0.4,
      citations: this.toCitations(relevant.slice(0, 5)),
    };
  }
}
