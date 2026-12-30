# v0.175 - varied volumetric cloud banks

Based on v0.174 (7b4ad16), local only. The old overview and sea views presented recurring compact cotton-like blobs. Now the deterministic, existing cloud centers include three different shape families: cumulus bodies, flatter stratocumulus banks, and tapered, broken wisps. The first candidate made the wisps too thin and degraded Ebb performance; it was rejected. The final version retains more coherent forms and fades fine wisps over the map, without changing geography, city selection, weather controls, or the source map.

Both terrain shadows and water reflections use the actual bank's rotated horizontal extents and density rather than a fixed ellipse. The water reflection skips expensive noise outside the conservative footprint. Ray-march step counts are adaptive to projected scale, cloud family and opacity. Quality budgets remain 12/9/6. The 3D cloud/terrain layer disables both cloud and shadow draws, and reduced-motion positions remain deterministic.

Actual RTX 3070 / D3D11, 1440x900, same five fixed cameras with three FPS samples each:
- World overview: 60 -> 60 FPS.
- Ebb regional 3x: 54 -> 55 FPS (still has performance headroom; no claim of constant 60).
- Vigerval 7x: 60 -> 60 FPS.
- Rizeri ocean 7x: 60 -> 60 FPS.
- Hidden Ponds 19x: 60 -> 60 FPS.

The cloud layer's bright region over Ebb (>22 luminance) decreased from 3.09% to 2.046%, while soft terrain-shadow changes remain visible (dark >4 luminance: 7.248% -> 5.631%). Animated cloud centers visibly drift; reduced-motion, economy limit, 2D isolation, and shader errors checks passed. No change to 7,488 tree placements, 40,822 road triangles, 13,476 river triangles, or terrain/settlement anchors. Separate real GPU vessel test passed: ship proportional size, moving waterline synchronization, disabled-wave still-water level, and 2D hiding. Matched images/metrics are in V:/WendAtlas/_qa-v175-varied-clouds/{before,after-refined}. Data, TypeScript and Vite checked. No publication.
