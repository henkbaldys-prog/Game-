import { BaseAgent } from '../base/BaseAgent';
import type { AgentRequest, AgentResult } from '../../types';

export class MetaAgent extends BaseAgent {
  readonly id = 'meta' as const;
  readonly label = 'Meta Agent';
  readonly systemPrompt =
    'Meta specialist. Use only verified patch notes and current strategies. Never invent balance claims.';

  canHandle(request: AgentRequest): number {
    const q = request.message.toLowerCase();
    const keys = ['patch', 'meta', 'nerf', 'buff', 'update', 'balance', 'season', 'current'];
    return keys.some((k) => q.includes(k)) ? 0.85 : 0.08;
  }

  async run(request: AgentRequest): Promise<AgentResult> {
    const patches = this.verifiedOnly(request.knowledge).filter((k) => k.category === 'patch');
    const strategies = this.verifiedOnly(request.knowledge).filter(
      (k) => k.category === 'strategy',
    );

    if (!patches.length && !strategies.length) {
      return this.unknownResult(this.id);
    }

    const parts: string[] = ['Current meta (verified only):'];
    if (patches.length) {
      parts.push(
        patches
          .map((p) => {
            const changes = Array.isArray(p.content.changes)
              ? (p.content.changes as string[]).map((c) => `  - ${c}`).join('\n')
              : '';
            return `• **${p.title}**: ${p.summary}${changes ? `\n${changes}` : ''}`;
          })
          .join('\n\n'),
      );
    }
    if (strategies.length) {
      parts.push(
        'Active verified strategies:',
        ...strategies.map((s) => `• ${s.title}: ${s.summary}`),
      );
    }

    return {
      agentId: this.id,
      content: parts.join('\n'),
      confidence: 0.88,
      citations: this.toCitations([...patches, ...strategies]),
    };
  }
}
