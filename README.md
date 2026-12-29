# WEND — The Living Atlas

**An interactive cartographic experience set in the world of WEND: The Age of Battles and Kings.**

Explore a hand-painted fantasy continent as a living miniature: travel between settlements, inspect the history of kingdoms, sail across moving seas and discover the stories hidden along the roads. The atlas brings the authors' established geography and lore together with an interpretive three-dimensional presentation.

[Explore the live atlas](https://marcowhyventuri.github.io/wend-atlas/).

## Explore the living world

[Open the interactive atlas](https://marcowhyventuri.github.io/wend-atlas/) · [Dialogue Flow Explorer](https://marcowhyventuri.github.io/wend-atlas/flow/)

![Actual WebGL terrain and animated world](docs/latest-world-relief.webp)

![The independent original 2D map and illustrated destinations](docs/latest-welcome-2d.webp)

![Living 3D geography and the new illustrated destinations](docs/latest-illustrated-destinations.webp)

![Vigerval with the redrawn city record on the actual 3D map](docs/v50-live-map.webp)

### The cartographic experience

![Honar: live geography, ships, roads, cultivated fields, real settlements and navigator](docs/latest-rural-coast.webp)

![Snow over the northern realm; actual 3D map and navigator](docs/latest-snow-and-navigator.webp)

### Worldbuilding and illustration

Every environmental illustration, High One and narrative portrait has been redrawn in full color, using the expressive layered brushwork of Marco Venturi’s own artwork while retaining the original WEND palettes. [Art direction and asset provenance](docs/ILLUSTRATION-STYLE.md).

![Original-color scenes and newly painted full-color environments](docs/v50-environment-comparison.webp)

![The complete illustrated gallery, real browser screenshot](docs/v50-art-gallery.webp)

![High Ones in the unified illustration style](docs/v50-pantheon.webp)

![Narrative dialogue with the new portraits and location artwork](docs/v50-narrative.webp)

The canon of [divine sacrifice](docs/CANON-DIVINE-SACRIFICE.md) explains the irreversible cost of a High One’s gift to mortals.

Historical archive and relationship graph: [archive](docs/latest-archive-people.webp) · [pantheon graph](docs/v16-divine-web.webp) (earlier build screenshots).

### The model gallery

![Nine unique capital miniatures rendered directly from the atlas](docs/latest-capitals.webp)

![The full gallery of actual model studies and heraldry](docs/latest-model-gallery.webp)

![The signature city collection, filtered and inspected in the gallery](docs/latest-model-gallery-grid.webp)

![The actual model inspector with clear mobile framing](docs/latest-model-viewer-mobile.webp)

![Actual WebGL animal habitat, with rigged motion and scanned vegetation](docs/latest-wildlife-habitat.webp)

![Seismit trading hall and fortified marketplace in the real atlas](docs/latest-seismit-market.webp)

![Vigerval’s signature cathedral on its sculpted natural mountain shoulder](docs/v51-vigerval-day.webp)

![Arkheit’s native river gate and working quays](docs/v52-arkheit-day.webp)

Explore the [authored Arkheit river gate](docs/ARKHEIT-RIVER-GATE.md) and the [close-view framing and refined shore water](docs/CLOSE-COMPOSITION-AND-SHORE.md).

The [geological city shelf, chimney smoke and freshwater current](docs/VIGERVAL-GEOLOGICAL-SHELF.md) refine the living 3D settlement without moving its original cartographic anchor.

Explore the [original Gothic cathedral](docs/VIGERVAL-CATHEDRAL.md) and [modular architecture](docs/MODULAR-ARCHITECTURE.md) at the new 36× close zoom. The model inspector offers live, optional natural habitats for three land animals. Explore three distinct biomes (meadow, forest, and boreal snow), including individually modeled spruce needles and textured terrain. View the rigged animal in context or return to the neutral studio; the original model export remains independent. See [habitat provenance and motion notes](docs/HABITATS.md).

### Regional art edition

The [regional art edition](docs/REGIONAL-ATLAS-ART-EDITION.md) brings together seven native landmark models, fully local Honar architecture and vegetation, articulated harness horses, close-inspection views, original mountain strata, and the unified cartographer interface.

![Metronus in the actual 3D atlas, with its own landscape and architectural vocabulary](docs/v65-honar-city-day.webp)

![The native landmark studio, rendered directly from the model](docs/v62-psd-181-landmark.webp)

![New original Fer citadel keep, rendered in Blender](docs/v63-fer-blender.webp)

### Narrative design

![The session-local drafting desk: trilingual node and choice editing, destinations and flags](docs/latest-narrative-drafting.webp)

![An actual portable local draft tested in the live branch simulator](docs/latest-draft-preview.webp)

[Download a noncanonical sample draft](https://marcowhyventuri.github.io/wend-atlas/flow/examples/union-local-draft.json) and reopen it with **Import draft JSON**. The example was exported from the real drafting desk and replayed after reimport.

<details>
<summary>More actual screenshots from the development process</summary>

The following screenshots record earlier implementation milestones.

![Volumetric cloud development](docs/v09-world-final.webp)
![Locally exported photo](docs/v15-photo-export.webp)
![Moonlit relief](docs/v17-shadow-night.webp)
![Original illustrated scene](docs/v07-vigerval-lightbox.webp)
![The approved High Ones](docs/v11-dark-grid-final.webp)
![Story preview](docs/v08-shtirn-opening.webp)
![Eskop mill](docs/v10-eskop-latest.webp)
![Bridges](docs/v13-bridges.webp)
![Merchant wagon](docs/v14-covered-wagon.webp)

</details>

World and original project: **Marco Venturi and Serhii Slobodyanuk**.

## What's inside

- Two independent cartographic modes: an illustrated 2D author map and an actual WebGL strategy relief; interactive 2D fallback on devices without WebGL.
- The author's map, 97 named and five provisionally described cartographic anchors with individual descriptions, 20 researched historical points and 62 original environment concepts.
- An illustrated index with 62 distinct full-size environment paintings (including unique artwork for every city and capital), lightweight preview cards, keyboard navigation, and links back to the relevant geographic record.
- Four map-lens presets (Living, Political, Chronicle and Nature), with individually adjustable layers and preserved source geography.
- Illustrated atlas destinations, a localized wordmark and genuine staged loading with a progress indicator. Gallery toolbars remain accessible while browsing long collections; automatic 3D labels avoid the map controls and screen edges.
- A dedicated high-resolution render of Vigerval in the model gallery, with a safer inspection-camera framing checked on desktop and narrow screens.
- A world navigator derived from exact registered map layers, with the actual camera footprint, direct map navigation, keyboard panning, and compact mobile support.
- A searchable trilingual index (English, Ukrainian and Russian), illustrated place records, historical layer controls and optional story spoilers.
- A sculpted mountain and land mesh with procedurally shaded natural surfaces, a separate 3D ocean with multidirectional geometric swell, wind ripples, coastal foam and reflections, dense instanced woods, eight ray-marched volumetric cloud banks with internal light and parallax, and articulated ship, animal and bird models.
- Optional local 3D snow, coastal rain, dry-land dust and woodland pollen; a slow initial load includes a genuine independent 2D escape hatch.
- Three independent lighting presets with smooth transitions, responsive moonlit terrain, warmed sunset reflectance, and settlement lights; the original 2D chart always retains its original colors.
- Directional terrain shadows calculated from the actual 3D heightfield, valley occlusion, longer sunset shadows, moonlit slopes and shading across rivers and roads. The quality presets adjust ray-march samples.
- Four coastal text anchors that lie off the derived terrain are visually grounded on the nearest supported shore; canonical 2D anchors and historical coordinates are unchanged.
- Regional climate and mountain relief, eroded rock shoulders, differentiated wet meadows, cooler snow even at sunset, separate animated 3D river surfaces following the exact recorded channels, distinct inland lakes and marine water, more naturally shaded forests and cloud banks.
- Weathered 3D road surfaces traced from the existing reconstructed road linework, nine real geometric stone and timber bridge miniatures at detected water crossings (illustrative, not new canon), and clear roads and riverbanks free of misplaced trees.
- Twelve decorative merchant routes traced along the reconstructed road mask, with articulated horses, covered and open cargo wagons, moving wheels and harness traces, bridge-aware placement, and an independent visible layer. These are illustrative travellers, not new historical lore.
- A cartographer’s photography studio with fullscreen composition, optional title frame and labels, PNG downloads rendered at up to double screen resolution (maximum 4096 px), and shareable view links restoring location, language, camera angle, map mode and light. Both WebGL and illustrated fallback support local export.
- Three localized graphics presets (economy, balanced, high), adjusting actual renderer resolution, cloud ray-march samples and woodland density; the illustrated 2D chart is unaffected.
- Eighteen branching, illustrated conversations with 130 localized nodes, eleven original guide portraits and 56 journal discoveries, with optional spoiler gates and saved progress. Three fictional role-play encounters have distinct choices and endings without changing world canon.
- A session-local dialogue drafting desk with portable JSON import and export: edit all three languages, speaker, choices, destinations and flags; add connected endings, validate references and cycles, immediately simulate the draft and export its own JSON with derived QA. Imported drafts reopen in the editor for review, with bounded validation and preserved canon/spoiler metadata. Published stories and exports remain immutable.
- An interactive pantheon relationships diagram with eighteen deity portraits, ten explicitly attested personal bonds and whole-allegiance attitudes, filters, directional arrows, and accessible full-portrait dossiers in all three languages. No unspecified individual feuds are inferred.
- An [interactive Dialogue Flow Explorer](https://marcowhyventuri.github.io/wend-atlas/flow/) inspired by articy:draft, with playable preview, single-flag and conjunctive conditions, a zoomable branching graph and portable JSON/CSV exports (not a native Articy project). A 92-path test matrix is derived from the authored graph, with replayable sequences, expected flags and discoveries, CSV export, and an undoable playthrough trail.
- Relief-draped double-line political boundaries derived only from 873 original painted dots; the original dotted 2D layer remains byte-identical.
- Corrected fractional frame pacing for 75–165 Hz displays and lightweight live render statistics. The 30 FPS economy and 60 FPS normal targets adapt to the actual available display callbacks.
- Original painted meadow, granite and dry-earth material tiles, blended into the 3D relief using mirrored triplanar texture sampling while preserving the original map climate and coastline.
- Terrain-conforming contact shadows beneath existing settlement models, with 1,890 decorative rural elements such as fences, bales and miniature shelters around established cities.
- More detailed rock strata, coastal antialiasing, calmer ocean shading with moving broken wave crests, richer canopy geometry and local ground shading, scattered rock outcrops and interpretive small fields near established settlements.
- Live rotatable 3D inspection for settlement landmarks and country shields, alongside concept illustrations; distinct Gothic fortifications, fortified market towns, ruined city districts, coastal harbors and an animated waterwheel at Eskop. Four signature multi-level city dioramas: Gothic Vigerval, the Seismit market precinct, domed and terraced Metronus, and the snowy harbor at Karve Lattun. Every capital has its own architectural silhouette, with regional harbor, northern, woodland, lake and sandstone town styles for the smaller cities.
- A searchable full 3D gallery of 35 exhibits: twelve living models, ten signature city miniatures, and thirteen original heraldic symbols with direct relief inspection.
- Download actual model geometry and materials as GLB, with sampled articulated transform animation when available. Continuous procedural sail/cloth vertex deformation is preserved only as a static pose in exported files, not claimed as a baked cloth animation.
- An eleven-model living collection with four ship designs, horse and deer studies, three birds, and two articulated merchant wagons; real rendered thumbnails, independent movement and orbit controls, and localized descriptions.
- Thirteen original coat-of-arms textures on convex, beveled 3D shields; responsive projected labels and a lockable north-oriented camera. The author’s map is never substituted with altered geography.
- Four guided geographic journeys with 24 stops, cinematic camera movement, pause/resume and route overlays in both 3D and 2D.
- A trilingual Pantheon of all 18 High Ones, with the approved divine portraits, three allegiances, documented relationship links, related map places, and spoiler-protected history.
- A world codex of 15 illustrated thematic dossiers in all three languages, with linked locations and spoiler protection.
- Animated, dissipating three-dimensional foam wakes aligned to the ocean, independent of hull roll; and anatomically refined wildlife models with sculpted muscles, coats, jointed hooves and individually shaded antlers.
- Sixteen of the established environment concepts have been individually remastered at about 1672 × 941 while preserving composition and story; every one of the 53 full published paintings is at least 1250 pixels wide.
- A full illustrated gallery of 53 environment concepts, including every city and capital, with localized search, realm/city/landscape filters and full-size art previews.
- The Archive of Ages groups all 20 canonical historical records into six evidence-based sections, keeping uncertain sequences and map variants distinct, and documents fifteen figures from the WEND bestiary with twelve source-attested relationships with related locations and spoiler controls. Historical figures are searchable and link back from every associated map record.
- Optional atmospheric original score and regional soundscapes that follow the camera; independent controls for music and nature.
- Desktop and touch-friendly layouts, zoom, pan, orbit, keyboard navigation and world reset.

The conversations are fictional editorial dramatizations based on established lore, not new historical transcripts or canon. The three-dimensional elevation, animated wildlife, celestial backdrop and soundscapes are **artistic interpretations**. They are not new geography, historical evidence, or claims about exact terrain heights. Where the source provides no historical account for a place, the atlas identifies it as a map location without inventing one.

## Technology

TypeScript, Three.js, Vite, Web Audio and standard browser APIs. The application is static and does not require a backend, database, sign-in or runtime AI service. The soundscape plays only after the visitor enables audio.

### Local development

Node.js 22+ recommended.

```sh
npm ci
npm run check
npm run dev
```

Production build:

```sh
npm run build
npm run preview
```

The build creates a static `dist/` directory ready for deployment.

Production browser checks and the separate regional architecture gate both run automatically before deployment. To repeat them locally after a build:

```sh
python -m pip install -r scripts/requirements-smoke.txt
python -m playwright install chromium
python scripts/smoke-browser.py
python scripts/smoke-architecture.py
python scripts/smoke-life.py
python scripts/smoke-photo.py
```

The gate checks actual WebGL, the separate 2D mode, lighting, model inspection, an animated landmark, dialogue conditions, the mobile art viewer, the Pantheon and its spoiler gate, and no-WebGL fallback. It rejects shader, JavaScript and missing-resource errors; the deliberate disabled-WebGL context error is expected only in the fallback test.

### Project structure

- `src/scene.ts` / `src/scene-terrain.ts` / `src/scene-heraldry.ts` / `src/scene-models.ts` / `src/scene-ecology.ts` / `src/scene-clouds.ts` – map rendering, terrain, interactive markers, and animated miniature models.
- `src/main.ts` / `src/style.css` – atlas interface, localization controls, accessibility and navigation.
- `src/atlas-public.json`, `src/places-lore.json`, `src/places-names.json`, `src/places-geo.json` – curated cartographic and world-lore data.
- `src/codex.ts` / `src/journeys.ts` – localized cultural and historical dossiers and curated geographic journeys (not historical itineraries).
- `src/narrative-data.ts`, `src/narrative-ui.ts`, `public/flow/` – authored dialogue graphs, persistence, and the standalone narrative workshop.
- `src/scene-inspector.ts` – live 3D inspection of the atlas’s models.
- `src/sound.ts` – optional adaptive soundscape playback.
- `public/map/` – selected map layers, derived terrain data and artwork required by the atlas.

## Credits & scope

This is a standalone companion atlas, not the source code of the WEND or EPOCH browser MMORPGs or their Android project. No server credentials, player records, private database exports, or game source repositories are included.

See [NOTICE](NOTICE.md) for authorship and asset-use information. This repository is public for viewing and portfolio purposes; publication does not grant blanket reuse of the world, illustrations, soundscape or branding.

### Visual terrain and wildlife pass

- A deterministic offline 16-bit relief reconstruction with thermal weathering and illustrative drainage, generated from the exact original coastline and river masks. Original 2D layers are unchanged.
- Three distinct skinned, PBR wildlife species in two quality levels, with six selectable animation clips including WEND-specific feeding or sniffing motion. [CC0 source attribution and Blender adaptation workflow](docs/FAUNA-ASSET-PROVENANCE.md).
- Terrain-checked, regionally styled city outskirts appear at close zoom. A dedicated scenic camera preset allows deeper terrain exploration without replacing the illustrated 2D map.

### Avian life and cathedral-city study

- Three fully skinned bird species, with independently selectable flight and gliding animations, geographical flock placement, banking and separate map/study LODs. Third-party source models by Vinish.dev are CC BY 4.0; embedded GLB attribution and original source links are retained.
- Redesigned Vigerval as a three-precinct cathedral city: tiered walls, distinctive Gothic spires, dark slate, small merchant courtyards, and detailed processional stairs. The registered geographic point is unchanged.
- Close-range instanced crowns have genuine individual foliage/needle volumes; they share the original instance placement with the far LOD. Freshwater shader adds shallow banks and finer flowing highlights.

### Close landscape and interface refinement

- The original WEND UI artwork supplies subtle leather insets and engraved corner pieces; the redesigned brass compass, navigation states and map controls remain fully localized, selectable browser UI.
- A second deterministic mountain-interior pass adds narrow rocky spines only inside the recorded highland mask; rivers and coastlines remain registered. Near terrain uses more precise normals and actual slope-aligned crag instancing.
- Terrain-view wildlife casts dynamic soft contact and flight shadows; ocean surf and the multi-directional wind ripple shader move independently of the separate illustrated map. Economy graphics omits the more expensive near details.

### Maritime and architectural refinement

- Fine water tiles subdivide real wave geometry around the camera, matching the neighboring coarse edge displacement. Distant water uses one overview mesh, preserving draw-call efficiency. Directional ripples, coastal foam and reflected light are shader-driven.
- Four independently animated ship designs have weathered stitched sails, darker hull gradients, raised deck grating, rope coils and cargo hardware. Each still exports as a real animated model.
- Original generated ashlar, slate and paving albedo/height pairs, stronger Gothic tracery at Vigerval and restrained dark-stone pigments. [Material source and processing](docs/ARCHITECTURE-MATERIALS.md).

### Live ecosystem and original heraldic relief

- Four near-view tree forms now have real branching bark geometry, six terrain-detail albedos, a bark albedo/height pair and small 3D reeds following the original waterways. [Original material prompt and derivation](docs/ECOSYSTEM-MATERIALS.md).
- Far and studio wildlife remain independent of scenery scale. Close-map deer, horses and wolves are proportionate to the trees, with independent drift, ground-tested pauses, and species-specific pacing; solitary raptors and rotating gull/raven formations alternate flight and glide.
- All 13 exact original heraldic motifs now have tessellated physical embossing and improved sampling, and their original authored image hashes are unmodified. [Heraldic technical notes](docs/HERALDIC-RELIEFS.md).

### v0.36 — Regional light and living detail

- True local directional-light depth shadows from regional settlements in high-quality close views; soft fill and lit cathedral glass retain readable day, dusk and night architecture. Cached depth capture refreshes as the view and light change.
- Deterministic 3D grass and understory in near regions, with bounded tile caching and original road, water and settlement clearings respected.
- Hover and click map ships, birds and wildlife to inspect the matching full animated model. The three-language guide and hover labels explain this interaction.
- The independent 2D chart is not tone-mapped or shadowed; a same-view comparison against v0.35 produced identical canvas RGB pixels.
- Five additional production-browser regional checks cover grass, live picking, lighting and the independent 2D mode.

### v0.37 — Scanned natural surfaces

- Eleven adapted CC0 Poly Haven nature variants, including six moss rocks, three pine forms, a boulder and a coastal cliff, optimized in Blender for nearby terrain. Full source UVs and normalized geometry, with 3D needle clusters and source foliage motion.
- Real map rock and cliff detail follows the original relief and coastal land samples, preserving original geography. Heavy near forests have a bounded LOD budget and original fallback; source models never appear in the illustrated 2D chart.
- Verified source attribution, geometry counts and binary hashes are recorded in [natural model provenance](docs/NATURAL-MODELS.md).

### v0.38 — Scenic journeys and engraved atlas controls

- Principal atlas controls now use custom sculpted SVG brass glyphs and existing WEND decorative medallion/plate assets; utility icons remain simple and legible. Refined desktop/mobile framing and non-overlapping journey controls.
- More natural shallow shoreline color, real wave attenuation at land, softly reflected registered moving cloud banks, irregular moving whitewater and river flow/edge ripples. Source geography unchanged.
- Optional scenic guided camera chooses close-up angles and levels per place, flies out/in on long transitions, and can be paused; reduced-motion users retain ordinary map-scale journeys by default. Geographic stops and historical source remain exactly as before.
- Five further production-browser scenic journey checks cover the actual harbor and capital, reduced motion, HUD sizing, and independent 2D mode.

### v0.39 — High-resolution terrain and near camera efficiency

- The 16-bit interpretive height source is now 2400×1256, twice the sample density along each axis. Fine mountain crags are real geometry, with exposed stone strata under steep snow; the registered coast, river and original 2D layers are unchanged.
- Near forest instance buffers compact against a conservative actual camera frustum; only off-camera crowns, shadows and trunks are omitted, retaining the original source matrices, far fallback and bounded scanned nature LOD.
- Matched regional QA renders showed approximately 24–26% fewer triangles in two scenes, not a frame-rate claim. Exact source geography and relief provenance: [Relief v4](docs/RELIEF-V4.md).

### v0.40 — Living settlements and the dead woodland

- Real vertex-deformed cloth standards are attached to settlement geometry; ten confirmed cities carry the corresponding existing authorial realm crest, derived from the exact atlas enamel. Inspector movement has independent pause and play, and the map retains reduced-motion behavior.
- Regional outskirts have terrain-checked courtyard lanes, timber market stalls, steps, chimneys, distinct stone/slate materials and actual glowing window geometry after dusk. These are illustrative local structures, not new map locations or canonical roads.
- The chronicle explicitly records the dead woodland of Okaime. Four real branching snag forms, broken trees, roots and fallen wood now appear only in the registered Okaime ash biome. Gray ash changes the local atmospheric particle color without asserting an active eruption or the cause of the catastrophe.
- Six additional production-browser checks verify these features, separate 2D, and unchanged unburnt settlement scenery. Regional browser checks run independently from wildlife tests to shorten continuous integration.

### v0.41 — Directional woodland light and refined ground detail

- Actual regional directional depth shadows now include a bounded 1,200-tree proxy budget, using the same immutable placement matrices as the rendered foliage. In a matched forest view, 765 shadow casters add genuine day and dusk silhouettes while preserving the 126 scanned pines and underlying geography. No proxy shadow is shown in 2D or economy graphics.
- Terrain-following paths use a registered cross-section of original road alpha for paired worn wheel bands with the existing authored dirt material. The source road image and map geometry are unchanged.
- Cloth standards are tessellated across 12×16 surface subdivisions for smoother vertex deformation. Okaime deadwood now has continuous tapered curved trunks, integrated root flare and matching near/far branch paths.
- Browser coverage includes actual road-profile loading, bounded tree shadow casters, independent 2D and tessellated banner vertices.
