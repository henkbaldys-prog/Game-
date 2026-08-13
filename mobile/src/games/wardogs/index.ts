import type { GameConfig, KnowledgeEntry } from '../../types';
import { wardogsKnowledge } from './knowledge';

export const wardogsConfig: GameConfig = {
  slug: 'wardogs',
  name: 'Wardogs',
  version: '1.2.0',
  greetingName: 'Wardogs Coach',
  features: {
    combat: true,
    inventory: true,
    crafting: true,
    exploration: true,
    meta: true,
    vision: true,
  },
  knowledgePackageId: 'wardogs-local-v1',
};

export function getWardogsKnowledge(): KnowledgeEntry[] {
  return wardogsKnowledge;
}

export const wardogsGame = {
  config: wardogsConfig,
  getKnowledge: getWardogsKnowledge,
};
