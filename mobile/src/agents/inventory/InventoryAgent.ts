import { BaseAgent } from '../base/BaseAgent';
import type { AgentRequest, AgentResult } from '../../types';

export class InventoryAgent extends BaseAgent {
  readonly id = 'inventory' as const;
  readonly label = 'Inventory Agent';
  readonly systemPrompt =
    'Inventory specialist. Compare equipment and weapons using verified records only.';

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
      'helmet',
      'chest',
    ];
    return keys.some((k) => q.includes(k)) || request.mode === 'analyzer' ? 0.88 : 0.12;
  }

  async run(request: AgentRequest): Promise<AgentResult> {
    const relevant = this.verifiedOnly(request.knowledge).filter((k) =>
      ['item', 'weapon', 'equipment', 'strategy'].includes(k.category),
    );

    if (!relevant.length) {
      return this.unknownResult(this.id);
    }

    const weapons = relevant.filter((k) => k.category === 'weapon');
    const equipment = relevant.filter((k) => k.category === 'equipment');
    const strategies = relevant.filter((k) => k.category === 'strategy');

    const razor = weapons.find((k) => k.slug === 'razor-smg');
    const breach = weapons.find((k) => k.slug === 'breach-marksman');
    const antiArmor = strategies.find((k) => k.slug === 'anti-armor-loadout');

    let content: string;
    if (request.imageBase64 || /screenshot|loadout|equipment/i.test(request.message)) {
      content = [
        'Inventory analysis (verified arsenal & gear):',
        '',
        antiArmor
          ? antiArmor.summary
          : 'Close-range ballistic kits struggle against armored enemies.',
        '',
        'Recommended changes from verified data:',
        `1. ${breach ? `Use ${breach.title} for armor penetration.` : 'Use a verified AP primary from the arsenal.'}`,
        '2. Prefer AP rounds / stability attachments from verified weapon data.',
        `3. ${razor ? `Keep ${razor.title} as a secondary for unarmored clears only.` : 'Keep SMGs for unarmored packs only.'}`,
        equipment.length
          ? `\nVerified gear notes:\n${equipment.map((e) => `• ${e.title}: ${e.summary}`).join('\n')}`
          : '',
      ]
        .filter(Boolean)
        .join('\n');
    } else {
      content = `Verified equipment & weapons:\n${relevant
        .slice(0, 6)
        .map((i) => `• ${i.title}: ${i.summary}`)
        .join('\n')}`;
    }

    return {
      agentId: this.id,
      content,
      confidence: 0.88,
      citations: this.toCitations(relevant.slice(0, 6)),
    };
  }
}
