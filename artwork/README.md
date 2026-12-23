# Lucky artwork assets

This directory is the canonical local art library. `manifest.js` maps stable character IDs and effects to file paths. It is loaded before `src/art.js`, works from both the local server and file://, and requires no network. Missing portraits fall back to the procedural vector renderer. Do not rename a character ID to change its appearance.

- `characters/portraits/`: original illustrated WebP portraits; square or 4:5, 512–1024 px preferred. The four starter portraits are high-detail raster illustrations, cropped from an original generated art sheet, bundled as ~600px WebP files.
- `characters/splash/`: larger individual key art for the Crew showcase. The manifest currently maps three characters to splash illustrations.
- `characters/battle/`: future transparent character sprites, idle/attack/cast/hurt/victory states.
- `enemies/`: enemy illustrations and future animation frames.
- `effects/`: reusable slash, healing, shield and status effects.
- `backgrounds/`: illustrated town and biome scenery, used by interactive town, tile inspector and encounter screens.
- `ui/`: future icons and frames.
- `animations/`: animation reference and source assets.

Add a file under the correct directory and register its path in manifest.js. Use original or appropriately licensed artwork. Keep asset IDs stable. Prefer WebP/PNG for paintings, SVG for vector effects, transparent backgrounds for battle sprites. Keep generated placeholder artwork for characters not yet individually illustrated. The current combat presenter animates portrait cards and effects, not full rigged character sprites.

As of v0.6: 23 illustrated character portraits, three larger character showcases (Yuna Takahashi, Aster Rowan and Estelle Raye), and two scenic crops. The remaining 97 portraits use the original vector fallback. Scenery was cropped from clean, text-free sections of the concept art. The concept UI images are not playable screens and are not used as backgrounds. The actual map is rendered by src/cartography.js.

As of v0.6.1: 16 local SVG enemy illustrations (twelve regional species, four bosses) and four new SVG battle backgrounds. The manifest maps enemy names and biome bosses to stable files. `battleScenery` maps biome IDs and the dungeon scene; `src/art.js` provides fallback artwork. Creature files are layered vector illustrations, not full painted or rigged sprites. Keep portrait fallback handling for characters and enemies without a registered asset.

As of v0.8: original heraldic region crests for all four biomes, atlas compass and Echo Attunement crystal are registered under manifest.ui and used by the real atlas/town/Crew views. They are scalable vector interface artwork; the individually illustrated character portrait count remains 23.

## v0.9 concept art pass

Four text-free painted landscape WebPs replace the battle scenery for the Highlands, Barrens, Marsh and ancient dungeon. Reina's additional wide showcase and a camp scene are clean crops from the approved concept illustrations. Three material texture swatches complement the procedural map; the tile grid and live markers are still real interactive content. Original framed SVG UI icons support currencies, loot, services and combat skills. The prior SVG landscapes remain in the repository. No entire UI mockup is used as a game screen.

### Roster art completion

Run `npm run art:audit` to list the exact unfinished character IDs and verify that registered portrait files exist and have distinct image bytes. Run `npm run art:audit -- --json` for a machine-readable production inventory and `npm run art:audit -- --complete` to require full coverage. The count deliberately excludes procedural fallbacks, concept UI mockups and splash-only assets. Complete the named character portraits before the next major menu restyling. Maintain the established anime-fantasy illustration direction and distinct role/affinity silhouettes; keep assets mapped to their stable character IDs.

## Character production pass (v0.9.1)

Each character has a local `portrait` (roster/initiative) and optional `battle` (transparent, full-body neutral pose). `poses` may override `attack`, `cast`, `guard`, `hurt`, `support`, `victory`, `fallen` or `idle` individually; missing states reuse the neutral figure. `motion` selects a reusable role-appropriate motion profile. Assets are loaded from the manifest, never from external URLs. The battle presenter uses the existing event frames, animated cutouts, impact effects and reduced-motion preference. It does not modify game outcomes. Crew showcases use the body artwork when dedicated splash art is unavailable. Initiative and reward portraits remain readable thumbnails. Existing vector/portrait fallbacks remain active for unfinished figures or failed image loads. These are 2D illustrations, not rigged 3D models or hand-drawn per-frame animation.

This batch adds six distinct portraits and five matching transparent full-body illustrations. Anya Frost, Mirelle Noct, Rafael Cruz, Tessa Flint and Seraphina Wynn have both. Lucia Calder has a new military-cannon portrait; her too-similar body artwork was withheld pending a distinct matching redesign. The five-star Rafael and Seraphina have signature weapons and visual effects. Portrait crops are derived from their matching full-body art to preserve identity. No UI concept mockup is installed as character art. `npm run art:audit -- --complete` now requires both portrait and full-body battle artwork for every character; unfinished pose frames are reported separately and do not pretend to be completed animation.

## Character production pass (v0.9.2)

Added Hugo Bell (Iron Medic): matching portrait and transparent full-body artwork, with a brass prosthetic field-medic design. Added Asher Graves (Umbral Trickster): distinct fan-wielding illusionist portrait; full-body illustration remains pending. Rafael Cruz, Seraphina Wynn and Hugo now have separate locally stored signature SVG effects, rendered only on their appropriate battle-event poses. These are reusable animated effects layered on the existing illustrated figures, not new skeletal rigs or separately drawn attack frames. Current verified target coverage is 31 portraits and 6 full-body pairs out of 120. The remaining character artwork and all missing bespoke poses are still unfinished; mockup/announcement images are explicitly excluded from coverage.

## Character production pass (v0.9.3)

Eight matching portraits and transparent full-body battle illustrations: Liora Celest, Sora Minato, Nikolai Varga, Orion Lux, Rin Shigure, Morgan Reef, Sylvie Moss and Gareth Knox. Four recovered standalone illustration pairs and four new separated lineup figures with matching portrait crops; source type is recorded per character. Nikolai's crystalline crossbow and Orion's celestial glider distinguish their five-star designs. Ranged characters now use a recoil motion and the two legendary scouts have separate frost-bolt and celestial-path action overlays. Every new figure is registered for the existing Crew, combat, idle and final battlefield renderers. No changes to combat numbers, abilities or character IDs. Lineup-source portraits are lower native resolution than standalone artwork and may receive an individual illustration refinement later. Completion still means portrait + full-body neutral art, not hand-drawn animation sets.

Verified coverage target: 39/120 portraits, 14/120 full-body pairs. Individual alternate poses and full roster coverage remain pending.

## Character production pass (v0.9.4)

All eight Medics now have matching portrait and full-body battle artwork. Amelia Ward, Nerissa Hale, Clara Wren and Yuna Takahashi received revised portrait crops and matching new transparent figures, each with its own equipment silhouette and affinity-specific animated support effect. Yuna's previous splash remains stored as historical artwork; the active showcase uses the matching body illustration. The four new bodies originate in a separated painted character lineup (lower native resolution than standalone assets). No changes to mechanics or IDs. Other attempted sheets returned fictional progress-report graphics and were not included. Coverage: 39/120 portraits, 18/120 matched full-body pairs. No individually drawn alternative pose sets were completed in this pass.

## Character production pass (v0.9.5)

Aster Rowan, Hana Ishikawa, Lucia Calder, and Estelle Raye now have matching transparent full-body figures and portrait crops. All eight Scouts and five of eight Artillery characters have complete art pairs. Aster's forest bow and leaf familiar emphasize her legendary role, Hana uses practical lightning-grapple equipment, Lucia has a distinct crimson officer's siege cannon silhouette, and Estelle uses an orbital amethyst cannon. Added four independent weapon-action SVG overlays. Aster and Estelle's old splash files remain archived; active showcases match their battle figures. The source is a separated character lineup; standalone refinements and individual pose frames remain outstanding. No mechanics, IDs, or balance changes. Coverage: 39/120 portraits and 22/120 full-body pairs; 13 signature effects. Other generator outputs were report mockups and excluded.
