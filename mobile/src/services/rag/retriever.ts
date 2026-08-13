import { getKnowledgeForGame } from '../../games';
import type { KnowledgeEntry, ToolMode } from '../../types';

export interface RetrieveOptions {
  limit?: number;
  mode?: ToolMode;
  imageHint?: boolean;
}

/**
 * Lightweight local RAG for MVP.
 * Production path: embed query → similarity search on knowledge_chunks in Supabase.
 */
export function retrieveKnowledge(
  gameSlug: string,
  query: string,
  options: RetrieveOptions = {},
): KnowledgeEntry[] {
  const limit = options.limit ?? 6;
  const corpus = getKnowledgeForGame(gameSlug);
  const tokens = tokenize(query);

  const modeBoost: Partial<Record<KnowledgeEntry['category'], number>> = {};
  if (options.mode === 'craft') {
    modeBoost.recipe = 2;
    modeBoost.location = 1;
    modeBoost.item = 1;
  } else if (options.mode === 'analyzer' || options.imageHint) {
    modeBoost.weapon = 2;
    modeBoost.item = 1.5;
    modeBoost.boss = 1;
  }

  const scored = corpus
    .map((entry) => ({
      entry,
      score: scoreEntry(entry, tokens, query) + (modeBoost[entry.category] ?? 0),
    }))
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);

  if (!scored.length) {
    // Safe fallback: return top verified general entries rather than inventing
    return corpus.filter((e) => e.verified).slice(0, Math.min(3, limit));
  }

  return scored.slice(0, limit).map((s) => s.entry);
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2);
}

function scoreEntry(entry: KnowledgeEntry, tokens: string[], raw: string): number {
  const hay = [
    entry.title,
    entry.summary,
    entry.slug,
    entry.category,
    ...entry.tags,
    JSON.stringify(entry.content),
  ]
    .join(' ')
    .toLowerCase();

  let score = 0;
  for (const token of tokens) {
    if (hay.includes(token)) score += 1;
    if (entry.title.toLowerCase().includes(token)) score += 1.5;
    if (entry.tags.some((t) => t.includes(token))) score += 1.2;
  }

  if (entry.verified) score += 0.25;

  // Phrase hints
  if (/iron hounds?/i.test(raw) && entry.slug.includes('iron-hounds')) score += 5;
  if (/pulse/i.test(raw) && entry.slug.includes('pulse')) score += 4;
  if (/scrapyard/i.test(raw) && entry.slug.includes('scrapyard')) score += 4;
  if (/patch|meta|update/i.test(raw) && entry.category === 'patch') score += 3;
  if (/craft|recipe/i.test(raw) && entry.category === 'recipe') score += 3;
  if (/boss|losing|fight/i.test(raw) && entry.category === 'boss') score += 2.5;

  return score;
}
