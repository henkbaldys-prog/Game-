import type { KnowledgeCategory, KnowledgeEntry } from '../../../types';
import type {
  CraftingRecord,
  EnemyRecord,
  EquipmentRecord,
  MapRecord,
  StrategyRecord,
  WardogsKnowledgePackage,
  WardogsKnowledgeRecord,
  WeaponRecord,
} from './schema';
import { UNKNOWN_ANSWER } from './schema';

import weapons from './weapons.json';
import equipment from './equipment.json';
import enemies from './enemies.json';
import maps from './maps.json';
import strategies from './strategies.json';
import crafting from './crafting.json';

const GAME_ID = 'wardogs';

export const wardogsKnowledgePackage: WardogsKnowledgePackage = {
  gameSlug: 'wardogs',
  packageId: 'wardogs-structured-v1',
  gameVersion: '1.2.0',
  weapons: weapons as WeaponRecord[],
  equipment: equipment as EquipmentRecord[],
  enemies: enemies as EnemyRecord[],
  maps: maps as MapRecord[],
  strategies: strategies as StrategyRecord[],
  crafting: crafting as CraftingRecord[],
};

const DOMAIN_TO_CATEGORY: Record<WardogsKnowledgeRecord['domain'], KnowledgeCategory> = {
  weapons: 'weapon',
  equipment: 'equipment',
  enemies: 'enemy',
  maps: 'location',
  strategies: 'strategy',
  crafting: 'recipe',
};

function toEntry(record: WardogsKnowledgeRecord): KnowledgeEntry {
  const { id, slug, name, summary, tags, verification, source, gameVersion, domain, ...rest } =
    record;

  return {
    id,
    gameId: GAME_ID,
    category: DOMAIN_TO_CATEGORY[domain],
    slug,
    title: name,
    summary,
    content: { domain, ...rest },
    tags,
    verified: verification === 'verified',
    source,
    version: gameVersion,
  };
}

/** All records flattened for RAG (includes unverified for admin/debug; retriever filters). */
export function getAllWardogsRecords(): WardogsKnowledgeRecord[] {
  const pkg = wardogsKnowledgePackage;
  return [
    ...pkg.weapons,
    ...pkg.equipment,
    ...pkg.enemies,
    ...pkg.maps,
    ...pkg.strategies,
    ...pkg.crafting,
  ];
}

/** Verified-only corpus used by the AI coach. */
export function getVerifiedWardogsRecords(): WardogsKnowledgeRecord[] {
  return getAllWardogsRecords().filter((r) => r.verification === 'verified');
}

export function getWardogsKnowledge(): KnowledgeEntry[] {
  return getAllWardogsRecords().map(toEntry);
}

export function getVerifiedWardogsKnowledge(): KnowledgeEntry[] {
  return getVerifiedWardogsRecords().map(toEntry);
}

export function getWardogsKnowledgeByDomain(
  domain: WardogsKnowledgeRecord['domain'],
): KnowledgeEntry[] {
  return getAllWardogsRecords()
    .filter((r) => r.domain === domain)
    .map(toEntry);
}

export { UNKNOWN_ANSWER };
export type { WardogsKnowledgePackage, WardogsKnowledgeRecord };
