import type { AgentResult, Citation, KnowledgeEntry } from '../../types';

export interface FactCheckResult {
  content: string;
  citations: Citation[];
  unknownClaims: string[];
  passed: boolean;
}

/**
 * Fact Checker — prefers verified knowledge; marks unknowns instead of inventing.
 */
export class FactCheckerAgent {
  readonly id = 'factChecker' as const;

  check(draft: AgentResult, knowledge: KnowledgeEntry[]): FactCheckResult {
    const verifiedIds = new Set(
      knowledge.filter((k) => k.verified).map((k) => k.id),
    );
    const verifiedCitations = draft.citations.filter((c) => verifiedIds.has(c.entryId) || c.verified);

    const unknownClaims: string[] = [];
    let content = draft.content;

    if (!knowledge.length && draft.confidence < 0.5) {
      unknownClaims.push('No knowledge hits for this query');
      content = `${content}\n\n_I could not verify additional details in the game knowledge base. I will not invent stats or locations._`;
    }

    if (draft.confidence < 0.45 && !/do not have verified|could not verify|unknown/i.test(content)) {
      content = `${content}\n\n_Confidence is low — treat this as incomplete until we confirm it in the knowledge base._`;
      unknownClaims.push('Low confidence response');
    }

    // Strip obviously speculative absolute claims when no citations
    if (!verifiedCitations.length && /\b(always|guaranteed|definitely)\b/i.test(content)) {
      content = content.replace(/\b(always|guaranteed|definitely)\b/gi, 'typically');
      unknownClaims.push('Softened absolute language without citations');
    }

    return {
      content,
      citations: verifiedCitations,
      unknownClaims,
      passed: draft.confidence >= 0.45 || verifiedCitations.length > 0,
    };
  }
}
