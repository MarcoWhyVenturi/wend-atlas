# Honar — desert biome (v0.74 local candidate)

Honar has a green north and an arid south. The existing authorial map, coast, river, road and settlement positions remain the source of truth. New palms, ribbed cacti and sparse drought scrub are illustrative native 3D vegetation; they do not introduce new canon places or species names. Date-palm groves favor water and appear around the dry edge of Lake Vatuno. Existing Mediterranean olive/cypress vegetation remains in the greener north.

The 2400 × 1256 v7 terrain field derives from v6. It adds approximately 0.245 maximum terrain-unit height for wind-shaped dunes, while protected water, roads, shore and settlement buffers remain unchanged. The 2D source map is untouched. Sand uses a dedicated color and ripple shader, not meadow textures.

Validation: TypeScript, Vite production build, data and asset-integrity check; actual Windows WebGL QA at 1440 × 900 (Honar South, Rizerial, Vatuno, Metronus, Karve). All five sampled 60 FPS after loading, desert foliage batches absent in Karve; vegetation and 2D toggles clear desert foliage independently. No browser errors in the targeted run. Screenshots and metrics are in the local QA folder. The scene still needs further architecture, water-edge and plant-detail refinement before a CK3-quality claim.

The heightfield can be regenerated with `node scripts/derive-honar-dunes.cjs` and an installed `pngjs` module (or WEND_PNGJS). The local hardware QA runs via `node scripts/qa-honar.cjs dist <output>` with Playwright and Chromium. No third-party art was added.

## v0.75 — regional settlement silhouettes

The existing illustrations now guide distinct city compositions: Rizerial has an arcaded domed market hall, fortified walls, a fountain and courtyard; Hvella has terraced buildings with an open low-roof tower; Ulgenton has sandstone harbor warehouses and fortified quay details. Geometry is procedural and local, not new lore. Seven scene samples ran at 60 FPS after loading, with independent vegetation and 2D switches; no browser errors. Further work is needed to connect the actual waterfront piers to the observed shoreline and refine the architecture's raised slab silhouette.

## v0.76 — real shore-registered jetties

The Hvella and Ulgenton waterfronts now have 2 and 3 piers respectively, aligned to the actual map coastline, with plank seams, piles, mooring fittings and stone foundations. Warm district houses require their expanded footprint to remain on land; the prior floating/inland mock docks were removed. Seven region frames sampled 60 FPS after loading, other regions receive no Honar port geometry, toggles passed and there were no browser errors. Further shoreline material detail and urban hillside integration remain open.

## v0.77 — Honar warm coast material

Regional water color, shallow seabed, wet sand and broken foam have been tuned without modifying the coast coordinates or creating ocean waves on Lake Vatuno. Real seven-scene hardware QA again sampled 60 FPS, no browser errors, correct regional geometry and independent toggles.

## v0.78 — sculptural daylight

The day preset uses a cooler sky, warmer directional light and deeper shadows, without changing the 2D plate or the chosen UI. Real same-camera hardware QA across Metronus, Seismit, Fer, Asaliy and Karve: 25/25 measurements at 60 FPS, zero browser errors, 1.27-2.29 million median triangles. Visual comparisons show subtle, clearer modeling of masonry and foliage; this is a lighting refinement, not a claim of CK3-level art.

## v0.79 — Fer geological shoulder

The existing Fer citadel's low entrance was partly hidden by the local ridge. A restrained, smoothly blended shoulder beneath the existing anchor exposes the gate and follows the surrounding geology. Derived v8 relief changes 3,375 pixels with maximum local delta 0.221 terrain units; protected regions unchanged. Same-camera Fer and Asaliy GPU checks: 10/10 measurements 60 FPS, no errors. No location or original 2D layer changed.

## v0.80 — living regional microflora

Close-map meadows now have small flower clusters, forests have native ferns and colder terrain dry twigs, all actual instanced geometry derived from the habitat assets. Independent random seeds preserve previous grass placement; scale was corrected after inspecting real screenshots. Desert and ash areas excluded. RTX 3070, 1440×900 high: five region medians 60 FPS, minimum 59 FPS, 24–489 regional microflora instances depending on scene, 1.28–2.39 million median triangles, no browser errors in final sequential pass.
