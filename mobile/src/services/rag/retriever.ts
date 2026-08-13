import { getKnowledgeForGame } from '../../games';
import type { KnowledgeEntry, ToolMode } from '../../types';

export interface RetrieveOptions {
  limit?: number;
  mode?: ToolMode;
  imageHint?: boolean;
  /** When true (default), only verified entries are eligible. */
  verifiedOnly?: boolean;
  /** Minimum relevance score; below this returns empty (AI must say unknown). */
  minScore?: number;
}

export interface RetrievalResult {
  entries: KnowledgeEntry[];
  matched: boolean;
  reason?: string;
}

/**
 * Local RAG over structured game knowledge packages.
 * Returns empty when nothing relevant/verified matches — callers must not invent.
 */
export function retrieveKnowledgeDetailed(
  gameSlug: string,
  query: string,
  options: RetrieveOptions = {},
): RetrievalResult {
  const limit = options.limit ?? 6;
  const verifiedOnly = options.verifiedOnly ?? true;
  const minScore = options.minScore ?? 2.25;

  const corpus = getKnowledgeForGame(gameSlug).filter((e) =>
    verifiedOnly ? e.verified : true,
  );
  const tokens = tokenize(query);

  if (!corpus.length) {
    return { entries: [], matched: false, reason: 'No verified knowledge loaded for this game.' };
  }

  const modeBoost: Partial<Record<KnowledgeEntry['category'], number>> = {};
  if (options.mode === 'craft') {
    modeBoost.recipe = 2.5;
    modeBoost.strategy = 1.5;
    modeBoost.location = 1;
    modeBoost.item = 1;
    modeBoost.equipment = 0.5;
  } else if (options.mode === 'analyzer' || options.imageHint) {
    modeBoost.weapon = 2.5;
    modeBoost.equipment = 2;
    modeBoost.item = 1.5;
    modeBoost.enemy = 1;
    modeBoost.strategy = 1;
  }

  const scored = corpus
    .map((entry) => ({
      entry,
      score: scoreEntry(entry, tokens, query) + (modeBoost[entry.category] ?? 0),
    }))
    .filter((s) => s.score >= minScore)
    .sort((a, b) => b.score - a.score);

  if (!scored.length) {
    return {
      entries: [],
      matched: false,
      reason: 'No verified knowledge matched this question.',
    };
  }

  return {
    entries: scored.slice(0, limit).map((s) => s.entry),
    matched: true,
  };
}

export function retrieveKnowledge(
  gameSlug: string,
  query: string,
  options: RetrieveOptions = {},
): KnowledgeEntry[] {
  return retrieveKnowledgeDetailed(gameSlug, query, options).entries;
}

function tokenize(text: string): string[] {
  const stop = new Set([
    'the',
    'and',
    'for',
    'what',
    'whats',
    'with',
    'from',
    'that',
    'this',
    'have',
    'into',
    'about',
    'should',
    'would',
    'could',
    'season',
    'secret',
    'dps',
  ]);
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2 && !stop.has(t));
}

/** Fields used for lexical matching — avoid matching raw schema keys like "dps". */
function entryHaystacks(entry: KnowledgeEntry): {
  full: string;
  title: string;
  slug: string;
  tags: string[];
} {
  const contentText = Object.entries(entry.content)
    .filter(([key]) => !['dps', 'class', 'range', 'slot', 'type', 'domain'].includes(key))
    .map(([, value]) =>
      typeof value === 'string' || typeof value === 'number'
        ? String(value)
        : Array.isArray(value)
          ? value.map(String).join(' ')
          : '',
    )
    .join(' ');

  return {
    full: [entry.title, entry.summary, entry.slug, ...entry.tags, contentText]
      .join(' ')
      .toLowerCase(),
    title: entry.title.toLowerCase(),
    slug: entry.slug.replace(/-/g, ' ').toLowerCase(),
    tags: entry.tags.map((t) => t.toLowerCase()),
  };
}

function containsToken(hay: string, token: string): boolean {
  const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i').test(hay);
}

function scoreEntry(entry: KnowledgeEntry, tokens: string[], raw: string): number {
  const { full, title, slug, tags } = entryHaystacks(entry);

  let base = 0;
  for (const token of tokens) {
    if (containsToken(full, token)) base += 1;
    if (containsToken(title, token)) base += 1.5;
    if (containsToken(slug, token) || entry.slug === token) base += 1.4;
    if (tags.some((t) => containsToken(t, token) || t === token)) base += 1.2;
  }

  if (base <= 0) {
    if (/iron hounds?/i.test(raw) && entry.slug.includes('iron-hounds')) return 5;
    if (/ash wraith/i.test(raw) && entry.slug.includes('ash-wraith')) return 5;
    if (/scrapyard ridge/i.test(raw) && entry.slug.includes('scrapyard')) return 4;
    if (/ember canal/i.test(raw) && entry.slug.includes('ember-canal')) return 4;
    if (/pulse carbine/i.test(raw) && entry.slug.includes('pulse')) return 4;
    return 0;
  }

  let score = base;
  if (entry.verified) score += 0.25;

  if (/iron hounds?/i.test(raw) && entry.slug.includes('iron-hounds')) score += 5;
  if (/ash wraith/i.test(raw) && entry.slug.includes('ash-wraith')) score += 5;
  if (/pulse/i.test(raw) && entry.slug.includes('pulse')) score += 4;
  if (/scrapyard/i.test(raw) && entry.slug.includes('scrapyard')) score += 4;
  if (/ember canal/i.test(raw) && entry.slug.includes('ember-canal')) score += 4;
  if (/patch|meta|update/i.test(raw) && entry.category === 'patch') score += 3;
  if (/craft|recipe/i.test(raw) && entry.category === 'recipe') score += 3;
  if (
    /boss|losing|fight/i.test(raw) &&
    (entry.category === 'enemy' || entry.category === 'strategy' || entry.category === 'boss')
  ) {
    score += 2.5;
  }
  if (/weapon|loadout|\bguns?\b/i.test(raw) && entry.category === 'weapon') score += 2;
  if (/gear|equipment|armor|helmet|chest/i.test(raw) && entry.category === 'equipment')
    score += 2.5;
  if (/map|where|farm|location|route/i.test(raw) && entry.category === 'location') score += 2.5;
  if (/strategy|how (do|should)|tactics/i.test(raw) && entry.category === 'strategy') score += 2.5;

  return score;
}
