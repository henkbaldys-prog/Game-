import { retrieveKnowledge } from '../../src/services/rag/retriever';
import { getGame, listGames, registerGame } from '../../src/games/registry';
import type { GamePackage } from '../../src/games/registry';

describe('RAG retriever', () => {
  it('returns Iron Hounds for boss queries', () => {
    const hits = retrieveKnowledge('wardogs', 'how do I beat Iron Hounds boss');
    expect(hits.some((h) => h.slug === 'iron-hounds')).toBe(true);
    expect(hits.every((h) => h.verified)).toBe(true);
  });

  it('boosts recipes in craft mode', () => {
    const hits = retrieveKnowledge('wardogs', 'optimize my resources', {
      mode: 'craft',
    });
    expect(hits.some((h) => h.category === 'recipe')).toBe(true);
  });
});

describe('Game registry', () => {
  it('includes Wardogs by default', () => {
    const games = listGames();
    expect(games.some((g) => g.slug === 'wardogs')).toBe(true);
    expect(getGame('wardogs').config.name).toBe('Wardogs');
  });

  it('supports registering future games without app rebuild contract', () => {
    const fake: GamePackage = {
      config: {
        slug: 'future-game',
        name: 'Future Game',
        version: '0.1.0',
        greetingName: 'Future Coach',
        features: {
          combat: true,
          inventory: true,
          crafting: false,
          exploration: true,
          meta: true,
          vision: true,
        },
        knowledgePackageId: 'future-local',
      },
      getKnowledge: () => [],
    };
    registerGame(fake);
    expect(getGame('future-game').config.name).toBe('Future Game');
  });
});
