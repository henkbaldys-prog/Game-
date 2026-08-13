import type { GameConfig, KnowledgeEntry } from '../../types';
import {
  getVerifiedWardogsKnowledge,
  getWardogsKnowledge as loadAllWardogsKnowledge,
  wardogsKnowledgePackage,
} from './knowledge';

export {
  getVerifiedWardogsKnowledge,
  wardogsKnowledgePackage,
} from './knowledge';

export const wardogsConfig: GameConfig = {
  slug: 'wardogs',
  name: 'Wardogs',
  version: wardogsKnowledgePackage.gameVersion,
  greetingName: 'Wardogs Coach',
  features: {
    combat: true,
    inventory: true,
    crafting: true,
    exploration: true,
    meta: true,
    vision: true,
  },
  knowledgePackageId: wardogsKnowledgePackage.packageId,
};

/** Full package (includes unverified for tooling). AI retrieval filters verified-only. */
export function getWardogsKnowledge(): KnowledgeEntry[] {
  return loadAllWardogsKnowledge();
}

export const wardogsGame = {
  config: wardogsConfig,
  getKnowledge: getWardogsKnowledge,
  getVerifiedKnowledge: getVerifiedWardogsKnowledge,
  package: wardogsKnowledgePackage,
};
