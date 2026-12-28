# WEND — Vigerval mountain shoulder, living chimneys and freshwater (0.51)

The signature city retains its canonical 2D anchor, the authored cathedral, walls, original flags, and actual road and river paths. The prior vertical artificial-looking plinth is replaced with a local sculpt of the **actual 3D heightfield**. The shallow stone retaining course is no more than 0.17 world units. An eastern paved approach follows the existing shoulder toward the registered road instead of spanning the river with giant switchback stairs.

The derived relief v6 is reproducible with `scripts/derive-vigerval-shelf.py`. It retains the v5 source hash and modifies only a small bounded region around Vigerval. The exact river and coastline heights and mask, all terrain outside that region, all cartographic positions and the independent original 2D map remain unchanged. The local road elevation within the shoulder follows the sculpted terrain without moving the route. See the [provenance manifest](../public/map/3d/relief-v6-provenance.json) for the exact changes.

Actual chimney openings in the baked settlement architecture now supply world-space smoke particles. Near a city, at most twelve chimneys emit eight softly shaded puffs apiece; the simulation is disabled in economy graphics, independent 2D mode, and when the atmosphere layer is hidden. The reduced-motion setting freezes the simulation instead of moving the camera or smoke against the user's preference.

Freshwater remains a sparse geometry following the registered freshwater mask. The shader now samples a continuous downhill field from the actual relief and crossfades two bounded advection phases, removing the prior jagged discontinuities caused by normalized, near-zero per-triangle slopes and an unbounded time multiplier. This is a visual correction, not a new mapped channel.

All nine map-derived crossings now use the actual shared weathered architecture materials, world-scale UVs, masonry joints, wood grain and darker wet stone. Existing bridge anchors, arch and roadway height sampling remain intact; wagons still follow the actual registered roads and bridge decks.

![Real 3D scene, revised terrain and gate approach](v51-vigerval-day.webp)

![Actual evening city lighting](v51-vigerval-night.webp)
