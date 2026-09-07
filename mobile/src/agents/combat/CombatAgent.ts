import { BaseAgent } from '../base/BaseAgent';
import type { AgentRequest, AgentResult } from '../../types';

export class CombatAgent extends BaseAgent {
  readonly id = 'combat' as const;
  readonly label = 'Combat Agent';
  readonly systemPrompt =
    'Combat specialist. Use only verified enemies, weapons, and strategies. Never invent.';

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
      'strategy',
    ];
    return keys.some((k) => q.includes(k)) ? 0.9 : 0.15;
  }

  async run(request: AgentRequest): Promise<AgentResult> {
    const relevant = this.verifiedOnly(request.knowledge).filter((k) =>
      ['boss', 'weapon', 'enemy', 'mechanic', 'strategy'].includes(k.category),
    );

    if (!relevant.length) {
      return this.unknownResult(this.id);
    }

    const enemies = relevant.filter((k) => k.category === 'enemy' || k.category === 'boss');
    const weapons = relevant.filter((k) => k.category === 'weapon');
    const strategies = relevant.filter((k) => k.category === 'strategy');

    const enemyLine = enemies.length
      ? enemies
          .map((b) => {
            const tactics = Array.isArray(b.content.tactics)
              ? (b.content.tactics as string[]).join(' ')
              : Array.isArray(b.content.tips)
                ? (b.content.tips as string[]).join(' ')
                : '';
            const weaknesses = Array.isArray(b.content.weaknesses)
              ? ` Weaknesses: ${(b.content.weaknesses as string[]).join(', ')}.`
              : '';
            return `**${b.title}**: ${b.summary}${weaknesses}${tactics ? ` Tactics: ${tactics}` : ''}`;
          })
          .join('\n')
      : '';

    const weaponLine = weapons.length
      ? `\n\nVerified weapons:\n${weapons
          .map(
            (w) =>
              `• ${w.title} — ${w.summary} (AP: ${String(w.content.armorPenetration ?? 'n/a')})`,
          )
          .join('\n')}`
      : '';

    const strategyLine = strategies.length
      ? `\n\nVerified strategies:\n${strategies
          .map((s) => {
            const steps = Array.isArray(s.content.steps)
              ? (s.content.steps as string[]).map((step) => `  - ${step}`).join('\n')
              : '';
            return `• **${s.title}**: ${s.summary}${steps ? `\n${steps}` : ''}`;
          })
          .join('\n')}`
      : '';

    const content = [
      'Combat read (verified knowledge only):',
      enemyLine || null,
      weaponLine || null,
      strategyLine || null,
      enemies.some((e) => /armor|plated/i.test(e.summary + JSON.stringify(e.content)))
        ? '\nPrioritize armor-break tools before raw DPS on plated targets.'
        : null,
    ]
      .filter(Boolean)
      .join('\n');

    return {
      agentId: this.id,
      content,
      confidence: 0.9,
      citations: this.toCitations(relevant.slice(0, 6)),
      suggestedFollowUps: [
        'What equipment should I bring?',
        'Where should I farm AP ammo materials?',
      ],
    };
  }
}
