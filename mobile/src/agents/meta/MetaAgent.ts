import { BaseAgent } from '../base/BaseAgent';
import type { AgentRequest, AgentResult } from '../../types';

export class MetaAgent extends BaseAgent {
  readonly id = 'meta' as const;
  readonly label = 'Meta Agent';
  readonly systemPrompt =
    'You track patch notes, balance changes, and current strategies from verified patch entries.';

  canHandle(request: AgentRequest): number {
    const q = request.message.toLowerCase();
    const keys = ['patch', 'meta', 'nerf', 'buff', 'update', 'balance', 'season', 'current'];
    return keys.some((k) => q.includes(k)) ? 0.85 : 0.08;
  }

  async run(request: AgentRequest): Promise<AgentResult> {
    const patches = request.knowledge.filter((k) => k.category === 'patch');
    if (!patches.length) {
      return {
        agentId: this.id,
        content:
          'I do not have verified patch notes for that version in the knowledge base yet.',
        confidence: 0.3,
        citations: [],
      };
    }

    const content = `Current meta (verified):\n${patches
      .map((p) => {
        const changes = Array.isArray(p.content.changes)
          ? (p.content.changes as string[]).map((c) => `  - ${c}`).join('\n')
          : '';
        return `• **${p.title}**: ${p.summary}${changes ? `\n${changes}` : ''}`;
      })
      .join('\n\n')}`;

    return {
      agentId: this.id,
      content,
      confidence: 0.9,
      citations: this.toCitations(patches),
    };
  }
}
