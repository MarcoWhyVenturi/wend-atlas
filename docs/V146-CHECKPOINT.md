# v0.146 — complete map illustration coverage and focused corrections

- All 122 mapped place/event records have trilingual descriptions and paintings (112 distinct physical locations/events; ten documented exact-feature aliases). `audit-atlas-coverage.mjs --complete` passes without missing descriptions, missing assets, or unresolved shared art.
- Added new neutral location studies for Akhon Castle (white stairs and timber annexes) and Raven's March (settlement, not a grave). Source B cartographic crops and coordinates retained. Akhon high-spoiler metadata and default map-preview guard retained.
- Corrected both merchant-hand defects in Khreigriar trade, retained the framing and original 1536×1024 dimensions; reworked Vigerval's form modeling and Shtavern's tower finial and palette.
- Redesigned three historical hats and portrait rendering: Vitol Riddon, Valeirik Saydriddon, Orwein Riddon. Original book source lineage retained. All new assets and thumbs decoded and hash checked.
- Data check, full coverage audit, TypeScript and Vite build pass. Browser proof: 277 exact HTTP image decodes, gallery in 3 languages, portrait lightboxes, pantheon, narrative, mobile archive, Raven art and map crop, Akhon hidden/explicit-reveal art and text guard all passed. Browser teardown not yet certified as clean.
- Local checkpoint only; live v0.118 unchanged.
