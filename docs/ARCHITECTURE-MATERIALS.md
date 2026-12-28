# WEND original architectural materials

The 2×2 original material sheet was generated specifically for the WEND atlas with the built-in ImageGen tool on 28 December 2026. It is not extracted from Crusader Kings III or any other game. The source sheet is retained separately in the project source-asset archive; the runtime contains the three derived 512×512 albedo and height pairs.

- **Stone** — neutralized ashlar albedo and luminance-derived height.
- **Slate** — slate roof shingles, preserving regional vertex pigments.
- **Paving** — weathered flagstones, neutralized for the regional palette.
- **Timber study** — a braced timber panel was rejected as a repeating structural timber material because its diagonal crossbars would repeat incorrectly. The previous deterministic wood material is retained.

Asset processing uses `scripts/prepare-architecture-materials.py`: crop, normalize albedo to the base-pigment workflow, cross-fade repeating edges and derive the height maps. These textures are applied to actual geometric surfaces in `src/scene-architecture.ts`; they are not rendered house impostors.

## Generation prompt

> Use case: stylized-concept. Asset type: one high-resolution PBR albedo material atlas for the original dark medieval fantasy world WEND, specifically 3D Gothic buildings on a detailed living cartographic game map. Create a perfectly square 2x2 material atlas, four equal orthographic straight-on flat surface swatches with hard boundaries at exactly the halfway lines, no gutters. Upper left: weathered dark grey Gothic fortress ashlar blocks, finely chipped and moss-stained, individually irregular stone courses, historically credible. Upper right: layered charcoal-blue slate roof shingles, worn imperfect edges, thin overlaps. Lower left: dark aged oak beams and boards, natural endgrain, shallow splits, subtle dark stains, with meticulous grain. Lower right: worn cool gray uneven medieval flagstone paving, tight stones, repaired cracks and sparse soil. Muted rich cool medieval palette, detailed painterly realism like hand-painted high quality PBR game material. Each quadrant should itself be edge-to-edge uniform tiling texture at consistent scale with no perspective, no cast shadows, no baked directional lighting, no highlights, no scenery, no objects, no text, no labels, no borders, no logos, no symbols. Make all four swatches useful as separately cropped repeating texture assets in a 3D renderer, with realistic natural tonal variation and microdetail but never noisy or photographic glamour. Crisp readable medium-scale stone patterns suitable for small in-game buildings.
