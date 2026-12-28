# Regional art edition: living models, local landscapes, and a unified interface

The atlas does not introduce new kingdoms, geographic coordinates or canonical
historical claims. The rendered scenes interpret the established map and
Marco Venturi's full-color painted world. The original illustrated 2D chart
remains a separate mode.

## Seven native signature landmarks

| City | Original modeled component | Authored geometry |
|---|---|---|
| Vigerval | Gothic cathedral | 38,222 triangles |
| Arkheit | Fortified river gate | 20,962 triangles |
| Seismit | Merchant arcade | 27,618 triangles; real open arches, guild textiles, dormers, market stalls and ivy |
| Metronus | Domed civic palace | 26,266 triangles; sandstone, terracotta, gold ellipsoid dome with smooth normals |
| Fer | Military citadel keep | 19,543 triangles; battered bastions, recessed vault, stone parapets and moving red standards |
| Asaliy | Civic council hall | 23,208 triangles; open Gothic arches, rose tracery, blue slate and golden sandstone |
| Karve | Winter hall | 20,322 triangles; irregular rooftop snow, dark masonry, defensive towers and timber market stalls |

The optional landmark components are loaded only when a visitor approaches
their city in the 3D map or inspects them in the studio. Every city retains
its regular geometry if an optional model is unavailable. The original
paintings remain linked as visual references, with SHA-256 manifests beside
the model assets. The native studio also has a separate close-inspection
control for each authored landmark. It can download the exact original GLB
rather than a screenshot or an invented reconstruction.

![Native Seismit model](v60-seismit-blender.webp)
![Native Metronus model](v62-metronus-blender.webp)
![Native Fer model](v63-fer-blender.webp)
![Native Asaliy model](v67-asaliy-studio.webp)
![Native Karve model](v67-karve-studio.webp)

## Distinct regional landscape

Metronus and the illustrated Honar region have original olive and cypress
silhouettes, sculpted at two levels of detail, and two native stone/terracotta
district modules inspired by the existing colored artwork. These replace the
northern timber houses only in the appropriate existing settlements. The
registered forest and road data are preserved. Close mountains have a small
budget of contour-aligned native fracture shelves.

![Actual Honar WebGL scene](v65-honar-city-day.webp)
![Authored Honar houses](v65-honar-district-modules.webp)

Asaliy's outskirts now use an independent civic kit (5,860 triangles across
19 material batches): limestone townhouses, real open market arcades,
blue-gray slate and arched windows. Fallback uses the original terrain-aware
district geometry if the optional asset is unavailable. This is a local
interpretation of the existing artwork, not new named settlements.

![Asaliy native civic kit](v68-asaliy-districts-blender.webp)
![Asaliy in the actual atlas](v68-asaliy-civic-day.webp)

Karve Lattun has its own local population of snow-laden firs, with
individually modeled branches and irregular patches of raised snow geometry.
The existing registered land and terrain exclusions remain authoritative.
Wind-scoured snowfields in the real terrain material connect the trunks to
the original winter painting. The independent vegetation toggle hides these
trees; the illustrated 2D mode never changes.

![Karve actual winter harbor](v69-karve-snow-firs-day.webp)

## Interactive living collection

The detailed horses in merchant wagons use the existing skinned horse asset
and visible harness traces anchored to the moving neck/chest joints. The
source model attribution remains in [FAUNA-ASSET-PROVENANCE.md](FAUNA-ASSET-PROVENANCE.md).
Small cargo vessels now respect regional map scale at close zoom, track the animated water surface through pitch and roll, and produce foam wakes at the waterline.
Native merchant textiles use a shared, wind-deformed per-vertex motion field
while rods remain fixed; reduced motion uses a frozen state.

![Native WebGL cargo wagon](v61-cargo-wagon-studio.webp)

Map wildlife also now derives its body orientation from the real terrain
normal under its footprint. Local sole-contact sampling remains unchanged;
body lean is bounded, and fallback motion stops during stationary grazing
windows. The real WebGL test observed eight skinned animals with nonzero
terrain tilt while preserving their bounded sole-contact error.

The close wildlife habitat employs small native 3D understory plants:
235 meadow flower instances, 132 woodland fern and mushroom instances, or
72 winter twig clumps. Separate depth-tested atmospheric particles express
pollen, subdued woodland motes or snow. The vegetation and atmosphere share
the study animation clock; pausing the animation also pauses the habitat.
The exported original skinned GLB remains isolated from the scenery.

![Actual meadow habitat](v73-horse-habitat.webp)
![Actual woodland habitat](v73-deer-habitat.webp)

## Consistent visual language

The interface uses a restrained brass, dark slate and burgundy palette,
locally hosted Latin/Cyrillic fonts, illustrated folios and accessible
real-text labels. Layout covers the main map, three levels of galleries,
historical records, pantheon, dialogue chapters, model studio, guided
journeys and the independent dialogue/draft workshop. Screenshots are real
browser captures of the implementation, not generated interface mockups.

The sound panel now gives independent stored music and nature levels plus
a master level, localized accessible labels and numeric percentages. Peak
compression protects the existing mix; all audio remains the previously
licensed WEND soundscape, with no new music or external generation.

![Independent sound channels](v73-audio-mixer-desktop.webp)
![Localized narrow-screen mixer](v73-audio-mixer-mobile-uk.webp)

![Actual atlas](v56-desktop-atlas.webp)
![Actual model collection](v57-model-gallery.webp)
![Actual narrative workshop](v58-flow-desktop.webp)

## Reproduction

Native asset build scripts are in `scripts/signature-architecture/` and
`scripts/modular-architecture/`. Each uses the existing project's materials,
exports the true editable geometry, and includes a source/artwork provenance
manifest. The browser test suites exercise actual shaders, optional-asset
fallback, localized and resized views, real GLB export, real route motion,
and the independent canonical 2D map. See `scripts/smoke-*.py` and the CI
workflow for exact checks.

## Real hardware verification

On the RTX 3070, ANGLE Direct3D11, 1440×900, high quality, five settled frames-per-second samples in each of Metronus, Seismit, Fer, Asaliy, and Karve reported 60 FPS. Geometry ranged from approximately 0.63 to 2.32 million visible triangles. This is a measured test of the v0.67 runtime, not a performance guarantee for other machines. The v0.69 repeat run, after adding Asaliy civic architecture and Karve snow firs, again reported 60 FPS in all 25 high-quality samples (approximately 1.28–2.29 million visible triangles). Seven authored landmark and district GLBs were imported and reopened with packed images in Blender 3.0.0.
