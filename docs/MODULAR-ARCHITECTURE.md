# WEND · Original regional architecture kit (0.45)

Three authored, editable original Blender architecture studies support the atlas's near-regional detail: Gothic townhouse, merchant workshop, and northern stone lodge. They are illustrative building modules, not new named settlements or canonical facts.

The modules use real modeled roof tiles, stone voussoirs, windows, timber beams, foundations, shutters, awnings, and irregular snow cover. PBR maps are derived from the existing authored WEND material textures. No external mesh is incorporated.

The atlas loads the compact shared-material GLB only at close zoom (12.4× or above); the detail is capped at 56 buildings per view. Temperate and northern quarters use the original modules, while dry/ash regional styles retain their native structures. Behind every house, the terrain-aligned foundation remains. Real windows emit at night, and the modules cast and receive shadows. 2D stays independent; optional asset failure preserves the original districts.

Map LOD geometry: 10,930 triangles total (3,002 townhouse, 5,010 workshop, 2,918 lodge). The map asset is 1,424,356 bytes, SHA-256 `0741bc8361c92b3c34ad1f91d8f80f6e3e23545b05f54a889cf0f23c648ad7ba`. A separate higher-detail source kit exists for art production. The actual Cycles rendering below shows the same authored family.

The new true 36× 3D zoom permits closer inspection, and the toolbar and shared view links honor its real limits independently of 2D.

Reproduction with Blender 4.3:
```
python scripts/modular-architecture/prepare-textures.py
blender -b --python scripts/modular-architecture/build_modular.py -- --map-lod
python scripts/modular-architecture/compact-modules.py scripts/modular-architecture/output/lod/WEND-modular-architecture.glb public/map/3d/landmarks/wend-district-modules.glb
```

![Actual Blender render of the three authored models](modular-architecture-render.webp)

![Actual close-up map view with the authored district instances](latest-seismit-market.webp)
![Actual night view, with emissive windows on the map](modular-architecture-night.webp)
