# High-resolution sculpted geography
The original WEND 2D cartography, source labels, rivers, borders and road layers remain unaltered. The high-resolution atlas relief is a 16-bit interpretive surface derived from the already-registered v3 1200×628 relief. It does not add canonical mountains or terrain features.

The new 2400×1256 map doubles the sampling density on both axes. Domain-warped, anisotropic fine ridges and eroded channels add detail only in eligible mountain interiors. Source shoreline, waterways, roads and town footprints receive protective masks. The near terrain uses the same CPU height source, the original land mask and the exact corresponding GPU shadow height texture; the old v3 profile remains a fallback. Snow remains regional, with exposed steep stone strata in the near view.

Rebuild using `python scripts/derive-microrelief.py` (Pillow, NumPy, SciPy). The generated provenance metadata records both SHA-256 hashes, true encoded dimensions and maximum elevation difference. The source detail change is capped at 0.282 world units in mountain interiors; the protected coast and river bands receive zero detail change.

## Near camera efficiency
The renderer compacts near-region tree instance matrices against a conservative world-space camera frustum sphere, preserving original tree positions and the far-batch fallback. The scanned tree budget remains bounded. In matched 1250×800 prototype QA WebGL captures at zoom 17:
- forest: 4,081,609 → 3,028,201 rendered triangles (25.8% reduction);
- northern coast: 695,069 → 530,407 rendered triangles (23.7% reduction).
These are scene-specific renderer triangle measurements, not desktop/mobile FPS claims. Terrain, scanned trees and model lights remain live; no visible trees are replaced by a bitmap.
