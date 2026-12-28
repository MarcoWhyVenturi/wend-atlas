# WEND — Arkheit's fortified river gate and quays (0.52)

The original full-color WEND illustration of Niiz's known western capital informs this local architectural interpretation: a tall, open pointed gateway, paired crenellated stone towers, carved columns, recessed glowing lancets and raised coping. The editable gate model was authored in Blender 4.3.2 (20,962 triangles, seven material batches) using the project's existing WEND masonry and roof material textures. The gate opening is actual geometry; no external game asset is copied.

At close detail, the optional GLB replaces the generic central urban building and towers, not the geographic settlement or shoreline. The original quay streets and existing 2D anchors remain; a pair of working-style timber cargo cranes, arch-window warehouses, stone promenade, crates, lamps and dark standards carrying the exact existing Niiz heraldic imagery give the miniature its own identity. These are interpretive architecture, not new historical claims.

The authored model loads only when inspecting or approaching Arkheit at close zoom; a failure leaves the original procedural settlement working. The 2D map never renders the enhanced model. Exact attribution and hashes are in the [model manifest](../public/map/3d/landmarks/arkheit-river-gate-manifest.json). Reproduce with `scripts/signature-architecture/build_arkheit_gate.py`, `WEND_ARKHEIT_OUT` and the prepared WEND architecture texture directory (`WEND_ARKHEIT_TEXTURES`).

![Actual Blender gate study](v52-arkheit-gate-study.webp)

![Actual interactive atlas scene, daytime](v52-arkheit-day.webp)

![Actual model inspector](v52-arkheit-inspector.webp)
