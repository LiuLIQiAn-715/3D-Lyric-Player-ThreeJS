[简体中文](README.md) · [English](README.en.md)

# 3D Lyric Player for Three.js

**[Download plugin ZIP](https://github.com/LiuLIQiAn-715/3D-Lyric-Player-ThreeJS/releases/download/v3.0.0/3D-Lyric-Player.zip)** · [Source and demo](https://github.com/LiuLIQiAn-715/3D-Lyric-Player-ThreeJS/archive/refs/heads/main.zip) · [Release](https://github.com/LiuLIQiAn-715/3D-Lyric-Player-ThreeJS/releases/tag/v3.0.0)

Add a glass music player and alternating 3D lyrics to a Three.js page. Lyrics fade in and dissolve in sync with the music, even when the host camera moves or the game stops drawing. No changes to the game loop, camera or existing audio player are needed.

## Install on your site

1. Use Node.js 22.12+ (24 recommended). Check that the existing site works with Three.js installed, then stop its dev server.
2. Extract the plugin ZIP above. Copy **3D-Lyric-Player** into the directory where you normally start your project, usually next to package.json. Keep it outside public.
3. Double-click **Install.bat** inside that folder. Wait for “Installed”. If prompted, choose the page number. On other systems run `node 3D-Lyric-Player/tools/install.mjs` from the project directory.
4. Inside the plugin put `Night.mp3` in **UserData/Music/Audio/** and `Night.lrc` in **UserData/Music/Lyrics/**. Use browser-supported MP3, WAV or OGG and UTF-8 LRC. Audio also works without lyrics. Vite indexes the library automatically and reloads the dev page on changes.
5. Start the site as usual. Move to the **bottom right** and click ▶. The panel folds after you leave. On touch screens tap the title to open and the arrow to close. No autoplay or pointer lock changes.

**Just trying it out?** Extract the source ZIP and double-click Start.bat at its root. The first run needs internet access. Alternatively run `npm ci` then `npm run dev`, open the printed address and stop with Ctrl+C. The demo uses two samples when the user library is empty. The plugin ZIP contains no songs. Do not open HTML via file://.

## Customize

Edit defaults in **config.js** and refresh. Put TTF files in UserData/Fonts/Source. An empty filename uses system fonts. Choose a font covering your language.

```js
fontFile: 'my.ttf', color: '#fff2d7', fontSize: .064,
position: 'alternate', margin: .055, y: .485, maxWidth: .34, maxVisible: 2,
fadeIn: .65, hold: 3.7, fadeOut: .35, effect: 'dissolve',
```

Size, margin, vertical center and maximum side width are viewport fractions. Use alternate, left or right for position and 1–6 for maxVisible. Timing is in seconds. Default dissolve lasts 0.35 seconds. Use fade for a plain fade. Lines wrap and truncate after 90 graphemes.

Place a PNG or JPG in UserData/UI/Backgrounds, enter its filename in Appearance and click outside the field. Adjust theme, opacity, color, font and corner there. Reset clears only this player's preferences.

## Update and uninstall

The installer edits only the selected static Vite config (creating vite.config.mjs if absent) or native HTML. Backups go to .three-lyrics under your home directory. Keep them private. Failed writes trigger a rollback attempt. Repeated installation at the same path is skipped.

Before moving or updating, double-click **Uninstall.bat** or run `node 3D-Lyric-Player/tools/install.mjs --uninstall`. If the file has changed since installation, removal stops. Compare the backup and manually remove the three-lyrics call and import or the browser.js tag. Back up and preserve UserData and config.js, replace other plugin files and reinstall. For full removal restore the config, remove the plugin and rebuild. Remove legacy shared-renderer injection and loop calls first.

**Check rights before publishing.** Builds include audio, paired lyrics, fonts and backgrounds. Git ignore rules do not prevent deployment or remove already tracked files.

## Troubleshooting

Check the folder, dependencies and terminal output, then restart. Check matching filenames, the bottom-right control and the 词 toggle. If WebGL 2 fails, check hardware acceleration. Discovery targets common scripts, static configs and recognizable HTML pages. Dynamic configs, special aliases, SSR, strict CSP, complex routing or unusual layouts may need manual integration. For Vite add the import and plugin call below without replacing other options. Resolve the import from the config file and pages from the actual Vite root.

```js
import { lyricAssets } from './3D-Lyric-Player/vite-plugin.js';
// plugins: [ ..., lyricAssets({ pages: ['index.html'] }) ]
```

Native HTML needs an import map resolving three to a local Three.js ES module and an HTTP server. Installation adds the module tag. For manual setup add it before the closing body tag. Reindex after each library change.

```html
<script type="module" src="./3D-Lyric-Player/browser.js"></script>
```

```sh
node 3D-Lyric-Player/tools/generate-music-manifest.mjs
```

## Verified scope

Tested in Chrome with native HTML, Vite 8 JS and TS, custom root/publicDir/base, React 19, Vue 3, an isolated nested multi-page frontend, existing audio, EffectComposer, repeat installation and removal. Vite checks included development and production previews. Safari, physical mobile devices, XR, WebGPU and arbitrary framework combinations remain unverified.

The default layer uses one extra transparent WebGL 2 context, caps pixel ratio at 1.5, reuses glyph meshes and suspends drawing on hidden pages. For manual lifecycle control import mount from src/auto.js, save the result of `mount(dataUrl)` and call its dispose method on teardown. The demo keeps the advanced shared-renderer ThreeLyricPlayer interface.

Developer checks use `npm test`, `npm run test:hosts`, `npm run test:browser` (local Chrome, empty user library) and `npm run build`.

## Files

```text
3D-Lyric-Player-ThreeJS/
├─ 3D-Lyric-Player/                       # Installable folder
│  ├─ Install.bat / Uninstall.bat         # Install and uninstall
│  ├─ config.js                           # Lyric style and timing
│  ├─ browser.js                          # Native HTML entry
│  ├─ vite-plugin.js / vite-plugin.d.ts   # HTML injection, assets and types
│  ├─ package.json / .gitignore           # Module metadata and ignore rules
│  ├─ src/
│  │  ├─ auto.js / auto.d.ts              # Transparent overlay lifecycle
│  │  ├─ index.js                         # Audio and shared renderer API
│  │  ├─ core/lrc.js                      # LRC parsing and sync
│  │  ├─ three/GlyphMesh.js               # Glyph mesh and dissolve
│  │  ├─ three/Overlay.js                 # Orthographic camera and mesh pool
│  │  ├─ styles/glass.js                  # Glass styles
│  │  ├─ ui/Panel.js                      # Playback controls
│  │  ├─ ui/appearance.js / ui/icons.js   # Preferences and icons
│  ├─ tools/
│  │  ├─ install.mjs                      # Installation, backup, rollback and removal
│  │  ├─ discover.mjs                     # Entry and config discovery
│  │  ├─ generate-music-manifest.mjs      # Library indexing
│  │  └─ serve-music.mjs                  # Local files and range requests
│  └─ UserData/
│     ├─ Music/Audio/                     # Audio files
│     ├─ Music/Lyrics/                    # Matching LRC files
│     ├─ Fonts/Source/                    # TTF fonts
│     ├─ UI/Backgrounds/                  # Backgrounds
│     └─ Config/                          # Generated manifest
├─ Start.bat                              # Start demo
├─ index.html / vite.config.js            # Demo entry and build configuration
├─ demo/main.js / demo/style.css          # Scene and page styles
├─ demo/forest.jpg                        # Demo illustration
├─ demo/Music/{Audio,Lyrics}/             # Original samples and lyrics
├─ tests/{install,manifest,lrc}.test.js   # Installer, index and sync tests
├─ tests/browser.mjs / tests/hosts.mjs    # Browser and host integration tests
├─ package.json / package-lock.json       # Commands and dependency lock
├─ .gitignore / LICENSE                   # Ignore rules and MIT terms
└─ README.md / README.en.md               # Chinese and English guides
```

MIT. Original demo recordings and lyrics, ImageGen forest illustration. Three.js and Vite use MIT, Playwright uses Apache-2.0. Keep upstream notices when distributing dependencies.
