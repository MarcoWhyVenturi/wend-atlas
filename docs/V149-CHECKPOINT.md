# v0.149 - immersive atlas copy and place model dossiers

- Removed the redundant living-model production disclaimer and non-immersive narrative/gallery captions. Rewrote all twelve living collection descriptions in EN/RU/UK using the existing model behavior and visible characteristics, not new geography or bestiary canon.
- Localized the illustrated gallery's masthead, revised layers/guide hints with practical controls, and retained legitimate lore uncertainty, source credits, spoiler gating and the optional dialogue-flow access. The 18-dialogue/130-node export matches the existing export script exactly.
- Place-model inspectors now display the exact trilingual source record and painting in the side panel (including a compact, scrollable mobile illustration). Gallery lookup and opening respect existing spoiler rules. Preserve the selected record identity for the shared Great Yanden Crossing model; no map or model geometry changes.
- Added the strict full art and lore coverage audit to Pages CI before build; existing source-pixel and shoreline checks already run via check-data. Expanded UI chamber smoke coverage for localized model descriptions, visible mobile painting, and absent production disclaimer.

## Verification
- Local v0.148 road/source changes preserved. check-data, complete coverage (122/122, 112 distinct paintings, ten documented aliases), TS, Vite and git diff --check passed.
- Actual 2D browser (WebGL/GPU disabled): EN/RU/UK gallery mastheads and controls, no old visible production captions, all 18 story cards, locked narrative neutral art and reveal control, ordinary dialogue choices, layer/guide controls, number/icon/label alignment and mobile width; zero page or HTTP errors.
- Single actual RTX3070 Emaritt model inspector: correct painting and exact existing descriptions in EN/RU/UK, localized image alt, canvas preserved across locale switches, no desktop/mobile overflow; 390px mobile image height <=186px. No page/HTTP errors, GPU 51C before and after measured assertions. Both focused browser tests printed all assertions passed before their teardown hung; only the corresponding test processes were interrupted.
- Verified screenshots are in the local QA folder; mobile view deliberately scrolled to expose the full description.
- Local candidate only; no push or deployment.
