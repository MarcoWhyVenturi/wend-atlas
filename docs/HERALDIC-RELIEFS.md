# WEND original heraldry — sculptural relief

All 13 original authored coat-of-arms PNGs remain unchanged. The new heraldry pipeline:

1. Separates the original motif pigment from the enamel field, using per-shield pigment references sampled from the supplied artwork.
2. Creates a deterministic sculptural height mask with a narrow bevel; it does not redraw any heraldic symbol.
3. Creates a sharper interpolated color texture from the original exact pixels and alpha, and a real tessellated metal/enamel face whose vertices carry that motif height.
4. Exports the actual beveled shield backing and sculpted face into portable GLB, suitable for inspection in Blender. The original crest and its exact hash are still available.

The names are live localized text; the 3D artwork is independent of language. Processing source: scripts/derive-heraldic-reliefs.py. No third-party heraldic designs or game assets are used.
