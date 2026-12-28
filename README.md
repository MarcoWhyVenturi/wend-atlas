# WEND — The Living Atlas

**An interactive cartographic experience set in the world of WEND: The Age of Battles and Kings.**

Explore a hand-painted fantasy continent as a living miniature: travel between settlements, inspect the history of kingdoms, sail across moving seas and discover the stories hidden along the roads. The atlas brings the authors' established geography and lore together with an interpretive three-dimensional presentation.

[Explore the live atlas](https://marcowhyventuri.github.io/wend-atlas/).

![Actual strategy-map relief](docs/v03-world.webp)

![A close-up of Asaliy in the living relief](docs/v03-city.webp)

![Actual rendered regional architecture](docs/v03-architecture.webp)

![Actual ship model meshes](docs/v03-ships.webp)

World and original project: **Marco Venturi and Serhii Slobodyanuk**.

## What's inside

- Two independent cartographic modes: an illustrated 2D author map and an actual WebGL strategy relief; interactive 2D fallback on devices without WebGL.
- The author's map, 97 named cartographic anchors with individual descriptions, 20 researched historical points and 22 original landscape concepts.
- A searchable trilingual index (English, Ukrainian and Russian), illustrated place records, historical layer controls and optional story spoilers.
- A sculpted mountain and land mesh with procedurally shaded natural surfaces, a separate 3D ocean with animated waves, coastal foam and reflections, dense instanced woods, clouds, and articulated ship, animal and bird models.
- Thirteen original coat-of-arms textures on convex, beveled 3D shields; responsive projected labels and a lockable north-oriented camera. The author’s map is never substituted with altered geography.
- Four guided geographic journeys with 24 stops, cinematic camera movement, pause/resume and route overlays in both 3D and 2D.
- A world codex of 13 illustrated thematic dossiers in all three languages, with linked locations and spoiler protection.
- Optional atmospheric original score and regional soundscapes that follow the camera; independent controls for music and nature.
- Desktop and touch-friendly layouts, zoom, pan, orbit, keyboard navigation and world reset.

The three-dimensional elevation, animated wildlife, celestial backdrop and soundscapes are **artistic interpretations**. They are not new geography, historical evidence, or claims about exact terrain heights. Where the source provides no historical account for a place, the atlas identifies it as a map location without inventing one.

## Technology

TypeScript, Three.js, Vite, Web Audio and standard browser APIs. The application is static and does not require a backend, database, sign-in or runtime AI service. The soundscape plays only after the visitor enables audio.

### Local development

Node.js 22+ recommended.

```sh
npm ci
npm run check
npm run dev
```

Production build:

```sh
npm run build
npm run preview
```

The build creates a static `dist/` directory ready for deployment.

### Project structure

- `src/scene.ts` / `src/scene-terrain.ts` / `src/scene-heraldry.ts` / `src/scene-models.ts` / `src/scene-ecology.ts` – map rendering, terrain, interactive markers, and animated miniature models.
- `src/main.ts` / `src/style.css` – atlas interface, localization controls, accessibility and navigation.
- `src/atlas-public.json`, `src/places-lore.json`, `src/places-names.json`, `src/places-geo.json` – curated cartographic and world-lore data.
- `src/codex.ts` / `src/journeys.ts` – localized cultural and historical dossiers and curated geographic journeys (not historical itineraries).
- `src/sound.ts` – optional adaptive soundscape playback.
- `public/map/` – selected map layers, derived terrain data and artwork required by the atlas.

## Credits & scope

This is a standalone companion atlas, not the source code of the WEND or EPOCH browser MMORPGs or their Android project. No server credentials, player records, private database exports, or game source repositories are included.

See [NOTICE](NOTICE.md) for authorship and asset-use information. This repository is public for viewing and portfolio purposes; publication does not grant blanket reuse of the world, illustrations, soundscape or branding.
