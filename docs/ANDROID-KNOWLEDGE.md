# WEND portable knowledge pack (schema 1)

This is a distribution-neutral export for a future Android/Unity importer, not a Unity project or integrated Android feature. All linked assets are ordinary relative files and no browser, Node, TypeScript or articy runtime is needed to consume the resulting UTF-8 JSON. The exporter alone uses the repository's TypeScript dev dependency.

## Reproduce and verify
From the committed atlas checkout:

```powershell
node scripts/export-android-knowledge.mjs --root . --out V:/WendAtlas/WEND-knowledge-vNEXT --copy-assets
node scripts/check-android-knowledge.mjs V:/WendAtlas/WEND-knowledge-vNEXT
```

For a smaller transfer, omit --copy-assets and resolve manifest paths against the same committed repository public/ directory. Always export to a new or empty directory; stale files would undermine spoiler separation. The exporter rejects tracked dirty sources and verifies that HEAD did not change during the export. The source version and full Git commit are in each manifest (no wall-clock timestamp).

## Contents and importing

Each projection is a self-contained folder with manifest.json, per-file SHA-256 and sizes. assets.json lists exact path, SHA-256, bytes and original artwork dimensions where known. With --copy-assets, map/... paths resolve beneath assets/. Paths are never web URLs. artworks.json retains the original art revision and source hash manifest (filtered to selected artworks in safe). Full includes the original map rasters and all current approved art manifest entries. Geometry includes source pixel dimensions, layer extents, derived geographic masks, active relief and road profile, and source-backed bridge and caravan geometry. Derived relief and atmospheric caravan routes are artistic interpretations, not measured coordinates or new canon.

* map-entries.json: source-derived place and chronicle entries with original stable ID, normalized xy with top-left origin, named type, original layer visibility, spoiler, confidence, source labels, exact asset paths, en/uk/ru names and descriptions.
* map-geometry.json: source map dimensions, layer extents and pixel positions. Unity world mapping is importer-specific (e.g. horizontal x, vertical z with y inverted); never replace source normalized coordinates with scene coordinates.
* world-evidence.json: original schema v1; epoch before/during/after is an evidence grouping, not surveyed historical boundaries, and unknown chronology stays unknown.
* history-journeys.json: stable source route ID and ordered thematic stops. Stop identity is route ID plus stop ordinal/entry ID; ordering is not chronological. Original subject, source refs, localizations and cover art are retained.
* historical-people.json, historical-relations.json: source identity, roles, attribution, relationships, source-backed map anchors and art.
* encyclopedia-graph.json: source-derived nodes and edges, with preserved optional original graph artwork, source references and explicit high/none visibility. Nodes preserve canonical IDs. For edges without source IDs, deterministic relation ID is SHA-256 of unordered endpoint IDs plus original English relation label and source reference, truncated to 24 hex characters. A substantive label/source edit changes that ID by design; do not use relation IDs as player save progression keys.
* codex.json and pantheon.json: original articles, High Ones, divine relationships and artwork; source attribution preserved.
* narrative.json: original conversations, node/choice IDs, flags and discoveries; retain IDs scoped by conversation and node, not global. Speaker records include local text and separate portrait paths. Dialogues are editorial dramatization, not verbatim historical records.

Use a JSON parser supporting dictionaries (e.g. Newtonsoft Json in Unity); JsonUtility alone cannot deserialize all of these dictionaries. Preserve unknown fields for schema migration and join records using source IDs, not translated names. Do not assume every record has a measured date, an illustration or an exact location.

## Spoiler handling

The **safe** folder is physically separate from **full**. Only distribute safe to clients where late-story data must be unavailable. Never bundle full as a hidden toggle in the same install. Safe removes declared high map entries, high-only graph nodes and edges, full-person/divine spoiler paragraphs, high world evidence and codex records. It removes entire routes with high stops/high cover/subject to avoid leaking title or summary, and whole spoiler-flagged dialogues; retained dialogue discovery references and related links to hidden map/codex records are scrubbed. Low spoilers mirror existing Atlas behavior. No known high-map artwork/POI files or their IDs are included. Original source raster layers are not included in safe because painted labels and historical marks cannot be semantically scrubbed automatically; the safe coordinate data remain usable. The safe pack cannot infer unmarked spoilers from prose or visual details, so editorial audit remains needed before real release. Use the source attribution and visibility fields to implement the desired reveal UX.

3D mesh collection, live Three.js rendering, shaders, audio and code-only gameplay logic are deliberately excluded. Android quality/performance, asset conversion and actual integration require separate testing in the Android project.
