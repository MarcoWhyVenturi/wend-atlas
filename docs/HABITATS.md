# Wildlife habitats and pace matching

The 0.42 model inspector adds an optional, separately lit real-time terrain scene for horse, deer and wolf. It includes textured sculpted ground, instanced wind-driven grass, scanned trees and rocks, cloud-lit sky and local shadows. The neutral studio remains available and the downloadable GLB stays the independent rigged animal.

**0.43 biome pass.** The three gallery habitats now have independent visual ecosystems: a grassy meadow for horses, dark woodland soil for deer, and a boreal snowfield for the northern wolf. Each scene uses sculpted terrain, irregularly scattered stones, biome-specific ground textures and newly authored branching spruce variants. The spruce foliage is modeled as individual geometry, not camera-facing sprites, and shared through instancing. Native CC0 scanned trees remain as accents.

The atlas's herd formation follows travel direction, and skeletal clip speed tracks measured movement with bounded playback rates. Reduced-motion mode retains resting poses. These are illustrative encounters, not canon population data.

### Asset provenance

Animal base meshes, rigs and source motion: Grab3D (CC0); see [FAUNA-ASSET-PROVENANCE.md](FAUNA-ASSET-PROVENANCE.md) for exact sources and custom clips. The two optional high-detail vegetation GLBs are derivatives of Poly Haven CC0 scans. Their authorship remains in the GLB metadata, and the exact SHA-256 and byte counts appear in `public/map/3d/nature/habitat-detail-manifest.json`. The original map uses separate budgeted LODs, not these gallery-only meshes. No habitat asset modifies the author's geography.

Seismit's new trading hall uses open colonnades, multi-gabled merchant architecture, separate towers and shops, a fountain, flags and existing regional materials. It remains an artistic interpretation of the documented trade capital, not a new historical claim.

The main atlas now has distance-filtered canopy pigment detail and terrain-aware clearings around the illustrative city districts. Outskirts have different merchant homes, dormer roofs, workshops and annexes, more connected lanes, and fewer trees overlapping buildings. These are illustrative structures only; no canonical names, borders or routes change.

Browser smoke tests check actual WebGL, animated and stationary phases, habitat toggles, original rigged GLB exports, gallery controls and map gait changes independently.
