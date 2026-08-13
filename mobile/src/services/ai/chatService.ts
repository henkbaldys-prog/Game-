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
}): Promise<string> {
  const openai = getClient();
  if (!openai || appConfig.isDemoMode) {
    return input.draft;
  }

  try {
    const citationBlock = input.citations.length
      ? input.citations.map((c) => `- ${c.title} (${c.category})`).join('\n')
      : 'None';

    const completion = await openai.chat.completions.create({
      model: appConfig.openaiModel,
      temperature: 0.4,
      messages: [
        {
          role: 'system',
          content: [
            'You are Game AI Coach — a Jarvis-like gaming teammate.',
            `Active game: ${input.gameSlug}. Mode: ${input.mode}.`,
            'Rewrite the specialist draft into a concise, confident companion voice.',
            'Never invent game facts. If something is unknown, say so clearly.',
            'Keep structure and recommendations. Prefer short paragraphs and bullets.',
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
