# Historical journeys staged patch

Base: 18f22d6. Main checkout has not been modified.

Copy these additive files from work into the same relative paths in the target:
- src/history-journeys.json (portable Android-ready schema v1)
- src/history-journeys.ts
- src/history-journeys.css
- scripts/check-history-journeys.mjs
- scripts/smoke-history-journeys.py (optional browser smoke; not executed here)

Run apply-integration.py with the target checkout path. It applies 4 exact anchor groups across src/journeys.ts, src/main.ts and src/chronology-ui.ts, validates all anchors before modifying any file. Never copy the full three integration files over someone else's work. If anchor mismatch, read patch-*.json and merge around the current code instead. The chronology launch is after connections(person.id,l), compatible with the graph agent's use of the preceding anchor. No package version, original routes list, art manifest or build scripts changed.

## Feature
Three groups on the existing journeys screen. 15 hero and 8 event thematic journeys, 70 chapters, 60 normally visible. Actual portrait art, location art, source notes, map coordinates, back/next/play/exit and step selectors. Starts paused to read historical narrative. Existing 4 geographic tours are unchanged. Historical routes never draw fictitious travel path lines, and the map camera focuses the actual registered 3D settlement anchor where available. Hero archives and relevant events link directly to their journeys. Active chapter reconciliation hides even publicly mappable locations when the chapter has a high spoiler; all-high routes disappear. Three languages, compact/mobile styling, existing reduced-motion preferences preserved.

Source: author-provided WEND bestiary exact file SHA256 69390cfc1097e783c14106d167b487087e5ebb9093d387224d3f2b4b2533df8b, archive person record references and current author-confirmed chronicle lore. The source was read directly for individual episodes, including bestiary #1, #2, #34, #37, #38, #39, #40, #61, #64, #66, #69, #70, #74, #79. The thematic sequence is not a claimed chronological travel path; no invented dates or coordinates.

## Verification
From staged work, tsc --noEmit passed. With WEND_PUBLIC_ASSETS pointed to the actual checkout/public and WEND_REQUIRE_ALL_HERO_JOURNEYS=1, node scripts/check-history-journeys.mjs passed: 15 hero routes; 8 event routes; 70 chapters; 60 public chapters; all referenced assets exist. Future heroes can be added independently; optional completeness flag can be omitted until their journeys are curated.

Browser/GPU tests not run per root coordination. The opt-in smoke harness can be used against integrated dist with WEND_TEST_DIST, optional WEND_CHROMIUM and WEND_HISTORY_PROOF output folder. Run existing geographic/scenic smoke too when root owns browser.
