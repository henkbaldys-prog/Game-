import OpenAI from 'openai';
import { appConfig } from '../../config/env';
import { retrieveKnowledge } from '../rag/retriever';
import type { Citation } from '../../types';

export interface VisionAnalysis {
  summary: string;
  findings: string[];
  recommendations: string[];
  citations: Citation[];
  raw?: string;
}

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

export async function analyzeScreenshot(input: {
  gameSlug: string;
  imageBase64: string;
  mimeType?: string;
  goal?: string;
}): Promise<VisionAnalysis> {
  const knowledge = retrieveKnowledge(
    input.gameSlug,
    input.goal ?? 'loadout equipment weapons inventory stats',
    { imageHint: true, mode: 'analyzer', limit: 8, verifiedOnly: true },
  );

  const citations: Citation[] = knowledge
    .filter((k) => k.verified)
    .map((k) => ({
      entryId: k.id,
      title: k.title,
      category: k.category,
      verified: true,
    }));

  if (!citations.length) {
    return {
      summary:
        "I don't know enough verified Wardogs gear data to analyze this screenshot confidently.",
      findings: [],
      recommendations: [
        'Ask about a known weapon, enemy, or craft from the verified knowledge base.',
      ],
      citations: [],
      raw: 'No verified knowledge matched.',
    };
  }

  const openai = getClient();
  if (!openai || appConfig.isDemoMode) {
    return mockVision(citations);
  }

  try {
    const knowledgeBlock = knowledge
      .map((k) => `${k.title}: ${k.summary}`)
      .join('\n');

    const completion = await openai.chat.completions.create({
      model: appConfig.visionModel,
      temperature: 0.2,
      messages: [
        {
          role: 'system',
          content: [
            'Analyze this game screenshot for weapons, equipment, inventory, stats, enemies, maps, resources.',
            'Only assert facts supported by the image AND the verified knowledge block.',
            'If unsure or not in verified knowledge, say you do not know. Never invent.',
            `Verified knowledge:\n${knowledgeBlock}`,
          ].join('\n'),
        },
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: input.goal ?? 'Analyze my current loadout and suggest improvements.',
            },
            {
              type: 'image_url',
              image_url: {
                url: `data:${input.mimeType ?? 'image/jpeg'};base64,${input.imageBase64}`,
              },
            },
          ],
        },
      ],
    });

    const raw = completion.choices[0]?.message?.content?.trim() ?? '';
    return {
      summary: raw.split('\n')[0] || 'Screenshot analyzed.',
      findings: raw
        .split('\n')
        .map((l) => l.replace(/^[-*•\d.\s]+/, '').trim())
        .filter(Boolean)
        .slice(1, 6),
      recommendations: extractRecommendations(raw),
      citations,
      raw,
    };
  } catch {
    return mockVision(citations);
  }
}

function extractRecommendations(raw: string): string[] {
  const lines = raw.split('\n').map((l) => l.trim());
  const recs = lines.filter((l) => /^\d+\./.test(l) || /recommend|replace|upgrade|save/i.test(l));
  return (recs.length ? recs : lines.slice(-3)).map((l) => l.replace(/^[-*•\d.\s]+/, ''));
}

function mockVision(citations: Citation[]): VisionAnalysis {
  return {
    summary:
      'Your current loadout is strong for close range but weak against armored enemies.',
    findings: [
      'Primary appears tuned for high RoF / close range',
      'Armor penetration looks insufficient for plated bosses',
      'Inventory has room to prioritize AP ammo materials',
    ],
    recommendations: [
      'Replace or supplement weapon X with Breach Marksman Rifle',
      'Upgrade attachment Y toward AP rounds',
      'Save currency for item Z (Pulse Carbine frame)',
    ],
    citations,
    raw: 'Demo vision analysis using verified Wardogs arsenal context.',
  };
}
