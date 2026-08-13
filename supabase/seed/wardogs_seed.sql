-- Seed Wardogs game + sample knowledge (run after 001_initial_schema.sql)

insert into public.games (id, slug, name, version, supported_features, knowledge_sources)
values (
  'a0000000-0000-4000-8000-000000000001',
  'wardogs',
  'Wardogs',
  '1.2.0',
  array['combat', 'inventory', 'crafting', 'exploration', 'meta', 'vision'],
  '[{"type":"package","ref":"games/wardogs/knowledge"}]'::jsonb
)
on conflict (slug) do update set
  version = excluded.version,
  supported_features = excluded.supported_features;

insert into public.knowledge_entries (game_id, category, slug, title, summary, content, tags, verified, source, version)
values
(
  'a0000000-0000-4000-8000-000000000001',
  'boss',
  'iron-hounds',
  'Iron Hounds',
  'Armored pack boss weak to explosive and armor-piercing rounds. Avoid prolonged mid-range trades.',
  '{"phases":2,"weaknesses":["explosive","armor-piercing"],"resistances":["light-ballistic"],"tips":["Break armor plates first","Use cover between lunges"]}'::jsonb,
  array['boss','armor','midgame'],
  true,
  'wardogs-official-codex',
  '1.2.0'
),
(
  'a0000000-0000-4000-8000-000000000001',
  'weapon',
  'razor-smg',
  'Razor SMG',
  'High RoF close-range SMG. Strong vs unarmored, weak vs heavy armor.',
  '{"range":"close","dps":"high","armorPenetration":"low","attachments":["compensator","laser"]}'::jsonb,
  array['weapon','smg','close'],
  true,
  'wardogs-arsenal',
  '1.2.0'
),
(
  'a0000000-0000-4000-8000-000000000001',
  'weapon',
  'breach-marksman',
  'Breach Marksman Rifle',
  'Mid-range armor-piercing rifle. Recommended vs Iron Hounds and armored patrols.',
  '{"range":"mid","dps":"medium","armorPenetration":"high","attachments":["ap-rounds","bipod"]}'::jsonb,
  array['weapon','marksman','armor-piercing'],
  true,
  'wardogs-arsenal',
  '1.2.0'
),
(
  'a0000000-0000-4000-8000-000000000001',
  'recipe',
  'ap-rounds-craft',
  'AP Rounds',
  'Craft armor-piercing ammo from scrap alloy and primer caps.',
  '{"inputs":[{"item":"scrap-alloy","qty":4},{"item":"primer-caps","qty":2}],"output":{"item":"ap-rounds","qty":20},"station":"field-bench","unlockMinutes":12}'::jsonb,
  array['crafting','ammo'],
  true,
  'wardogs-crafting',
  '1.2.0'
),
(
  'a0000000-0000-4000-8000-000000000001',
  'location',
  'scrapyard-ridge',
  'Scrapyard Ridge',
  'Best early farm for scrap alloy and primer caps. Night runs increase rare drop chance.',
  '{"resources":["scrap-alloy","primer-caps"],"threat":"medium","bestTime":"night"}'::jsonb,
  array['farming','resources'],
  true,
  'wardogs-map',
  '1.2.0'
),
(
  'a0000000-0000-4000-8000-000000000001',
  'patch',
  'patch-1-2-0',
  'Patch 1.2.0',
  'Armor-piercing ammo crafting time reduced. Iron Hounds armor plate HP increased 8%.',
  '{"changes":["AP craft unlock earlier","Iron Hounds armor +8%"]}'::jsonb,
  array['patch','balance'],
  true,
  'wardogs-patch-notes',
  '1.2.0'
);
