# WEND · Material and terrain refinement (0.44)

This is a rendering refinement, not a change to the canonical 2D atlas. The source map masks, canonical place positions, settlement identities, roads, borders, and registered relief assets remain unchanged.

- Land pigments use more muted natural greens, stronger micro-material response in close views, and slope-aware stone grain.
- Ocean and inland water combine the actual displaced surface normals with moving capillary microstructure, stronger atmospheric and sky reflection, and quiet inland ripple bands. The reduced-motion preference continues to freeze time.
- Broadleaf close LODs now combine shaded inner foliage with hundreds of individually oriented leaf surfaces in irregular branch clusters. They share existing tree placements and frustum culling; the existing scanned conifers and rocks remain independent.
- The existing district roof mesh had inward-facing triangles. Its winding, sharp face normals, and UV coordinates are corrected. This prevents roofs from appearing as open or flat boxes. The smoke test validates every face's computed normal against its interior point.
- Architectural stone, slate, timber and plaster use distance-filtered local weathering. Vigerval receives additional roof ridge detail and small decorative stone pinnacles. Source-derived materials and original heraldry remain intact.

All art is checked using actual browser WebGL captures, including the same location and angle before and after the rendering pass.

![Actual before/after WebGL render comparison](render-comparison-044.webp)
