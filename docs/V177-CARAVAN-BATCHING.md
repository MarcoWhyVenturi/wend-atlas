# v0.177: Articulated caravan static batching

The cargo, red covered and linen covered wagon variants share cached static geometry. Body parts and each independently articulated wheel are merged only with compatible material, draw settings, index and attribute layouts. Horse skeleton, reins/traces, movement and source triangle count are preserved.

Actual RTX 3070 D3D11 regional Ebb test (1440×900, 3×, same camera, high quality, nine visible caravans, identical triangle count):
- v0.176: 2,561 render calls; v0.177: 1,599 (962 fewer, 37.6% reduction).
- Wagon meshes: 1,263 source to 192 batched, 101,880 triangles. Whole scene: 4,367,308 triangles.
- Caravans disabled: 1,180 calls in both builds.
- Settled median ranges: 57–60 FPS baseline, 60 FPS candidate. No general FPS uplift is asserted; display was capped at 60.
- Matched Ebb capture differs by approximately 0.002 RGB intensity units per channel; studio cargo/covered captures differ by less than 0.0002 units per channel.
- Browser tests verify skinned horse rigs, connected traces, moving caravans, 2D isolation and native-model fallback. Unit regression compares actual expanded indexed positions, transformed normals, UV coordinates, materials and independent articulation, without mutating source geometry.
