# v0.183 — vessel / rendered waterline parity

The Ulgenton longship previously showed a sail and exposed bow while the body of its hull was almost entirely submerged at both 25x and 36x. The cause was divergent CPU and GPU wave height calculations (including the floating-point sine hash), plus sampling an ideal continuous wave instead of the selected water mesh. It was not fixed by raising the boat or enlarging the model.

The water vertex shader and CPU now use the same exact-integer-range modular lattice noise; the guide lookup uses the linear texture's texel-center convention. The CPU boat waterline samples the currently visible indexed triangles, including stitched fine-tile edges. Wake behavior, wave amplitude, boat scale/draft, ship routes, ocean geometry, and source geography are otherwise unchanged. Fragment coloring retains its prior noise.

QA:
- Production geometry regression tests 304 real raycast probes across overview, fine/low tiles and both sides of tile boundaries; maximum world-space difference 0.00000021.
- GPU transform-feedback probes use the production water vertex function and actual CPU function, synthetic sea/coast/lake guide data and three times, both waves enabled and disabled. On RTX 3070 / ANGLE D3D11, 6,144 comparisons had maximum difference 0.0003752 world units; waves disabled matched exactly. Run the optional Playwright script with the appropriate Chromium/ANGLE configuration.
- Matched live Ulgenton label 25x and source glyph 36x screenshots now show a normal visible hull and wake. All six settled measurements in those two scenes read 60 FPS; this is not a guarantee for every position or GPU.
- The ship-origin diagnostic measures draft offset only and is not independent proof of shader parity; use the above tests instead.
