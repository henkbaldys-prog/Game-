import { BaseAgent } from '../base/BaseAgent';
import type { AgentRequest, AgentResult } from '../../types';

export class CombatAgent extends BaseAgent {
  readonly id = 'combat' as const;
  readonly label = 'Combat Agent';
  readonly systemPrompt =
    'You are the Combat specialist. Focus on bosses, weapons, tactics, weaknesses, and fight patterns. Use only provided knowledge.';

  canHandle(request: AgentRequest): number {
    const q = request.message.toLowerCase();
    const keys = [
      'boss',
      'fight',
      'combat',
      'weapon',
      'dps',
      'losing',
      'die',
      'enemy',
      'armor',
      'tactic',
      'weak',
    ];
    return keys.some((k) => q.includes(k)) ? 0.9 : 0.15;
  }

  async run(request: AgentRequest): Promise<AgentResult> {
    const relevant = request.knowledge.filter((k) =>
      ['boss', 'weapon', 'enemy', 'mechanic'].includes(k.category),
    );
    const bosses = relevant.filter((k) => k.category === 'boss');
    const weapons = relevant.filter((k) => k.category === 'weapon');

    let content: string;
    if (!relevant.length) {
      content =
        'I do not have verified combat data for that specific encounter yet. Share a screenshot or the boss/enemy name and I will stick to confirmed info only.';
    } else {
      const bossLine = bosses.length
        ? bosses
            .map((b) => {
              const tips = Array.isArray(b.content.tips)
                ? (b.content.tips as string[]).join(' ')
                : '';
              return `**${b.title}**: ${b.summary}${tips ? ` Tips: ${tips}` : ''}`;
            })
            .join('\n')
        : 'No specific boss matched — applying general combat knowledge from verified entries.';

      const weaponLine = weapons.length
        ? `\n\nWeapon options from the codex:\n${weapons
            .map(
              (w) =>
                `• ${w.title} — ${w.summary} (AP: ${String(w.content.armorPenetration ?? 'n/a')})`,
            )
            .join('\n')}`
        : '';

      content = `Combat read:\n${bossLine}${weaponLine}\n\nPrioritize armor-break tools before raw DPS on plated targets. If you keep losing, show me your loadout and I will refine this.`;
    }

    return {
      agentId: this.id,
      content,
      confidence: relevant.length ? 0.86 : 0.35,
      citations: this.toCitations(relevant.slice(0, 5)),
      suggestedFollowUps: [
        'Show me your current equipment',
        'Where should I farm AP ammo materials?',
      ],
    };
  }
}
