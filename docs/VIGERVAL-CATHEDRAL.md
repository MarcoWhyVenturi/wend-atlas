# WEND — Vigerval signature city architecture (0.49)

An original, editable Gothic cathedral component authored specifically for the existing WEND city, following the established Vigerval illustration and cathedral-city silhouette. The model does not reproduce any external fantasy game asset. Pointed archivolts, layered tracery, real roof geometry and compound flying buttresses are built as three-dimensional meshes. The stone and slate textures are adapted from the existing WEND architecture surface sheet. The 38,222-triangle high-detail model uses eleven editable surface batches; source material provenance and exact file checksums are in the manifest.

The original city walls, nested precincts, city houses, heraldic banners and surrounding districts remain separate. The new cathedral is loaded only when needed for a close view or model inspection. The procedural original stays available if the optional GLB fails, at distant map scales, and for economy use. The 2D cartographic source remains entirely unchanged.

The existing city footprint sits on a steep mountain shoulder. A 3D-only terrain-conforming masonry podium gives the existing fortifications actual support instead of intersecting the underlying mountain. The platform samples the original terrain below the city; the geographic anchor, registered rivers, roads and 2D map do not move. A masonry approach interprets access to the existing gate without introducing new mapped roads or political lore.

Reproduction: use `scripts/signature-architecture/prepare-cathedral-materials.py` to prepare the original WEND material maps, then run `build_cathedral.py` with Blender 4.3.2 and `WEND_CATHEDRAL_OUT` / `WEND_CATHEDRAL_TEXTURES`. The native editable model and actual studio render are saved separately. The GLB is directly importable into standard Blender versions supporting glTF.

![Actual native cathedral model](v49-cathedral-study.webp)
![Actual full city on terrain](v49-vigerval-full.webp)
![Actual night lighting](v49-vigerval-night.webp)
![Interactive city inspector](v49-vigerval-inspector.webp)
