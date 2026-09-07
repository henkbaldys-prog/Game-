import OpenAI from 'openai';
import { appConfig } from '../../config/env';
import type { Citation, ToolMode } from '../../types';

let client: OpenAI | null = null;

function getClient(): OpenAI | null {
  if (!appConfig.openaiApiKey) return null;
  if (!client) {
    client = new OpenAI({
      apiKey: appConfig.openaiApiKey,
      dangerouslyAllowBrowser: true,
    });
  }
  return client;
}

export async function refineWithLLM(input: {
  userMessage: string;
  draft: string;
  gameSlug: string;
  citations: Citation[];
  mode: ToolMode;
  verifiedOnly?: boolean;
}): Promise<string> {
  const openai = getClient();
  if (!openai || appConfig.isDemoMode) {
    return input.draft;
  }

  if (input.verifiedOnly && input.citations.length === 0) {
    return input.draft;
  }

  try {
    const citationBlock = input.citations.length
      ? input.citations.map((c) => `- ${c.title} (${c.category})`).join('\n')
      : 'None';

    const completion = await openai.chat.completions.create({
      model: appConfig.openaiModel,
      temperature: 0.2,
      messages: [
        {
          role: 'system',
          content: [
            'You are Game AI Coach — a Jarvis-like gaming teammate.',
            `Active game: ${input.gameSlug}. Mode: ${input.mode}.`,
            'Rewrite the specialist draft into a concise companion voice.',
            'CRITICAL: Use ONLY facts present in the draft and verified citations.',
            'If a detail is missing, say you do not know. Never invent weapons, stats, maps, crafts, or strategies.',
            'Do not add new proper nouns that are not in the draft/citations.',
            `Verified citations:\n${citationBlock}`,
          ].join('\n'),
        },
        {
          role: 'user',
          content: `Player said: ${input.userMessage}\n\nSpecialist draft:\n${input.draft}`,
        },
      ],
    });

    return completion.choices[0]?.message?.content?.trim() || input.draft;
  } catch {
    return input.draft;
  }
}

export async function streamTokens(
  text: string,
  onToken: (chunk: string) => void,
  signal?: { cancelled: boolean },
): Promise<void> {
  const words = text.split(/(\s+)/);
  for (const word of words) {
    if (signal?.cancelled) break;
    onToken(word);
    await delay(18 + Math.min(word.length * 4, 40));
  }
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
