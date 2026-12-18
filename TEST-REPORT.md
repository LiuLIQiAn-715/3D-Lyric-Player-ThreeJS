# 3.2.0 verification · 2026-12-18

Windows, Node 24.16, Chrome with Playwright and software WebGL enabled, Three.js 0.187, Vite 8.4.2.

| Scope | Observed result |
| --- | --- |
| `npm test` | 13 tests passed, including the old configuration adapter, upgrade preservation, manifest stability, duplicate installation, edited host protection and false HTTP 200 HTML responses |
| `npm run test:browser` | Playback, seeking, hover, pause, controls, touch emulation, bilingual timing, rendering, mesh reuse, saved settings and disposal passed |
| `npm run test:hosts` | JavaScript and TypeScript dev and preview fixtures passed, including custom root/publicDir/base, EffectComposer, startup alpha and reversible integration |
| `node tests/appearance.mjs first.ttf second.ttf background.jpg` | Nested Vite fixture passed live discovery, replacement and deletion, UI colors, independent font and glyph changes, playback continuity, reset and production loading |
| External multi-page Vite site | Installed 3.1.0 at project root with Vite under apps/racer. Observed an indexed TTF with zero plugin font requests on a clean profile. Selecting it manually loaded the correct font. Upgraded in place, retained config and font hashes, repeated install without reinjection |
| Live rendering | At 1.5 s in a paused bilingual cue, 13,386 alpha-mask pixels differed between system and automatic custom font in the first 960 × 96 atlas strip, at threshold 190. Switching to a second TTF changed 10,976 pixels. Removal restored the first mask within 13 pixels. Both languages retained their shared slot. Some kana matched fallback output |
| Resource changes | Tested an in-progress TTF copy, same-name replacement, stale selection → valid config, valid personal override, explicit system and no-image persistence, single JPG, two thumbnails, WebP, blur, random on track change, MP3 and LRC addition and deletion without page reload |
| Windows lock | Opening an exclusively locked test file produced EBUSY. The existing font and page stayed active. Releasing the lock and rescanning restored discovery |
| Production | The external host's TypeScript check and relative-base build passed. Preview loaded real font data and decoded the selected image. No lyric player appeared on the admin entry. Uninstall restored the original host inputs and the pre-test build was restored separately |

The standalone demo and external build emit a bundle-size advisory. Live replacement of playing audio defers the new audio stream until reselection. The coverage probe samples rendered glyphs and cannot certify a whole font. Other font containers and image formats were checked for indexing, not exhaustively decoded. Safari, physical mobile devices, WebGPU, XR and unrelated backend operations were outside this run.

Private test assets, host code and screenshots are excluded from the repository and archives. The public README screenshot uses only the bundled demo.
