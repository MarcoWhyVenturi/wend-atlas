# WEND visual fauna adaptation — provenance and reproducibility

The 3D atlas includes two new texture and geometry LODs for each of three animals. These are **adaptations of explicitly CC0-licensed AI-assisted meshes and original source rigs/animations by Grab3D**, not wholly original WEND meshes. The adaptation is implemented in Blender via `scripts/prepare-rigged-fauna.py`. Source assets are not required at runtime. The original WEND low-detail procedural models remain a fallback. The first original proof-of-concept sculpt is a separate unpublished modeling study; it is not the source of these Grab3D adaptations.

| Species | Source | CC0 declaration |
|---|---|---|
| Arabian horse | [Model page](https://grab3d.com/models/animals/arabian-horse/) · [rigged GLB](https://grab3d.com/dl/arabian-horse-rigged/arabian-horse-rigged.glb) | [LICENSE.txt](https://grab3d.com/dl/arabian-horse/LICENSE.txt) |
| Red deer stag | [Model page](https://grab3d.com/models/animals/red-deer-stag/) · [rigged GLB](https://grab3d.com/dl/red-deer-stag-rigged/red-deer-stag-rigged.glb) | [LICENSE.txt](https://grab3d.com/dl/red-deer-stag/LICENSE.txt) |
| Arctic wolf | [Model page](https://grab3d.com/models/animals/arctic-wolf/) · [rigged GLB](https://grab3d.com/dl/arctic-wolf-rigged/arctic-wolf-rigged.glb) | [LICENSE.txt](https://grab3d.com/dl/arctic-wolf/LICENSE.txt) |

The upstream author discloses AI-assisted base meshes and textures made with Meshy, then cleaned and rigged in Blender. Source licensing: [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/). This does not change the separate rights notice for WEND's original world, artwork, music, branding and lore.

WEND adaptation: triangle reduction to 50,000 study / 10,000 map, resized PBR textures, matte material adjustment, color variations, browser skeletal animation state changes, horizontal root-motion correction, geometry-based sole-grounding, and an additional original browsing (horse/stag) or sniffing (wolf) animation. The portable study GLBs preserve the original skin and other non-locomotion clips, with planted idle, calibrated walk and running cycles, an added intermediate trot or pace, and the original browsing/sniffing clip. The exported base source rig contains 53, 48 and 34 joints respectively. Preview thumbnails are captured from actual WebGL model views rather than AI illustrations. The world map retains its registered geography and originally authored 2D chart; packs are illustrative, not assertions of new canon.

To reproduce locally: download the three rigged files into a private source directory as `arabian.glb`, `stag.glb` and `wolf.glb`; run `WEND_FAUNA_SOURCE=/path/to/source blender -b --python scripts/prepare-rigged-fauna.py`. The six optimized GLBs appear under `public/map/3d/rigged`. The optional Blender source outputs are written to the directory named by `WEND_FAUNA_BLEND` (defaults to `/tmp/wend-sculpt`). Blender 4.3 or compatible is recommended for the script. The portable GLBs can be imported by earlier glTF-compatible Blender versions. The public model viewer identifies the source under the animation controls.

## Avian LODs — CC BY 4.0

The following bird geometry, textures, rigs and motion were created by **vinish.dev**. The WEND adaptations use Blender mesh decimation and resized textures, retain the authored rigs and grounded clips, refine the airborne skeletal tracks for species-specific hindlimb posture and seamless flight cadence, adapt the raven tail silhouette and hawk head profile and iris texture, and add browser-specific powered flight, gliding, formation placement and banking. The original project attribution is embedded in each GLB and displayed on the inspection panel. These are third-party CC BY 4.0 assets, not original WEND bird sculpts.

| Model | Source | License |
| --- | --- | --- |
| Red Tailed Hawk | [GLB source](https://vinish-models.pages.dev/eagles-hawks-and-owls/red-tailed-hawk.glb) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Herring Gull | [GLB source](https://vinish-models.pages.dev/birds/herring-gull.glb) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Raven | [GLB source](https://vinish-characters.pages.dev/premium-birds/raven.glb) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

Avian anatomical reference: [flight hindlimb postures](https://doi.org/10.1111/joa.12960), [Cornell Lab species guides](https://www.allaboutbirds.org/guide/Red-tailed_Hawk/id), [red-tailed hawk portrait](https://commons.wikimedia.org/wiki/File:Red-tailed_hawk_(44371).jpg). No reference photos are embedded.

Author and original collection: [vinish.dev/free-3d-models](https://vinish.dev/free-3d-models/). The CC BY 4.0 license applies to these models; the atlas's own copyright and license do not supersede it. Reuse the adapted asset with this attribution, the license link, and an indication of modifications.

## Habitat and gait expansion (new map fauna)

Four additional skinned animals use separately published CC0 Grab3D rigs, not recolored horse/deer geometry. They are normal illustrative animals and are **not** new canon/bestiary declarations:

| Map species | Original rigged GLB | Original declaration |
| --- | --- | --- |
| Boar | https://grab3d.com/dl/wild-boar-rigged/wild-boar-rigged.glb | https://grab3d.com/dl/wild-boar/LICENSE.txt |
| Camel | https://grab3d.com/dl/dromedary-camel-rigged/dromedary-camel-rigged.glb | https://grab3d.com/dl/dromedary-camel/LICENSE.txt |
| Bear | https://grab3d.com/dl/grizzly-bear-rigged/grizzly-bear-rigged.glb | https://grab3d.com/dl/grizzly-bear/LICENSE.txt |
| Snow leopard | https://grab3d.com/dl/snow-leopard-rigged/snow-leopard-rigged.glb | https://grab3d.com/dl/snow-leopard/LICENSE.txt |

Each is adapted under CC0 in Blender by retaining the original non-locomotion clips except grounded idle and all skin joints (39 / 66 / 41 / 42), reducing geometry to 8,000 map and 35,000 study triangles, resizing maps to at most 512/1024, and matting metallic material. `scripts/prepare-expanded-fauna.py` reproduces the adapted assets from the original four named downloads. The original licensing records disclose AI-assisted base meshes and textures; WEND does not claim authorship of those sources. Each GLB embeds credit and portable animations.

The actual atlas masks constrain preferred habitat, slope, non-road ground and wet geography; pure `src/scene-fauna-motion.ts` chooses ranges and formation, integrates smooth motion/rest envelopes and steers along curved tracks. Gait timing is species-specific, with slower natural walks, a separate intermediate gait (including camel pace), and smoother transitions. Baked skeletal trajectories use measured contact and stance displacement on the actual source geometry. Animal movement is designed against published zoological gait patterns: distinct walk, trot, transverse gallop, rotary gallop, camel lateral pace, and bear running walk. Fast gait tracks use independently phased hoof/paw contacts, support and aerial intervals, and species-specific axial flexion; the map playback rate is tied to the measured stride speed. Gait changes match support configurations rather than simply blending mismatched normalized phases. These are animation interpretations, not claims of motion-captured wildlife.

Movement references: [IFCE equine gait figures](https://equipedia.ifce.fr/en/equipedia-the-universe-of-the-horse-ifce/equestrian-instruction-and-teaching/didactics-and-equestrian-techniques/interdisciplinary-principles/the-horses-gaits-definitions-and-figures); [Dagg, filmed camel locomotion](https://doi.org/10.1111/j.1469-7998.1974.tb03144.x); [Grizzly bear gaits and ground reaction forces](https://pubmed.ncbi.nlm.nih.gov/26254319/); [International Wolf Center, direct-register tracks](https://wolf.org/wolf-info/basic-wolf-info/was-that-a-wolf/); [interspecific felid limb kinematics](https://pubmed.ncbi.nlm.nih.gov/17267650/); [biomechanical gait dynamics](https://pmc.ncbi.nlm.nih.gov/articles/PMC7805771/); [Muybridge's documentary deer photographs](https://americanhistory.si.edu/collections/object/nmah_1855684) and [camel running plate](https://www.loc.gov/pictures/item/98514093/). No reference photography is embedded in the models.

For the land animals, original geometry, topology, texture data, skeletal bind transforms and non-locomotion animations other than the grounded idle remain preserved. The original automatic skin weights are locally corrected to keep abdomen and rib-cage mass attached to the axial skeleton, rather than moving with distal limbs; the limbs use bounded sagittal hinges, horse hoof support aligns the sole and preserves fore/hind clearance, and plantigrade bears have compliant shoulder-girdle movement. Idle keeps subtle articulation above planted paws. Distant silhouettes use a distance-driven two-link contact gait. Run `scripts/bake-natural-fauna-gait.mjs` against optimized original assets, then `scripts/refine-land-fauna-skin.py --source <baked-dir> --out <final-dir>` to reproduce the localized weight correction. The source geometry and unaffected binary buffers are verified by `scripts/check-natural-fauna-gait.mjs`.

Close-up adapters remain independent of the interpreted map motion. All seven land species and three bird species can be inspected directly in the gallery and at their observation areas. Portable Android knowledge now includes the seven land-fall fauna profiles, seed ranges, separately licensed map/study GLBs and exact file hashes; bird and caravan layers are independent. `node scripts/check-fauna-ecology.mjs` checks all seven species against native geographic masks, route movement without jumps, genuine stable rests, spacing and all eight new GLBs.
