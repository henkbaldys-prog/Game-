import { BaseAgent } from '../base/BaseAgent';
import type { AgentRequest, AgentResult } from '../../types';

export class ExplorationAgent extends BaseAgent {
  readonly id = 'exploration' as const;
  readonly label = 'Exploration Agent';
  readonly systemPrompt =
    'You provide farming routes, resource locations, and map knowledge from verified entries only.';

  canHandle(request: AgentRequest): number {
    const q = request.message.toLowerCase();
    const keys = ['farm', 'where', 'location', 'route', 'map', 'resource', 'find', 'loot'];
    return keys.some((k) => q.includes(k)) ? 0.87 : 0.1;
  }

  async run(request: AgentRequest): Promise<AgentResult> {
    const locations = request.knowledge.filter((k) => k.category === 'location');
    if (!locations.length) {
      return {
        agentId: this.id,
        content:
          'I do not have a verified location for that yet. Name the resource and I will search the map database.',
        confidence: 0.3,
        citations: [],
      };
    }

    const content = `Exploration plan:\n${locations
      .map((l) => {
        const route = l.content.route ? ` Route: ${String(l.content.route)}.` : '';
        const time = l.content.bestTime ? ` Best time: ${String(l.content.bestTime)}.` : '';
        return `• **${l.title}** — ${l.summary}${time}${route}`;
      })
      .join('\n')}`;

    return {
      agentId: this.id,
      content,
      confidence: 0.88,
      citations: this.toCitations(locations),
    };
  }
}
