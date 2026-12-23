# Lucky — Hex Frontier (v0.9.5)

A free local-first, single-player exploration and tactical gacha RPG. Version 0.4 introduces an illustrated artwork library, animated combat playback, explicit target selection, persistent victory/defeat reports, and a day/night cycle. The 120-character roster, starter tutorial, speed-based combat, independent dungeon lengths, and eight affinities remain intact.

## Run

Open index.html in a modern browser, or use Node.js 20+:

```sh
npm start
```

Visit http://127.0.0.1:4173. No dependencies, accounts, purchases, or external network are needed. Idle has a compact view for a second monitor. If updating, run git pull. This version retains the version-3 save key, so existing v0.3 progress remains compatible. Older v1/v2 saves remain separate.

## First adventure: Alderwatch

Choose exactly one of four companions: Leon Hart (Iron Vanguard), Reina Ashford (Ember Duelist), Nerissa Hale (Tide Medic), or Hana Ishikawa (Volt Scout). Your world starts in Alderwatch, with no Fate, a little gold, and healing supplies. Starter choices are permanent for the world. Guaranteed level-1 practice encounters are at (1,0), (2,0), (0,1), and (-1,1); the Copperwood starting region has gentler normal encounters. Accept Training patrol and First provisions at the town board, win two practice encounters and gather four materials west of town, turn in both quests for one Fate each, and draw twice. Return to town to assign recruits. The first two summons guarantee undiscovered characters while respecting rarity odds. There are no forced tutorial timers. Rootvault at (3,0) is a two-floor introductory dungeon. Build a stronger team before venturing to harder regions.

## World and town systems

- Seeded procedural axial hex world. Only the starter is fixed at 13×13; outer territories have seed-dependent connected shapes and sizes. The starting zone is level 1–4, each ring adds four levels. Enemies do not scale to your party.
- Default vision is five hexes; the highest living scout passive adds two. Previously explored terrain and static POIs remain visible; live enemy and gathering events are visible only within vision.
- Step to adjacent hexes by clicking, or D/E/W/A/Q/X. Pan, zoom and center; Journal locates known towns and dungeons. Sparse activities reroll independently with an approximately 8% per-step chance, and wandering bosses have a 30% chance of moving one hex each step. Most regions have one dungeon; a second appears in 12% of nonstarter regions. Existing discovered dungeon POIs are preserved on migration. The starter town and practice tiles are protected from bosses.
- World time starts at 08:00 on Day 1 and advances 30 game minutes with each hex movement (48 moves per day). From 20:00 to 06:00, roaming enemies and wandering bosses have 12% more base HP, attack and defense; speed and rewards are unchanged. Towns, dungeons, idle, and waiting do not advance or depend on the world clock. The map and combat screens display the phase.
- Living heroes recover 0.15% of max HP per world step (0.30% for Alchemists); fractions accumulate and fallen heroes are not revived. No walking recovery inside dungeons. The town inn restores the whole active party for gold, including fallen heroes. Formation changes, crafting, selling and salvage require town. Crafting tiers correspond to the region.
- Alderwatch begins with three postings; other towns begin with a chance of one. Every dawn (06:00), each discovered town has a 35% chance of adding one posting, with at most three available and accepted quests combined. Offers and accepted quests persist. Turn in at the issuing town for stored XP and Fate; distribute stored XP from Crew.

## Combat

Party size one to three. Every living unit fills an action meter at its effective speed. The scheduler jumps to the next full meter (100%), the actor takes its turn, then refills; there is no global one-action-per-round cap or real-time timer. Haste grants +20% speed and Slow reduces speed by 20% (10% on bosses). Meter boosts and delays immediately change the next actor. Level and equipment provide diminishing speed bonuses. The interface shows the current actor, nine conditional upcoming actions, and actual meter values on each combatant. Enemy turns resolve automatically until the next player action. Combat calculations are recorded as a presentation tape: wind-up, attack, floating damage/healing, shield/status effects and reactions play in sequence. Choose a single-target action, then select the highlighted enemy or ally; area/self actions resolve without targeting. Speed 1×/2× and Skip animation control presentation only. Victory, defeat and dungeon floor reports show rewards, XP per character, level changes, gear, recipe discoveries and the final battlefield until Continue is clicked. A pending report is saved; reopening does not award rewards twice.

Each hero has a free normal attack that generates 1 SP (Duelists, Artillery and Sentinels earn 2 SP on every second normal attack), two equipped special skills that spend SP, a passive, and guard (free, generates 1 SP, lasts until the next action). SP is personal and capped at ten; reset SP and temporary statuses each encounter, not HP. Weighted targeting favors front slots and guardian roles, but Hunters favor wounded allies and Disruptors favor high-SP allies. Taunt overrides single-target attacks; boss sweeps remain area attacks. Bosses sweep on every third actual attack. Certain enemy affinities inflict burn, poison, slow or weakness on every third actual attack; cleanse removes them. Most buffs/debuffs last two affected-unit turns; damage-over-time and regeneration tick at the start of the affected unit’s own turn. Shields expire after two holder turns and are capped at 35% maximum HP. Stun skips a normal foe's next action, then gives one action of resistance; bosses resist stun and take a smaller action-meter delay. Keyboard: 1 normal, 2/3 specials, 4 guard. Auto one action is optional. Defeat rescues the party to its last town with at least 20% HP.

### Affinity rules

The pentad follows Ember → Tide → Verdant → Volt → Frost → Ember. An attacker deals +10% damage to the next type around the pentagon, +5% to the type two steps ahead (star), −5% three steps ahead, and −10% four steps ahead. The separate triad follows Iron → Aether → Umbral → Iron, with +15% against the next type and −15% against the previous type. Same type and cross-group are neutral. Both parties use the same matrix. Camp includes a complete interactive-reference table. Four biomes each have three enemy species with varied affinities; all eight types occur.

### Characters

120 original names, 15 archetypes × 8 affinities. Every archetype has a different primary effect and passive. Each affinity contributes a mechanically different secondary skill, forming 120 distinct kits. Archetypes: Vanguard, Duelist, Medic, Scout, Artillery, Saboteur, Conductor, Sentinel, Reaper, Oracle, Trickster, Alchemist, Berserker, Warden and Ranger. Effects include damage, pierce, AoE, taunt, ward, heal, revival, buff, expose, weaken, haste, slow, burn, poison, regeneration, cleanse, SP relay, execution, lifesteal, double strike and sacrifice. Each has its own name, stats, passive and art specification. The roster uses modular, original anime-inspired SVG portraits (eight hairstyle outlines, six outfit families, seven accessories, varied skin/hair/eye colors and face styling), rather than 120 hand-painted images. Crew is a paginated codex with role/affinity filters and unowned-kit inspection.

## Dungeons and idle

Dungeon level controls baseline stats, difficulty controls strength independently of floor count. Delve ×1.18, Veteran ×1.45, Nightmare ×1.85. Each generated dungeon rolls 2–6 floors separately; a short Nightmare may be harder per floor than a long Delve. Rootvault has a dedicated tutorial layout. HP persists across encounters, and consumables may be used between floors. Complete all floors to bank rewards; retreating or defeat resets the run. First conquest unlocks idle and can unlock recipes. Bosses and active clears drop loot.

Idle: select one or more previously conquered dungeons. One simulated clear per five minutes yields 4% of active gold, XP and materials; no Fate, gear, new recipes, quest progress, or conquest. Fractional rewards accumulate. The animated watch screen is a visual simulation, not a full tactical replay. Active actions stop idle; offline elapsed time counts only while idle was running.

## Summons and crafting

Earn Fate from quest turn-ins (1 for hunt/gather, 2 for dungeon), first dungeon conquests (2/3/4 by difficulty) and at-level Veteran/Nightmare repeat clears (1). Routine enemies, bosses and idle never grant Fate. Permanent 65% rare, 27% epic, 8% legendary banner; guaranteed legendary on the 30th draw without one. First two draws guarantee new recruits; duplicates grant awakening echoes and Echo dust, which can directly recruit any undiscovered character. No time-limited banners or premium currencies. Gear drops from combat and is crafted in town; learn recipes from bosses and dungeons. Gear can be equipped outside combat/dungeons. Recipes include flat-value healing consumables (higher tiers require higher-tier towns and more materials), armor, weapons and charms. Combat XP falls off when a character is above an encounter's level and reaches zero at a five-level gap. Quest XP is banked and assigned to any recruited hero.

## Code and tests

```sh
npm test
```

- src/content.js: roster archetypes, names, affinities, biomes, recipes and balancing.
- src/world.js: deterministic region/hex generation, vision, POIs and events.
- src/combat.js: initiative, affinity, stats, skill and status engine.
- src/engine.js: starter, progression, towns, quests, dungeons, summons, idle, saves.
- src/art.js: procedural anime-style SVG portraits, enemy and landscape illustrations.
- src/ui.js: browser screens, input, filters, saves and time-based updates.
- styles/game.css: responsive layout, compact mode and animations.
- tests/engine.test.js: deterministic engine regression tests.
- server.js: optional dependency-free local server.

Keep stable IDs within save versions and add migration logic when changing them. Version 0.5 migrates existing v3 saves in place, preserving progress, roster, currency and discovered dungeons. The roster is modular to make future additions and bespoke kits maintainable. Full graphical browser QA, skill balance across large teams and longer campaigns, and bespoke high-detail art remain future work. No cloud saves or multiplayer.

## Artwork library (v0.4)

The `artwork/` directory contains original detailed anime-style WebP paintings for Leon Hart, Reina Ashford, Nerissa Hale, and Hana Ishikawa; the game loads these in starter selection, crew, summons, combat and idle. The first roster expansion adds individual portraits for all Vanguard and Duelist characters plus Ember and Verdant Medics. Twenty-three of 120 characters now have illustrated WebP portraits; other characters retain the vector fallback until individual art is produced. `artwork/manifest.js` maps stable IDs to local assets. Reusable impact, heal, shield and status SVG effects are included; portrait card movement and effects are animated through the battle presenter and CSS. Dedicated splash art, character animation sprites, enemy art, backgrounds and UI directories are ready for expansion. See `artwork/README.md`.

New module: `src/battle-presentation.js` renders battle snapshots and queues visual events without delaying or modifying engine calculations. `src/combat.js` captures events on demand, and `src/engine.js` persists the final battle report.

## Ability mastery (v0.6)

All 120 characters learn two alternative special abilities at character levels 5 and 12. These are sidegrades designed around role and affinity. Equip exactly two of the four skills in Crew for free outside battles and dungeon attempts. Selecting a skill already in the opposite slot swaps them. Normal attack and guard remain free. Existing saves default to their original two abilities; saved loadouts are validated on load. Enemy targeting is deterministic but weighted by formation, guardian role, enemy profile, health and SP, with active taunts taking precedence.

## Frontier interface (v0.6)

A navy-and-gold visual system inspired by the approved concept designs: illustrated procedural terrain and map markers, a town hub with functional Inn/Guild/Forge/Trade tabs, expanded Crew showcases and skill cards, and a victory banner with actual party experience, earned loot, and encounter statistics. All screens remain responsive. New assets: Yuna Takahashi, Aster Rowan and Estelle Raye portraits and larger illustrations; scenic Alderwatch and Copperwood crops. The roster now has 23 illustrated portraits; the other 97 use the vector fallback. No UI mockup screenshots are substituted for real controls. The new art renderer is src/cartography.js, with the presentation layer in styles/frontier.css.

## Visual pass (v0.6.1)

Sixteen original layered SVG creature illustrations replace the generic type masks in battle and idle (twelve normal species and four regional bosses). Dungeon guardians use their region's boss illustration. Four illustrated SVG battle environments plus the existing Copperwood raster scenery are used as local assets, with day/night treatment. The hex map now labels discovered places and preserves their markers when the party is standing on them. The battle interface shows illustrated remaining initiative, an explicitly conditional next-round forecast, current-actor portrait and SP, and clearer command controls. At v0.6.1 the simulation still used one action per speed-sorted round; v0.7 replaces that system with the action meter. The 23 illustrated character portraits remain unchanged.

## Action meter prototype (v0.7.0)

`src/combat.js` uses a deterministic event-based virtual clock: a full gauge is 1,000 internal points; speed is the rate of accumulation. Ties use effective speed, hero side, then stable IDs. The selected actor resets their meter before applying their skill, so self-advances persist. No waiting or real-time pressure. A forecast uses the same scheduler on a copied snapshot, accounting for haste/slow expiration but not future skill choices, deaths or healing. Stun resistance, capped advances, bounded effective speed (45–165) and diminishing speed equipment prevent runaway control. Speed baselines and affinity/individual adjustments are in `src/content.js`. All 480 skill slots were retuned through role and effect tables. Healing and shields are weaker than before, personal SP gains are less generous on fast classes (the pool now has a 10 SP maximum), and bosses have more HP to allow their attack patterns to occur. Ambush Signal now delays all foes; Thunder Cadence advances a selected ally. Existing v3 saves retain the same character IDs, progression, equipment, skills, HP, SP and active decision; active legacy round-based battles migrate to estimated meter positions, while old completed battle reports remain readable. Balance is an initial prototype, not an assertion that all compositions are perfectly equivalent. No changes to Fate, quests or idle rewards.

### Reproduce the balance probe

Run `npm run balance` for 432 deterministic, at-level multi-floor dungeon trials (six team archetypes, three difficulty levels, twelve seeds, with and without equipment/consumables). The prepared cases use representative tier-appropriate weapons, armor and a limited set of healing items between floors. Auto-action decisions are the same for each team; this is a reproducible tuning aid, not a substitute for manual tactical playtesting. The eight heroes whose role and affinity masteries duplicated the same effect have received distinct alternatives, preserving their original ability slot indices.

## Frontier atlas & awakening (v0.8)

- Enemy HP/ATK/DEF gain a one-time +3.5/+4.5/+3% frontier bonus at Lv 5, plus an additional 1.4/1.9/2.4 percentage points for each level above 4, capped after 32 additional levels. No scaling to party level and no region entry gate. Existing active battles retain already-generated enemy stats. The tutorial remains unchanged.
- A discovered town rolls once per dawn at 35% if a combined quest slot is open; a nonstarter town's discovery also uses that same day's roll, not a guaranteed posting. Alderwatch's initial tutorial quests are the exception. The board displays its last outcome and movements until dawn. Refreshing or revisiting does not reroll.
- Previously charted hexes retain biome colors, landforms and POIs. Only in-sight tiles expose dynamic encounters. Zoom spans radii 5–80, with Fit atlas showing the explored world even beyond that range. Atlas view simplifies terrain art for performance; gold shared edges mark charted region boundaries and labels show level ranges. Pan scales with zoom.
- Bosses roll 30% to move per player step, but origin and destination tiles are reserved; stepping deliberately onto a displayed boss engages it even if it would otherwise move away. Per-region movement anchors are saved and deterministic.
- Every duplicate yields Echo dust and one character-specific echo until rank capacity. Consume an echo for an awakening rank (maximum 5). Each rank grants +5% HP/ATK/DEF and one freely swappable focus: Harmony (+4% all three, identical to legacy +9%), Vitality (+10% HP), Force (+10% ATK), Aegis (+10% DEF), Tempo (+3 pre-diminishing speed), or +7% power to an unlocked numerical skill. Skill focus increases the base coefficient, not secondary durations or costs. Existing ranks default to Harmony. Excess echoes grant 3× rarity dust rather than 2×. HP fraction is maintained on respec. Skills still unlock at levels 5 and 12. Existing SP gains/costs remain; capacity rises to 10, with disruptor weighting normalized to the larger cap.
- New local SVG region heraldry, atlas compass and echo crystal assets extend the existing illustrated navy/gold interface. No new painted character portraits are included in this pass.

## Expanding frontier and adaptive interface (v0.9)

New worlds use seed-grown territories, with a fixed 13×13 tutorial area and larger average region areas farther away. Anchor spacing grows to a bounded scale, but region dimensions are not preset. Region level bands, biome IDs, dungeon difficulty rules, and quest economy are unchanged. Older saves freeze the old 13×13 geometry within a square prefix large enough to contain all charted cells and referenced towns, dungeons, bosses and quests, and expand the uncharted bands beyond it. Region sizes and local survey progress appear in the atlas. The atlas also has a closer radius-3 zoom and a Local view shortcut. No new save slot is required.

The art pass adds four painted battle environments, Reina's wide showcase, a camp painting and three material swatches, with 28 framed icon assets. They are local WebP/SVG files; real menus remain HTML and the world remains a procedural SVG map. The character portrait roster count is unchanged. New `styles/adaptive.css` holds the layout overrides, including the map/party dock, tabbed Crew, desktop command rail and compact mobile/side-monitor views. `npm run test:browser` is an optional Chromium viewport smoke test (requires `playwright` installed separately). Runtime still has no dependencies.

### Browser layout verification

For optional development QA, install Playwright (`npm install --no-save --package-lock=false playwright@1.66.1` and `npx playwright install chromium`), then run `npm run test:browser`. It opens seven real Chromium viewport sizes from 320×640 to 1920×1080, checks document overflow and missing assets, traverses town, Crew, map, combat, victory, dungeon camp and compact idle. Set `QA_SCREENSHOTS` to a folder to save screenshots. The GitHub Actions workflow runs the same checks on release updates. There are no new runtime dependencies.

### Irregular territory generation

The earlier review build used undulating axial-band boundaries. Layout v3 replaces that approach with seeded frontier growth (below); previously charted review worlds retain their existing territory geometry.

### Seed-grown territories (layout v3)

Only Alderwatch's 169-cell tutorial territory is standardized in new worlds. Outer territories are produced by a deterministic, seeded frontier-growth algorithm on the hex grid. Anchor spacing increases with distance to make high-level regions larger on average, but shared edge splits, terrain resistance, per-region growth rates and directional bias determine the actual area, dimensions and outline. Junction work units are cached; they are not rectangular regions. Every tile has exactly one owner and a connected path to its region's anchor. Region sizes are measured by actual owned hexes, not bounding rectangles. Branching and concave boundaries can occur in either axis. All generation is independent of travel order. Existing v0.8 and v0.9 review saves keep previously referenced territory geometry and POIs; new growth begins beyond the protected chart prefix. Neither quests nor difficulty nor combat are changed.

## Character art integration (v0.9.1)

Six new illustrated portraits and five matching full-body battle illustrations, using transparent WebP cutouts and a manifest-driven state/pose loader. Full figures appear in active combat, dungeon reports, idle expeditions and Crew showcase; initiative portraits stay small. Basic attacks, skill casts, guards, hits, support effects and victories use role-appropriate motion or a registered pose override. The engine and saved progression are unchanged. Roster coverage: 29/120 portraits, 5/120 full-body assets, 5/120 paired; the art pass is not finished. `npm run art:audit` tracks both categories, and `--complete` checks paired coverage.

## Roster art continuation (v0.9.2)

Hugo Bell receives a matched portrait/full-body figure, and Asher Graves receives a distinct illusionist portrait. Character-specific animation overlays for Rafael, Seraphina and Hugo use local original SVG effects and the existing action-event playback. Portrait coverage is 31/120; full-body pairs are 6/120. No changes to balance, saves, exploration, or character mechanics. Artwork completion remains outstanding.

## Character art continuation (v0.9.3)

Eight additional matching portrait/full-body character pairs, including five-star scouts Nikolai Varga and Orion Lux. New unique frost-crossbow and celestial navigation action overlays and ranged recoil motion. Local WebP art integrates through the established character manifest and battle renderer. Coverage: 39/120 portraits, 14/120 paired full-body illustrations. Ability flavor reworks are deferred until the visual roster is established. No balance or save changes.

## Medic artwork completion (v0.9.4)

Four existing portraits redesigned to match new full-body figures for Amelia, Nerissa, Clara and Yuna. All eight Medics now have complete portrait and neutral battle-art pairs. Added four individual support effects (ember restoration, tide ribbon, verdant bloom and volt pulse) using existing combat event playback. Coverage: 39/120 portraits and 18/120 full-body pairs. Ability and save data unchanged.

## Scout artwork completion (v0.9.5)

Completed matching portrait and full-body artwork for Aster Rowan, Hana Ishikawa, Lucia Calder, and Estelle Raye, with four unique weapon effects. The Scout and Medic classes have all eight art pairs each; Artillery has five. Coverage: 39/120 portraits, 22/120 paired figures. No gameplay/save changes.
