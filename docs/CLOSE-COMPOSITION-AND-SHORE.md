# WEND — close composition and coastal surface (0.53)

When the visitor deliberately selects a settlement at high zoom, the camera now frames its **actual 3D model height** instead of focusing only on the terrain below it. The blend takes effect between 19× and 32×; manual panning away from the settlement releases it continuously. The original geographic anchor, camera coordinates, user zoom and independent 2D chart remain unchanged. In the previous close view, Vigerval's highest spires could be cut off by the map viewport; the selected-city framing keeps their actual geometry in view.

The independent water meshes still displace geometrically under wind. Hidden vertices under land now approach zero displacement rather than driving full ocean swell into the dry edge. The shore visibility field is not altered. Only decorative foam coordinates are irregularly warped and broken into smaller patches, instead of outlining the coarse chamfer distance field in angular white rings. The real registered coastline, wave controls and original 2D art are preserved.

The independent CI scene checks are moved into a five-suite matrix, with fail-fast disabled. The deploy still waits for every prior regression gate and every detailed scene suite. A failure in one specific suite no longer cancels the others. No rendering or art verification was removed.

![Actual 36× Vigerval view, with the original spires visible](v53-close-vigerval.webp)

![Actual 36× Arkheit view, with irregular instead of polygonal foam](v53-close-arkheit.webp)
