import type { AgentResult, Citation, KnowledgeEntry } from '../../types';
import { UNKNOWN_ANSWER } from '../../games/wardogs/knowledge/schema';

export interface FactCheckResult {
  content: string;
  citations: Citation[];
  unknownClaims: string[];
  passed: boolean;
  usedVerifiedOnly: boolean;
}

/**
 * Fact Checker — AI may only answer from verified knowledge.
 * If nothing verified supports the draft, replace with an explicit unknown.
 */
export class FactCheckerAgent {
  readonly id = 'factChecker' as const;

  check(
    draft: AgentResult,
    knowledge: KnowledgeEntry[],
    options?: { matched?: boolean; isGreeting?: boolean },
  ): FactCheckResult {
    if (options?.isGreeting) {
      return {
        content: draft.content,
        citations: [],
        unknownClaims: [],
        passed: true,
        usedVerifiedOnly: true,
      };
    }

    const verified = knowledge.filter((k) => k.verified);
    const verifiedIds = new Set(verified.map((k) => k.id));
    const verifiedCitations = draft.citations.filter(
      (c) => c.verified && (verifiedIds.has(c.entryId) || verified.some((v) => v.id === c.entryId)),
    );

    const unknownClaims: string[] = [];
    const noMatch = options?.matched === false || verified.length === 0;
    const lowTrust = draft.confidence < 0.5 || verifiedCitations.length === 0;

    if (noMatch || (lowTrust && !hasVerifiedLanguage(draft.content))) {
      unknownClaims.push(
        noMatch ? 'No verified knowledge matched' : 'Draft lacked verified citations',
      );
      return {
        content: UNKNOWN_ANSWER,
        citations: [],
        unknownClaims,
        passed: false,
        usedVerifiedOnly: true,
      };
    }

    let content = draft.content;

    // Strip absolute inventable claims if somehow present without citation support
    if (verifiedCitations.length === 0 && /\b(always|guaranteed|definitely)\b/i.test(content)) {
      content = UNKNOWN_ANSWER;
      unknownClaims.push('Blocked absolute claim without verified citations');
      return {
        content,
        citations: [],
        unknownClaims,
        passed: false,
        usedVerifiedOnly: true,
      };
    }

    if (!/verified|knowledge base|codex|according to/i.test(content)) {
      content = `${content}\n\n_Based only on verified Wardogs knowledge._`;
    }

    return {
      content,
      citations: verifiedCitations,
      unknownClaims,
      passed: true,
      usedVerifiedOnly: true,
    };
  }
}

function hasVerifiedLanguage(content: string): boolean {
  return /do not have verified|don't know|could not verify|I do not know|unknown/i.test(content);
}
