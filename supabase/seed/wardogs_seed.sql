-- Seed structured Wardogs knowledge (weapons, equipment, enemies, maps, strategies, crafting)
-- Only rows with verified=true may be used by the AI coach.

insert into public.games (id, slug, name, version, supported_features, knowledge_sources)
values (
  'a0000000-0000-4000-8000-000000000001',
  'wardogs',
  'Wardogs',
  '1.2.0',
  array['combat', 'inventory', 'crafting', 'exploration', 'meta', 'vision'],
  '[{"type":"package","ref":"games/wardogs/knowledge","packageId":"wardogs-structured-v1"}]'::jsonb
)
on conflict (slug) do update set
  version = excluded.version,
  supported_features = excluded.supported_features,
  knowledge_sources = excluded.knowledge_sources;

-- Clear prior seed rows for idempotent re-seed of this game
delete from public.knowledge_entries
where game_id = 'a0000000-0000-4000-8000-000000000001';

insert into public.knowledge_entries
  (game_id, category, domain, slug, title, summary, content, tags, verified, source, version)
values
-- weapons
(
  'a0000000-0000-4000-8000-000000000001', 'weapon', 'weapons', 'razor-smg', 'Razor SMG',
  'High RoF close-range SMG. Strong vs unarmored targets, weak vs heavy armor.',
  '{"class":"smg","range":"close","dps":"high","armorPenetration":"low","ammoType":"light-ballistic"}'::jsonb,
  array['weapon','smg','close'], true, 'wardogs-arsenal', '1.2.0'
),
(
  'a0000000-0000-4000-8000-000000000001', 'weapon', 'weapons', 'breach-marksman', 'Breach Marksman Rifle',
  'Mid-range armor-piercing rifle. Recommended vs Iron Hounds and armored patrols.',
  '{"class":"marksman","range":"mid","dps":"medium","armorPenetration":"high","ammoType":"ap-rounds"}'::jsonb,
  array['weapon','marksman','armor-piercing'], true, 'wardogs-arsenal', '1.2.0'
),
(
  'a0000000-0000-4000-8000-000000000001', 'weapon', 'weapons', 'pulse-carbine', 'Pulse Carbine',
  'Balanced energy carbine. Strong mid-game upgrade after field-bench progression.',
  '{"class":"energy","range":"mid","dps":"high","armorPenetration":"medium","ammoType":"energy-cell"}'::jsonb,
  array['weapon','energy','mid'], true, 'wardogs-arsenal', '1.2.0'
),
-- equipment
(
  'a0000000-0000-4000-8000-000000000001', 'equipment', 'equipment', 'plated-chest', 'Plated Chest Rig',
  'Heavy chest armor that reduces ballistic damage. Slows dodge window.',
  '{"slot":"chest","rarity":"rare","bonuses":["-18% ballistic damage taken","+1 armor plate"]}'::jsonb,
  array['equipment','chest','armor'], true, 'wardogs-gear', '1.2.0'
),
(
  'a0000000-0000-4000-8000-000000000001', 'equipment', 'equipment', 'shock-injector', 'Shock Injector',
  'Utility injector that briefly boosts shock damage. Useful vs Ash Wraith.',
  '{"slot":"utility","rarity":"rare","bonuses":["+25% shock damage for 8s"]}'::jsonb,
  array['equipment','utility','shock'], true, 'wardogs-gear', '1.2.0'
),
-- enemies
(
  'a0000000-0000-4000-8000-000000000001', 'enemy', 'enemies', 'iron-hounds', 'Iron Hounds',
  'Armored pack boss. Weak to explosive and armor-piercing rounds.',
  '{"type":"boss","threat":"high","weaknesses":["explosive","armor-piercing"],"resistances":["light-ballistic"],"phases":2}'::jsonb,
  array['enemy','boss','armor'], true, 'wardogs-official-codex', '1.2.0'
),
(
  'a0000000-0000-4000-8000-000000000001', 'enemy', 'enemies', 'ash-wraith', 'Ash Wraith',
  'Fast aerial boss. Fire and shock excel; heavy armor is wasteful.',
  '{"type":"boss","threat":"extreme","weaknesses":["fire","shock"],"resistances":["kinetic-armor"],"phases":3}'::jsonb,
  array['enemy','boss','aerial'], true, 'wardogs-official-codex', '1.2.0'
),
-- maps
(
  'a0000000-0000-4000-8000-000000000001', 'location', 'maps', 'scrapyard-ridge', 'Scrapyard Ridge',
  'Best early farm for scrap alloy and primer caps. Night runs increase rare drop chance.',
  '{"region":"Northern Wastes","threat":"medium","resources":["scrap-alloy","primer-caps"],"bestTime":"night"}'::jsonb,
  array['map','farming','resources'], true, 'wardogs-map', '1.2.0'
),
(
  'a0000000-0000-4000-8000-000000000001', 'location', 'maps', 'ember-canal', 'Ember Canal',
  'High-threat energy farm for energy-core / Pulse Carbine progression.',
  '{"region":"Ash Belt","threat":"high","resources":["energy-core","shock-gel"],"bestTime":"dusk"}'::jsonb,
  array['map','farming','energy'], true, 'wardogs-map', '1.2.0'
),
-- strategies
(
  'a0000000-0000-4000-8000-000000000001', 'strategy', 'strategies', 'iron-hounds-clear', 'Iron Hounds Clear',
  'Verified approach: armor break first, then controlled mid-range DPS.',
  '{"context":"boss","relatedSlugs":["iron-hounds","breach-marksman"],"steps":["Break plates first","Use cover between lunges"]}'::jsonb,
  array['strategy','boss','iron-hounds'], true, 'wardogs-tactics', '1.2.0'
),
(
  'a0000000-0000-4000-8000-000000000001', 'strategy', 'strategies', 'wait-for-pulse-carbine', 'Wait for Pulse Carbine',
  'Do not sink rare frames into weak interim SMG crafts when Pulse Carbine unlock is near.',
  '{"context":"progression","unlockMinutesFromBench":12}'::jsonb,
  array['strategy','progression','crafting'], true, 'wardogs-tactics', '1.2.0'
),
-- crafting
(
  'a0000000-0000-4000-8000-000000000001', 'recipe', 'crafting', 'ap-rounds-craft', 'AP Rounds',
  'Craft armor-piercing ammo from scrap alloy and primer caps.',
  '{"station":"field-bench","inputs":[{"itemSlug":"scrap-alloy","qty":4},{"itemSlug":"primer-caps","qty":2}],"output":{"itemSlug":"ap-rounds","qty":20}}'::jsonb,
  array['crafting','ammo'], true, 'wardogs-crafting', '1.2.0'
),
(
  'a0000000-0000-4000-8000-000000000001', 'recipe', 'crafting', 'pulse-carbine-frame', 'Pulse Carbine Frame',
  'Stronger mid-game craft. Often better to wait ~12 minutes than craft an interim SMG upgrade.',
  '{"station":"field-bench","inputs":[{"itemSlug":"scrap-alloy","qty":12},{"itemSlug":"energy-core","qty":1}],"output":{"itemSlug":"pulse-carbine","qty":1},"unlockMinutesFromBench":12}'::jsonb,
  array['crafting','weapon'], true, 'wardogs-crafting', '1.2.0'
),
-- unverified (must NOT be used by AI)
(
  'a0000000-0000-4000-8000-000000000001', 'recipe', 'crafting', 'mythic-frame-rumor', 'Mythic Frame (Unverified)',
  'Community rumor only. Not confirmed in official crafting data.',
  '{"station":"unknown"}'::jsonb,
  array['crafting','rumor'], false, 'community-rumor', '1.2.0'
);
