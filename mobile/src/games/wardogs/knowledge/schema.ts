/**
 * Structured Wardogs knowledge schemas.
 * Agents and RAG may only cite entries with verified === true.
 */

export type KnowledgeDomain =
  | 'weapons'
  | 'equipment'
  | 'enemies'
  | 'maps'
  | 'strategies'
  | 'crafting';

export type VerificationStatus = 'verified' | 'unverified' | 'deprecated';

export interface KnowledgeMeta {
  id: string;
  slug: string;
  name: string;
  summary: string;
  tags: string[];
  /** Only verified records may be used in AI answers. */
  verification: VerificationStatus;
  source: string;
  gameVersion: string;
  updatedAt: string;
}

export interface WeaponRecord extends KnowledgeMeta {
  domain: 'weapons';
  class: 'smg' | 'rifle' | 'marksman' | 'shotgun' | 'heavy' | 'sidearm' | 'energy';
  range: 'close' | 'mid' | 'long';
  dps: 'low' | 'medium' | 'high';
  armorPenetration: 'none' | 'low' | 'medium' | 'high';
  ammoType: string;
  attachments: string[];
  strengths: string[];
  weaknesses: string[];
  recommendedVs: string[];
}

export interface EquipmentRecord extends KnowledgeMeta {
  domain: 'equipment';
  slot: 'helmet' | 'chest' | 'gloves' | 'boots' | 'backpack' | 'utility' | 'implant';
  rarity: 'common' | 'uncommon' | 'rare' | 'epic';
  bonuses: string[];
  setBonus?: string;
  counters?: string[];
}

export interface EnemyRecord extends KnowledgeMeta {
  domain: 'enemies';
  type: 'trash' | 'elite' | 'boss' | 'patrol';
  threat: 'low' | 'medium' | 'high' | 'extreme';
  weaknesses: string[];
  resistances: string[];
  phases?: number;
  attackPatterns: string[];
  tactics: string[];
  drops?: string[];
}

export interface MapRecord extends KnowledgeMeta {
  domain: 'maps';
  region: string;
  threat: 'low' | 'medium' | 'high' | 'extreme';
  resources: string[];
  bestTime?: 'day' | 'dusk' | 'night';
  routes: string[];
  enemiesCommon: string[];
  extractTips?: string[];
}

export interface StrategyRecord extends KnowledgeMeta {
  domain: 'strategies';
  context: 'boss' | 'farming' | 'loadout' | 'progression' | 'survival';
  relatedSlugs: string[];
  steps: string[];
  avoid: string[];
  prerequisites?: string[];
}

export interface CraftingRecord extends KnowledgeMeta {
  domain: 'crafting';
  station: string;
  inputs: Array<{ itemSlug: string; qty: number }>;
  output: { itemSlug: string; qty: number };
  unlockMinutesFromBench?: number;
  efficiencyNotes: string[];
  doNotWasteOn?: string[];
}

export type WardogsKnowledgeRecord =
  | WeaponRecord
  | EquipmentRecord
  | EnemyRecord
  | MapRecord
  | StrategyRecord
  | CraftingRecord;

export interface WardogsKnowledgePackage {
  gameSlug: 'wardogs';
  packageId: string;
  gameVersion: string;
  weapons: WeaponRecord[];
  equipment: EquipmentRecord[];
  enemies: EnemyRecord[];
  maps: MapRecord[];
  strategies: StrategyRecord[];
  crafting: CraftingRecord[];
}

export const UNKNOWN_ANSWER =
  "I don't know that from the verified Wardogs knowledge base yet. I won't invent game details — share more context or ask about a known weapon, enemy, map, craft, or strategy.";
