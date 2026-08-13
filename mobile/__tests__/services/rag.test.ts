import {
  retrieveKnowledge,
  retrieveKnowledgeDetailed,
} from '../../src/services/rag/retriever';
import { getGame, listGames, registerGame } from '../../src/games/registry';
import type { GamePackage } from '../../src/games/registry';
import {
  getVerifiedWardogsKnowledge,
  wardogsKnowledgePackage,
} from '../../src/games/wardogs';
import { getAllWardogsRecords } from '../../src/games/wardogs/knowledge';

describe('Wardogs structured knowledge package', () => {
  it('includes all six domains', () => {
    const pkg = wardogsKnowledgePackage;
    expect(pkg.weapons.length).toBeGreaterThan(0);
    expect(pkg.equipment.length).toBeGreaterThan(0);
    expect(pkg.enemies.length).toBeGreaterThan(0);
    expect(pkg.maps.length).toBeGreaterThan(0);
    expect(pkg.strategies.length).toBeGreaterThan(0);
    expect(pkg.crafting.length).toBeGreaterThan(0);
  });

  it('excludes unverified records from verified corpus', () => {
    const all = getAllWardogsRecords();
    const verified = getVerifiedWardogsKnowledge();
    expect(all.some((r) => r.verification === 'unverified')).toBe(true);
    expect(verified.every((e) => e.verified)).toBe(true);
    expect(verified.some((e) => e.slug === 'mythic-frame-rumor')).toBe(false);
  });
});

describe('RAG retriever', () => {
  it('returns Iron Hounds for boss queries', () => {
    const hits = retrieveKnowledge('wardogs', 'how do I beat Iron Hounds boss');
    expect(hits.some((h) => h.slug.includes('iron-hounds'))).toBe(true);
    expect(hits.every((h) => h.verified)).toBe(true);
  });

  it('boosts recipes in craft mode', () => {
    const hits = retrieveKnowledge('wardogs', 'optimize my resources craft pulse', {
      mode: 'craft',
    });
    expect(hits.some((h) => h.category === 'recipe' || h.category === 'strategy')).toBe(true);
  });

  it('returns no match for unknown topics instead of inventing', () => {
    const result = retrieveKnowledgeDetailed(
      'wardogs',
      'xyzzy plugh skybox fog density zone Q',
    );
    expect(result.matched).toBe(false);
    expect(result.entries).toHaveLength(0);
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
