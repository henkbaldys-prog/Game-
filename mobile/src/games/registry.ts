import type { GameConfig, KnowledgeEntry } from '../types';
import { wardogsGame } from './wardogs';

export interface GamePackage {
  config: GameConfig;
  getKnowledge: () => KnowledgeEntry[];
}

const registry: Record<string, GamePackage> = {
  [wardogsGame.config.slug]: wardogsGame,
};

export function listGames(): GameConfig[] {
  return Object.values(registry).map((g) => g.config);
}

export function getGame(slug: string): GamePackage {
  const game = registry[slug];
  if (!game) {
    throw new Error(`Game not registered: ${slug}`);
  }
  return game;
}

export function registerGame(game: GamePackage): void {
  registry[game.config.slug] = game;
}

export function getKnowledgeForGame(slug: string): KnowledgeEntry[] {
  return getGame(slug).getKnowledge();
}
