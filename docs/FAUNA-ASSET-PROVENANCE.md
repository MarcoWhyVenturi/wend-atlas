# WEND visual fauna adaptation — provenance and reproducibility

The 3D atlas includes two new texture and geometry LODs for each of three animals. These are **adaptations of explicitly CC0-licensed AI-assisted meshes and original source rigs/animations by Grab3D**, not wholly original WEND meshes. The adaptation is implemented in Blender via `scripts/prepare-rigged-fauna.py`. Source assets are not required at runtime. The original WEND low-detail procedural models remain a fallback. The first original proof-of-concept sculpt is a separate unpublished modeling study; it is not the source of these Grab3D adaptations.

| Species | Source | CC0 declaration |
|---|---|---|
| Arabian horse | [Model page](https://grab3d.com/models/animals/arabian-horse/) · [rigged GLB](https://grab3d.com/dl/arabian-horse-rigged/arabian-horse-rigged.glb) | [LICENSE.txt](https://grab3d.com/dl/arabian-horse/LICENSE.txt) |
| Red deer stag | [Model page](https://grab3d.com/models/animals/red-deer-stag/) · [rigged GLB](https://grab3d.com/dl/red-deer-stag-rigged/red-deer-stag-rigged.glb) | [LICENSE.txt](https://grab3d.com/dl/red-deer-stag/LICENSE.txt) |
| Arctic wolf | [Model page](https://grab3d.com/models/animals/arctic-wolf/) · [rigged GLB](https://grab3d.com/dl/arctic-wolf-rigged/arctic-wolf-rigged.glb) | [LICENSE.txt](https://grab3d.com/dl/arctic-wolf/LICENSE.txt) |

The upstream author discloses AI-assisted base meshes and textures made with Meshy, then cleaned and rigged in Blender. Source licensing: [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/). This does not change the separate rights notice for WEND's original world, artwork, music, branding and lore.

WEND adaptation: triangle reduction to 50,000 study / 10,000 map, resized PBR textures, matte material adjustment, color variations, browser skeletal animation state changes, horizontal root-motion correction, geometry-based sole-grounding, and an additional original browsing (horse/stag) or sniffing (wolf) animation. The portable study GLBs retain all five source animation clips plus the added original clip. The exported base source rig contains 53, 48 and 34 joints respectively. Preview thumbnails are captured from actual WebGL model views rather than AI illustrations. The world map retains its registered geography and originally authored 2D chart; packs are illustrative, not assertions of new canon.

To reproduce locally: download the three rigged files into a private source directory as `arabian.glb`, `stag.glb` and `wolf.glb`; run `WEND_FAUNA_SOURCE=/path/to/source blender -b --python scripts/prepare-rigged-fauna.py`. The six optimized GLBs appear under `public/map/3d/rigged`. The optional Blender source outputs are written to the directory named by `WEND_FAUNA_BLEND` (defaults to `/tmp/wend-sculpt`). Blender 4.3 or compatible is recommended for the script. The portable GLBs can be imported by earlier glTF-compatible Blender versions. The public model viewer identifies the source under the animation controls.

## Avian LODs — CC BY 4.0

The following bird geometry, textures, rigs and motion were created by **vinish.dev**. The WEND adaptations use Blender mesh decimation and resized textures, retain the authored rigs and clips, and add browser-specific alternating powered flight and gliding, formation placement and banking. The original project attribution is embedded in each GLB and displayed on the inspection panel. These are third-party CC BY 4.0 assets, not original WEND bird sculpts.

| Model | Source | License |
| --- | --- | --- |
| Red Tailed Hawk | [GLB source](https://vinish-models.pages.dev/eagles-hawks-and-owls/red-tailed-hawk.glb) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Herring Gull | [GLB source](https://vinish-models.pages.dev/birds/herring-gull.glb) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Raven | [GLB source](https://vinish-characters.pages.dev/premium-birds/raven.glb) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

Author and original collection: [vinish.dev/free-3d-models](https://vinish.dev/free-3d-models/). The CC BY 4.0 license applies to these models; the atlas's own copyright and license do not supersede it. Reuse the adapted asset with this attribution, the license link, and an indication of modifications.
