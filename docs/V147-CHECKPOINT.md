# v0.147 — illustration pass complete

## Content
All 122 map/chronicle entries are fully described in Ukrainian, English and Russian and have paintings; 112 independently painted scenes, ten explicitly documented exact-feature aliases. All 144 gallery illustrations now have individually reviewed visual revision history: 112 environment scenes, 18 High Ones, 11 dialogue portraits and 3 named book portraits. No unreviewed original art record remains in the manifest. These are original hand-painted-style digital studies with regional palette and architectural variation; creator-approved mouse and landscape references guided the final visual direction.

Final 12 environment replacements: Revirrium, Rifus, Rata, Staden Refuge, Great Yanden Crossing (dry cut-rock road, no false bridge), Rineilan, Samora, Hvella, Ulgenton, Eye of Latgun Lake, Virminyon, Yanteym. The last five High Ones: Merfaviel, Near Horror, Neil, Safir, Vistr. All main and thumbnail file dimensions, bytes, SHA-256 and prior provenance are recorded. The v0.146 eight-art batch completed Akhon, Raven's March, Khreigriar hand repair, Vigerval painting, Shtavern and all three historical hats. Source geography and spoiler rules remain unchanged.

## Verification
- `scripts/check-data.mjs`, `scripts/audit-atlas-coverage.mjs --complete`, TypeScript, Vite and `git diff --check` passed.
- Actual lightweight browser: all 277 main/thumb images decode over HTTP at exact dimensions; all 3-language gallery/pantheon/chronicle/lightbox checks, mobile archive, narrative, Raven's March and Akhon hidden/reveal guards passed. Test had a teardown hang after the final successful assertions; the test process alone was interrupted.
- Independent v0.146 native GPU smoke (3D bundle and source assets identical to v0.147): RTX 3070, cool baseline 52°C, Raven neighborhood 25× median 60 FPS (60/60/59); selected Raven economy 36× median 30 (30/30/30); Eastern Staver descent 36× median 60 (60/60/60). Grounded correct Raven marker, 9 bridges, 40,822 source road triangles, 13,476 river triangles, zero afloat land markers, zero ship drift error, terrain-integrated road, bridge seam/lookup error <0.001, zero JS/HTTP errors; 39 source hashes unchanged. GPU returned to 53°C idle. The test assertions passed before a separate teardown hang; only the test process was interrupted.
- Native map road, water, clouds, settlement terrain and source route data remain unchanged since their separately verified passes. The CK3-inspired artistic/rendering benchmark remains an aspiration, not a claim of identical fidelity.

Local candidate only. Public v0.118 remains unchanged until creator expressly approves publication.
