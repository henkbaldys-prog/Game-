import type { KnowledgeEntry } from '../../../types';

const GAME_ID = 'wardogs';

function entry(
  partial: Omit<KnowledgeEntry, 'gameId' | 'verified'> & { verified?: boolean },
): KnowledgeEntry {
  return {
    gameId: GAME_ID,
    verified: partial.verified ?? true,
    ...partial,
  };
}

/**
 * Local Wardogs knowledge package.
 * Expandable without touching app UI — swap or extend this module / Supabase seed.
 */
export const wardogsKnowledge: KnowledgeEntry[] = [
  entry({
    id: 'wd-boss-iron-hounds',
    category: 'boss',
    slug: 'iron-hounds',
    title: 'Iron Hounds',
    summary:
      'Armored pack boss. Weak to explosive and armor-piercing rounds. Avoid prolonged mid-range trades.',
    content: {
      phases: 2,
      weaknesses: ['explosive', 'armor-piercing'],
      resistances: ['light-ballistic'],
      tips: [
        'Break armor plates before committing DPS',
        'Use cover between lunges',
        'Razor SMG underperforms after plates drop if you lack AP ammo',
      ],
    },
    tags: ['boss', 'armor', 'midgame'],
    source: 'wardogs-official-codex',
    version: '1.2.0',
  }),
  entry({
    id: 'wd-boss-ash-wraith',
    category: 'boss',
    slug: 'ash-wraith',
    title: 'Ash Wraith',
    summary:
      'Fast aerial boss. Punish after dive attacks. Fire and shock status excel; heavy armor is wasteful.',
    content: {
      phases: 3,
      weaknesses: ['fire', 'shock'],
      resistances: ['kinetic-armor'],
      tips: ['Strafe during dive telegraph', 'Save burst for grounded recovery window'],
    },
    tags: ['boss', 'aerial', 'late'],
    source: 'wardogs-official-codex',
    version: '1.2.0',
  }),
  entry({
    id: 'wd-weapon-razor-smg',
    category: 'weapon',
    slug: 'razor-smg',
    title: 'Razor SMG',
    summary:
      'High RoF close-range SMG. Strong vs unarmored targets, weak vs heavy armor.',
    content: {
      range: 'close',
      dps: 'high',
      armorPenetration: 'low',
      attachments: ['compensator', 'laser'],
    },
    tags: ['weapon', 'smg', 'close'],
    source: 'wardogs-arsenal',
    version: '1.2.0',
  }),
  entry({
    id: 'wd-weapon-breach-marksman',
    category: 'weapon',
    slug: 'breach-marksman',
    title: 'Breach Marksman Rifle',
    summary:
      'Mid-range armor-piercing rifle. Recommended vs Iron Hounds and armored patrols.',
    content: {
      range: 'mid',
      dps: 'medium',
      armorPenetration: 'high',
      attachments: ['ap-rounds', 'bipod'],
    },
    tags: ['weapon', 'marksman', 'armor-piercing'],
    source: 'wardogs-arsenal',
    version: '1.2.0',
  }),
  entry({
    id: 'wd-weapon-pulse-carbine',
    category: 'weapon',
    slug: 'pulse-carbine',
    title: 'Pulse Carbine',
    summary:
      'Balanced energy carbine. Unlockable ~12 minutes after basic field bench AP craft path.',
    content: {
      range: 'mid',
      dps: 'high',
      armorPenetration: 'medium',
      unlockHint: 'Available shortly after AP rounds unlock on field bench',
    },
    tags: ['weapon', 'energy', 'mid'],
    source: 'wardogs-arsenal',
    version: '1.2.0',
  }),
  entry({
    id: 'wd-item-scrap-alloy',
    category: 'item',
    slug: 'scrap-alloy',
    title: 'Scrap Alloy',
    summary: 'Common crafting material for ammo and weapon frames.',
    content: { rarity: 'common', stack: 99 },
    tags: ['material', 'crafting'],
    source: 'wardogs-items',
    version: '1.2.0',
  }),
  entry({
    id: 'wd-item-primer-caps',
    category: 'item',
    slug: 'primer-caps',
    title: 'Primer Caps',
    summary: 'Ammo crafting component. Farm at Scrapyard Ridge.',
    content: { rarity: 'uncommon', stack: 50 },
    tags: ['material', 'ammo'],
    source: 'wardogs-items',
    version: '1.2.0',
  }),
  entry({
    id: 'wd-recipe-ap-rounds',
    category: 'recipe',
    slug: 'ap-rounds-craft',
    title: 'AP Rounds',
    summary: 'Craft armor-piercing ammo from scrap alloy and primer caps.',
    content: {
      inputs: [
        { item: 'scrap-alloy', qty: 4 },
        { item: 'primer-caps', qty: 2 },
      ],
      output: { item: 'ap-rounds', qty: 20 },
      station: 'field-bench',
      unlockMinutesFromBench: 12,
      advice: 'Do not sink rare frames into weak SMG ammo before AP unlock.',
    },
    tags: ['crafting', 'ammo'],
    source: 'wardogs-crafting',
    version: '1.2.0',
  }),
  entry({
    id: 'wd-recipe-pulse-frame',
    category: 'recipe',
    slug: 'pulse-carbine-frame',
    title: 'Pulse Carbine Frame',
    summary:
      'Stronger mid-game craft. Often better to wait ~12 minutes than craft an interim SMG upgrade.',
    content: {
      inputs: [
        { item: 'scrap-alloy', qty: 12 },
        { item: 'energy-core', qty: 1 },
      ],
      output: { item: 'pulse-carbine', qty: 1 },
      station: 'field-bench',
      unlockMinutesFromBench: 12,
    },
    tags: ['crafting', 'weapon'],
    source: 'wardogs-crafting',
    version: '1.2.0',
  }),
  entry({
    id: 'wd-location-scrapyard-ridge',
    category: 'location',
    slug: 'scrapyard-ridge',
    title: 'Scrapyard Ridge',
    summary:
      'Best early farm for scrap alloy and primer caps. Night runs increase rare drop chance.',
    content: {
      resources: ['scrap-alloy', 'primer-caps'],
      threat: 'medium',
      bestTime: 'night',
      route: 'North ridge → junk piles → extract at relay',
    },
    tags: ['farming', 'resources'],
    source: 'wardogs-map',
    version: '1.2.0',
  }),
  entry({
    id: 'wd-location-ember-canal',
    category: 'location',
    slug: 'ember-canal',
    title: 'Ember Canal',
    summary: 'Fire-resistant enemy zone. Good energy-core farm for Pulse Carbine.',
    content: {
      resources: ['energy-core', 'shock-gel'],
      threat: 'high',
      bestTime: 'dusk',
    },
    tags: ['farming', 'energy'],
    source: 'wardogs-map',
    version: '1.2.0',
  }),
  entry({
    id: 'wd-patch-1-2-0',
    category: 'patch',
    slug: 'patch-1-2-0',
    title: 'Patch 1.2.0',
    summary:
      'AP ammo crafting unlocks earlier. Iron Hounds armor plate HP increased 8%.',
    content: {
      changes: [
        'AP craft unlock earlier on field bench',
        'Iron Hounds armor plates +8% HP',
        'Razor SMG recoil slightly reduced',
      ],
    },
    tags: ['patch', 'balance'],
    source: 'wardogs-patch-notes',
    version: '1.2.0',
  }),
  entry({
    id: 'wd-mechanic-armor-break',
    category: 'mechanic',
    slug: 'armor-break',
    title: 'Armor Break',
    summary:
      'Armored enemies take reduced ballistic damage until plates shatter. AP and explosives accelerate break.',
    content: {
      rule: 'Prioritize armor break before raw DPS on plated foes',
    },
    tags: ['mechanic', 'combat'],
    source: 'wardogs-systems',
    version: '1.2.0',
  }),
];
