import type {
  AgentId,
  AgentRequest,
  AgentResult,
  Citation,
  KnowledgeEntry,
} from '../../types';

export abstract class BaseAgent {
  abstract readonly id: AgentId;
  abstract readonly label: string;
  abstract readonly systemPrompt: string;

  protected toCitations(entries: KnowledgeEntry[]): Citation[] {
    return entries.map((e) => ({
      entryId: e.id,
      title: e.title,
      category: e.category,
      verified: e.verified,
    }));
  }

  protected formatKnowledge(entries: KnowledgeEntry[]): string {
    if (!entries.length) {
      return 'No verified knowledge snippets matched this query.';
    }
    return entries
      .map(
        (e) =>
          `- [${e.category}] ${e.title}: ${e.summary} | data=${JSON.stringify(e.content)} | verified=${e.verified}`,
      )
      .join('\n');
  }

  abstract canHandle(request: AgentRequest): number;

  abstract run(request: AgentRequest): Promise<AgentResult>;
}
