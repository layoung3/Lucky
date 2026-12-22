# Lucky artwork assets

This directory is the canonical local art library. `manifest.js` maps stable character IDs and effects to file paths. It is loaded before `src/art.js`, works from both the local server and file://, and requires no network. Missing portraits fall back to the procedural vector renderer. Do not rename a character ID to change its appearance.

- `characters/portraits/`: original illustrated WebP portraits; square or 4:5, 512–1024 px preferred. The four starter portraits are high-detail raster illustrations, cropped from an original generated art sheet, bundled as ~600px WebP files.
- `characters/splash/`: future larger individual key art.
- `characters/battle/`: future transparent character sprites, idle/attack/cast/hurt/victory states.
- `enemies/`: enemy illustrations and future animation frames.
- `effects/`: reusable slash, healing, shield and status effects.
- `backgrounds/`: future biome/town/dungeon art.
- `ui/`: future icons and frames.
- `animations/`: animation reference and source assets.

Add a file under the correct directory and register its path in manifest.js. Use original or appropriately licensed artwork. Keep asset IDs stable. Prefer WebP/PNG for paintings, SVG for vector effects, transparent backgrounds for battle sprites. Keep generated placeholder artwork for characters not yet individually illustrated. The current combat presenter animates portrait cards and effects, not full rigged character sprites.
