# Lucky — Hex Frontier (v0.2.0)

An exploration-first, free, single-player tactical gacha RPG. This replaces the old linear idle expedition loop. Existing vector portraits are reused, with new combat kits and an entirely new progression model.

## Run

Open `index.html` in a modern browser, or run `npm start` with Node.js 20+ and visit http://127.0.0.1:4173. No install, external network, accounts, purchases or backend needed. Use a normal resizable browser window; Idle has a Compact view for a second monitor.

If updating an existing clone, run `git pull`. The new game has a separate localStorage key and does not overwrite the old version's save. Camp exports/imports version-2 saves and starts a new seeded world. Use the same browser and URL each session.

## Main loop

Explore a persistent procedurally generated axial hex world, collect materials, fight region-specific enemies, discover towns and dungeons, return to town to recover and craft, conquer harder dungeons, and recruit new characters using Fate from active gameplay. There is no stamina, daily active-play cap, real-money economy or mandatory wait to progress.

### World

- Click an adjacent hex to move. Click distant hexes to inspect. Keyboard directions: D (east), E (northeast), W (northwest), A (west), Q (southwest), X (southeast). Use pan, zoom and center controls, or locate a discovered POI in Journal.
- Default vision is 5 hexes. The highest living scout passive adds range. Previously seen terrain and POI remain marked; dynamic events and bosses outside current vision are hidden.
- Seeded regions are 13×13 axial chunks. Their biome, city, two dungeons and level ranges are fixed by location. The starting region is level 1–4; every region ring adds 4 levels. Player strength never scales encounters. Four biomes: Copperwood, Iron Highlands, Cinder Barrens, Astral Marsh.
- Encounters and gathering nodes change every 12 player moves, not wall-clock time. One wandering boss per region moves every 3 player moves until defeated. All terrain is traversable in this first version.
- Normal victories award Fate, XP, gold and biome materials; gear can drop. Bosses award greater loot and may unlock recipes.

### Towns

Visit the tile to use its services. The inn restores HP (including fallen heroes) for gold. Swap party members and positions in Crew while in town. Craft learned recipes at a station of sufficient tier; gear can be equipped outside combat/dungeons. Sell materials and salvage gear. Higher-level regions have higher-tier towns.

Guild boards refresh every 20 minutes on real time. Hunt, gather and dungeon quests match the local region. Accept up to three quests per town, then return to that same town to turn them in. Accepted quests never expire; idle runs do not progress quests. This is the only real-time gate on active rewards.

### Combat

Three-character turn-based party. Individual persistent HP; each character has individual 0–5 SP, a normal attack, guard and two unique skills. Normal attacks generate 1 SP (2 for some characters), guard generates 1 SP. Skills consume SP. Choose enemy and ally targets. Each living party member acts once, then enemies act. Front living hero takes normal enemy attacks; bosses sweep every third round. SP, shields and enemy statuses reset each encounter. Type advantage +15% and disadvantage −10%: Iron → Aether → Ember → Bloom → Iron.

Keyboard combat: 1 normal, 2 skill one, 3 skill two, 4 guard. Auto one action is an optional aid; exploration and progression remain player-driven. Defeat rescues the party to the last town with at least 20% HP to avoid a softlock.

### Dungeons

Dungeon level sets baseline enemy stats and loot; independent difficulty sets strength and floor count: Delve (3 floors), Veteran (4), Nightmare (5). Each floor has multiple foes; final floors have a guardian. HP persists across floors. Use carried healing supplies between floors (tonic, salve, elixir); no automatic recovery. Complete the entire dungeon in one run to bank rewards. Retreat or defeat forfeits the run; reentry starts at floor one. First conquest gives bonus Fate/dust, a chance to learn a recipe, and idle access. Subsequent active runs still earn rewards.

### Idle

The Idle screen is a separate watch mode, not an alternative active progression path. Select one or more conquered dungeons. The queue rotates through them at one clear per 5 minutes; each clear grants only 4% of its normal gold, materials and XP, accumulated fractionally to avoid rounding small rewards to zero. No Fate, equipment, recipe unlocks, quest progress or new dungeon conquests. It never consumes supplies or modifies combat HP except normal maximum-HP growth on level-up. The animated scene represents the simulated expedition's floor, not a second tactical battle engine. Active actions stop idle; idle can continue while the window is minimized or closed if it was running when last saved.

### Summons

Permanent pool of 12 original characters. No starting Fate; earn draws through active encounters, boss victories, dungeon clears and quests. Single or ten draws. 65% rare, 27% epic, 8% legendary, guaranteed legendary at 30 draws without one. Echoes awaken duplicates and grant dust; use dust to directly recruit missing characters. Characters gain levels through XP from active battles and slow idle rewards; gear adds stats, and passive effects alter combat or vision.

### Crafting

11 initial recipes including healing supplies, weapons, armor, charms and advanced recipes. Materials are gathered or looted. Forge gear in town at available tiers, with quality variation; learn new recipes from full dungeon clears and defeated bosses. Gear can drop from enemies, so finding treasure is also useful. Salvage and sell for resources. No crafting timer.

## Code

```sh
npm test
```

- `src/content.js`: data registry for heroes, combat skills, biomes, items, crafting and balance constants.
- `src/world.js`: deterministic coordinate hashing, regions, POIs, vision, dynamic world activities.
- `src/combat.js`: turn engine, stats, skill effects, affinities, enemy AI.
- `src/engine.js`: progression, towns, dungeons, rewards, quests, summons, idle queue, saves.
- `src/art.js`: original SVG portraits, enemy and landscape illustrations (retained from v0.1).
- `src/ui.js`: rendering and browser event routing, save clock, responsive screens.
- `styles/game.css`: layout, animations, compact and reduced-motion support.
- `tests/engine.test.js`: engine regression tests with deterministic seeds and clocks.
- `server.js`: optional local-only static server.

No runtime dependencies. Modules use the shared Lucky namespace loaded in order. Keep IDs stable for saves; add save migrations when changing content or state. Add effects in the combat dispatcher, recipes and biome definitions in content, and artwork in the art registry. This is a first playable build: balance, more varied terrain/events, boss variety, and richer animations need playtesting. Very high levels have practical numeric/level limits. No cloud saves or multiplayer.
