import type {
  AgentId,
  AgentRequest,
  AgentResult,
  Citation,
  KnowledgeEntry,
} from '../../types';
import { UNKNOWN_ANSWER } from '../../games/wardogs/knowledge/schema';

export abstract class BaseAgent {
  abstract readonly id: AgentId;
  abstract readonly label: string;
  abstract readonly systemPrompt: string;

  protected unknownResult(agentId: AgentId): AgentResult {
    return {
      agentId,
      content: UNKNOWN_ANSWER,
      confidence: 0,
      citations: [],
    };
  }

  protected verifiedOnly(entries: KnowledgeEntry[]): KnowledgeEntry[] {
    return entries.filter((e) => e.verified);
  }

  protected toCitations(entries: KnowledgeEntry[]): Citation[] {
    return this.verifiedOnly(entries).map((e) => ({
      entryId: e.id,
      title: e.title,
      category: e.category,
      verified: true,
    }));
  }

  protected formatKnowledge(entries: KnowledgeEntry[]): string {
    const verified = this.verifiedOnly(entries);
    if (!verified.length) {
      return 'No verified knowledge snippets matched this query.';
    }
    return verified
      .map(
        (e) =>
          `- [${e.category}] ${e.title}: ${e.summary} | data=${JSON.stringify(e.content)} | verified=true`,
      )
      .join('\n');
  }

  abstract canHandle(request: AgentRequest): number;

  abstract run(request: AgentRequest): Promise<AgentResult>;
}
