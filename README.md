# WEND | The Living Atlas

An interactive dark fantasy cartographic experience set in the world of **WEND: The Age of Battles and Kings**. Explore a living 3D continent, discover its kingdoms and history, and travel through the illustrated geography of the original world.

**[Explore the live atlas](https://marcowhyventuri.github.io/wend-atlas/)** · English / Українська / Русский

![The living continent in real-time WebGL](docs/latest-world-relief.webp)

## World & exploration

- Interactive 2D cartography and real-time 3D terrain, with political, historical and natural map layers, including comparisons of documented eras.
- 122 locations and historical sites, 181 illustrations, an interactive encyclopedia, guided journeys, a traveler journal, free land/sea itinerary planning, bestiary and branching dialogues.
- Animated ships, wildlife and merchant traffic, regional architecture, dynamic lighting, clouds, flowing rivers and ocean surfaces.
- Rotatable 3D model gallery, responsive desktop and mobile interface, and a cartographic photography mode.

![Regional landscape and coastal settlements](docs/latest-rural-coast.webp)

## Art & 3D

| Environmental illustration | Architecture and model studies |
| :---: | :---: |
| ![Vigerval](public/map/illustrations/vigerval.webp) | ![Capital city miniatures](docs/latest-capitals.webp) |
| ![Karve Lattun](public/map/illustrations/karve-lattun.webp) | ![Native 3D model gallery](docs/latest-model-gallery-grid.webp) |

## Technology

| Area | Stack |
| --- | --- |
| Application | TypeScript, Vite, HTML, CSS |
| 3D rendering | Three.js, WebGL, GLSL shaders |
| Models and assets | Blender, glTF / GLB, Python |
| Quality assurance | Playwright, TypeScript, data validation |
| Deployment | GitHub Actions, GitHub Pages |

The browser renderer combines terrain meshes, shader-driven water and atmospheric effects, instanced scenery, and level-of-detail management. The independent illustrated 2D map remains available for cartographic exploration.

## Local development

```sh
npm ci
npm run dev
npm run check
npm run build
```

## Credits

World and original project: **Marco Venturi and Serhii Slobodyanuk**.

See [NOTICE](NOTICE.md) for authorship, asset credits and usage terms. WEND's world, illustrations and branding are reserved by their respective rights holders.
