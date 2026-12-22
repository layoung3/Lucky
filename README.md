# LUCKY — Echoes of the Shattered Sky

A free, local-first, single-player tactical idle gacha RPG. A shattered sky, four wandering realms, and a crew of strange mechanical and mythical wayfarers. No matching puzzles, purchases, accounts, energy, daily limits, artificial crafting delays, ads, or time-limited banners.

## Play

**Quick start:** download or clone this repository, then open `index.html` in a modern browser. No dependencies or network are required. A normal browser window is resizable; use the Expedition screen's Compact view for a smaller side-monitor layout.

**Recommended for reliable saves:** install Node.js 20 or later if you don't already have it, then open a terminal in the repository:

```sh
npm start
```

Visit http://127.0.0.1:4173. No package installation is needed. The server only listens on your own computer. Keep using the same browser and URL to access the same saved game. Direct file URLs may have browser-specific storage behavior.

## The loop

1. Start with Brann (frontline guardian), Rook (damage), and Mira (healing), plus ten Fate for the permanent banner.
2. Expeditions resolve automatically. Each encounter earns Fate, gold, essence and biome materials; first clears and guardians award more.
3. Summon new heroes. Duplicates yield Echo dust and awakening echoes; dust also lets you recruit specific missing heroes.
4. Level your favorites, improve skills, assign formation, specialize, and craft three equipment slots.
5. Explore the next frontier. If defeated, the crew farms a lower encounter. Push again whenever your crew is ready. Use Atlas to farm any previously cleared encounter for targeted materials.

**Fate odds:** 3-diamond 65%, 4-diamond 27%, 5-diamond 8%. A 5-diamond is guaranteed at 30 consecutive draws without one. No money enters the system. The banner is permanent, all heroes are obtainable, and duplicate echoes have use even after the awakening limit through dust.

### Combat and idle

- Normal attacks happen every simulated second. Auto skills are available immediately; turn them off to time skills yourself.
- 1 / 2 / 3: cast front / middle / rear hero skills once charged.
- Q: interrupt a telegraphed sweep for 2 orders; W: guard the next enemy hit for 1 order; E: rally living crew for 3 orders.
- The front living hero takes ordinary strikes. Every fifth turn is a sweeping attack, so shields and timing matter. Every fifth encounter is a guardian. Element advantages: Iron → Aether → Ember → Bloom → Iron.
- Orders regenerate every two turns. Battle cooldowns are tactical resources, not progression gates.
- 1×, 2×, 4× battle speed and pause are available. Background tabs and closed sessions catch up on reopening if the game was running; deterministic repeat farming is batched instead of capping offline rewards. Automatic skills must be on to use skills while away.
- Expedition progression and reward supply are repeatable; no day-based limits or stamina. Encounter difficulty grows with the frontier (within numeric precision limits). Four biomes rotate every five encounters.

### Crafting and builds

Nine initial blueprints offer distinct combat effects: attack, skill power, piercing, armor, max health, regeneration, faster skill charge, healing/shielding, and damage against exposed enemies. Each item rolls quality (standard 58%, fine 30%, masterwork 12%) and one of four affixes. Enhance items, choose a new affix with dust and gold, salvage for material recovery, or transmute materials 3:2. Items can be moved between heroes. Every hero has a free, reversible specialization (balanced, assault, bastion, channel). Leveling, awakening and equipment changes start a fresh fight and never remove already earned rewards.

## Saving and privacy

State is stored in browser localStorage with a versioned JSON schema; use Camp to export and import a portable backup. The save restores progression and starts a new encounter; it does not restore exact mid-fight health or charge. Progress from suspended sessions is calculated from elapsed time. Paused sessions do not progress. No external assets, telemetry or network calls. Saves are local to a browser/origin and are not cloud synchronized. Avoid opening multiple copies of the same save simultaneously.

## Development

```sh
npm test
```

Node.js 20+; no dependencies. The app itself uses plain HTML, CSS and JavaScript.

| File | Responsibility |
| --- | --- |
| index.html | Shell, navigation, script loading |
| src/content.js | Hero, biome, recipe, affinity and resource definitions |
| src/engine.js | Pure-ish deterministic battle/economy functions; injectable random sources, save validation |
| src/art.js | Original vector hero portraits, enemies and landscapes |
| src/ui.js | Browser rendering, input routing, elapsed-time clock, local saves |
| styles/game.css | Responsive layout, theme, animation and reduced-motion support |
| tests/engine.test.js | Core regression tests |
| server.js | Optional dependency-free local static server |

The scripts register into a small `Lucky` namespace in dependency order; no build tooling or frameworks. Content IDs are stable save keys. Add new hero effects to the skill dispatcher, art motifs to the art registry, new recipes to the blueprint definitions, and new regions to the region table. A future save migration belongs in the deserialize path; preserve old content IDs or migrate them. The engine is independent of the DOM, allowing simulations and automated testing.

This is the first playable version: initial balance is intentionally generous, and long-session economy, accessibility across every browser, and larger content packs should be playtested before a major release.
