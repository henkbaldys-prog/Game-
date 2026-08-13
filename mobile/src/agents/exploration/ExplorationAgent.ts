import { BaseAgent } from '../base/BaseAgent';
import type { AgentRequest, AgentResult } from '../../types';

export class ExplorationAgent extends BaseAgent {
  readonly id = 'exploration' as const;
  readonly label = 'Exploration Agent';
  readonly systemPrompt =
    'Exploration specialist. Use only verified maps, routes, and farming strategies.';

  canHandle(request: AgentRequest): number {
    const q = request.message.toLowerCase();
    const keys = ['farm', 'where', 'location', 'route', 'map', 'resource', 'find', 'loot'];
    return keys.some((k) => q.includes(k)) ? 0.87 : 0.1;
  }

  async run(request: AgentRequest): Promise<AgentResult> {
    const locations = this.verifiedOnly(request.knowledge).filter(
      (k) => k.category === 'location',
    );
    const strategies = this.verifiedOnly(request.knowledge).filter(
      (k) => k.category === 'strategy' && /farm|map|route/i.test(k.tags.join(' ')),
    );

    if (!locations.length && !strategies.length) {
      return this.unknownResult(this.id);
    }

    const mapBlock = locations
      .map((l) => {
        const routes = Array.isArray(l.content.routes)
          ? ` Routes: ${(l.content.routes as string[]).join(' | ')}.`
          : l.content.route
            ? ` Route: ${String(l.content.route)}.`
            : '';
        const time = l.content.bestTime ? ` Best time: ${String(l.content.bestTime)}.` : '';
        const resources = Array.isArray(l.content.resources)
          ? ` Resources: ${(l.content.resources as string[]).join(', ')}.`
          : '';
        return `• **${l.title}** — ${l.summary}${time}${resources}${routes}`;
      })
      .join('\n');

    const stratBlock = strategies.length
      ? `\n\nVerified farming strategies:\n${strategies
          .map((s) => `• ${s.title}: ${s.summary}`)
          .join('\n')}`
      : '';

    return {
      agentId: this.id,
      content: `Exploration plan (verified maps only):\n${mapBlock}${stratBlock}`,
      confidence: 0.9,
      citations: this.toCitations([...locations, ...strategies]),
    };
  }
}
