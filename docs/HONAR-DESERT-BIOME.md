# Honar — desert biome (v0.74 local candidate)

Honar has a green north and an arid south. The existing authorial map, coast, river, road and settlement positions remain the source of truth. New palms, ribbed cacti and sparse drought scrub are illustrative native 3D vegetation; they do not introduce new canon places or species names. Date-palm groves favor water and appear around the dry edge of Lake Vatuno. Existing Mediterranean olive/cypress vegetation remains in the greener north.

The 2400 × 1256 v7 terrain field derives from v6. It adds approximately 0.245 maximum terrain-unit height for wind-shaped dunes, while protected water, roads, shore and settlement buffers remain unchanged. The 2D source map is untouched. Sand uses a dedicated color and ripple shader, not meadow textures.

Validation: TypeScript, Vite production build, data and asset-integrity check; actual Windows WebGL QA at 1440 × 900 (Honar South, Rizerial, Vatuno, Metronus, Karve). All five sampled 60 FPS after loading, desert foliage batches absent in Karve; vegetation and 2D toggles clear desert foliage independently. No browser errors in the targeted run. Screenshots and metrics are in the local QA folder. The scene still needs further architecture, water-edge and plant-detail refinement before a CK3-quality claim.

The heightfield can be regenerated with `node scripts/derive-honar-dunes.cjs` and an installed `pngjs` module (or WEND_PNGJS). The local hardware QA runs via `node scripts/qa-honar.cjs dist <output>` with Playwright and Chromium. No third-party art was added.
