# Natural surface models · WEND Living Atlas
The atlas retains WEND's original world geography. Real detail models are loaded only at close map scales, and the original 2D chart remains entirely independent. These are illustrative natural features, not new canonical places.

| Official CC0 source | Original creator(s) | Map adaptation |
|---|---|---|
| [Boulder 01](https://polyhaven.com/a/boulder_01) | Rico Cilliers | Welded scan seams, decimated to 1,100 faces; PBR UVs preserved. |
| [Rock Moss Set 01](https://polyhaven.com/a/rock_moss_set_01) | Kless Gyzen | Six ground-normalized 579–580-face stone variants. |
| [Coastal Cliff 01](https://polyhaven.com/a/coastal_cliff_01) | Rico Cilliers, Rob Tuytel | 3,799-face weathered cliff strip, adapted to original coastal slopes. |
| [Pine Sapling Small](https://polyhaven.com/a/pine_sapling_small) | Rico Cilliers, Rob Tuytel | Three textured trees, each with original source bark and branches and a geometric needle/foliage LOD derived from exact source needle islands (about 8,600–9,100 triangles total). |

All four assets are [CC0 1.0 via Poly Haven](https://polyhaven.com/license). Original source and adapted source asset rights remain separately CC0. WEND's own original map, lore, characters, branding and authored design remain under the project notice; no third-party artist is being presented as a WEND author.

The 1K original glTF resources were fetched from the official API (MD5 and byte counts verified), normalized and optimized in Blender 4.3.2. The original separate needle alpha channel was recombined with the original color texture; it was not replaced with a generated image. Small geometric needle islands are sampled along original source branches and bundled into low-poly 3D foliage at measured source extents to retain canopy silhouette. Textures in public browser assets are downsampled to 512 px, preserving alpha. The actual source files, scripts, and optimized models are also kept separately for Blender editing.

Near-region sampling keeps rock positions tied to the sculpted mountain mask and cliff placement tied to actual coastal land samples with both tangential ends on land. No new islands, roads, rivers, settlements or canon have been fabricated. Expensive pine variants are limited to a region budget; fallback trees, geometry and 2D remain available. The wind bends the needle and branch geometry, while the bark remains rooted.

## Reproducing the LODs
1. Download the four official 1K glTF packages, including their linked textures and binary geometry, into a folder named `wend-polyhaven-source` (or set `WEND_NATURAL_SOURCE`). Names are linked in the table above.
2. Generate `wend-twig-rgba.png` in `pine_sapling_small/textures` by packing official `pine_sapling_small_twig_diff_1k.jpg` and official `pine_sapling_small_twig_alpha_1k.png` into RGBA: RGB unchanged, source alpha as the fourth channel. 
3. Run the three Blender Python scripts in `scripts/natural-models` sequentially: `prepare-blender-lods.py`, `weld-boulder.py`, `preserve-pine-foliage.py` with `blender -b --factory-startup --python-exit-code 1 --python <script>`. Optional environment variable `WEND_NATURAL_LOD` selects the generated output folder.
4. Run `python scripts/compact-natural-glb.py /path/to/wend-nature-lod public/map/3d/nature` (Pillow required). The manifest records actual geometry triangle counts, runtime file sizes and SHA-256 checksums.

## Broadleaf trees (0.47)

[Tree Small 02](https://polyhaven.com/a/tree_small_02), by Rico Cilliers (CC0 1.0). The original 1K source glTF and every linked source file were verified against the official API MD5 and byte counts. Source alpha and diffuse maps are packed into an RGBA map without inventing new imagery. Blender 3.0 created a 1,800-triangle trunk and 2,600-triangle branch mesh from the original source. 6,200 source leaf component centers and principal orientations are retained as individual source-textured leaf surfaces (12,400 triangles), with scaled leaf dimensions to retain canopy density at miniature scale. A further 2,208 triangles provide fixed crossed compound-leaf surfaces behind individual leaves, distributed through 92 measured foliage clusters. The total is 19,008 triangles, 2.56 MB browser GLB, original source rights preserved. See the separate broadleaf manifest for exact hashes. The editable native Blender version is retained separately.

The high-detail broadleaf model is an optional near-camera LOD only, capped at 60 instances at medium-close zoom and 76 instances at maximum close zoom, with the original foliage fallback for lower graphics quality and asset failure. Conifers retain their separate textured source models and their existing budget. Smooth ellipsoid normals improve distant broadleaf shading without increasing the per-tree mesh count. All tree positions, terrain-mask coordinates and underlying chart remain unchanged.
