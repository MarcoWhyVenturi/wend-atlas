# v0.121 local checkpoint — 29 December 2026

Local only; v0.118 is the independently approved live release.

- Close water shader: derivative-filtered irregular fine chop, paired highlight/trough contrast, localized shallow shelves and source-distance coast wash. Geometry, native shoreline masks, water surface displacement, ship synchronization and water toggles unchanged. Same-camera RTX 3070 comparison: all three scenes held 60 FPS median, zero ship draft error; animated movement and toggles passed. Water-only detail improved on the three scenes; no repeating cyan scallop pattern returned.
- Six new or updated environmental paintings: General Laiti outpost and Azur Pass (distinct from the gate), Arnill Ponds and Imp Colony canonical revisions, Lake Arnill and Dense Idle Forest. Same-point source label and historical marker for Laiti intentionally share its single distinct painting; the Emarit range's two labels are the other explicit alias.
- All 122 records remain trilingual. Twelve geographical context descriptions now use concise in-world prose without technical meta-text, retaining uncertainty and pending author clarification. No new history supplied.
- Coverage: 94/122 map records have assigned paintings, 76 unique environment paintings, 28 missing, 16 unresolved additional shared links plus two exact-feature aliases. The coverage audit explicitly lists these outstanding gaps; no claim of full completion.
- Passed data validation, TypeScript, production build, 199 image HTTP decodes and exact dimensions, three-language gallery/history filter/lightbox/pantheon/narrative checks. WebGL water tests passed before final art-only rebuild.
