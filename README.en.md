[简体中文](README.md) · [English](README.en.md)

# 3D Lyric Player for Three.js

**[Download plugin ZIP](https://github.com/LiuLIQiAn-715/3D-Lyric-Player-ThreeJS/releases/download/v3.0.1/3D-Lyric-Player.zip)** · [Source and demo](https://github.com/LiuLIQiAn-715/3D-Lyric-Player-ThreeJS/archive/refs/heads/main.zip) · [Release](https://github.com/LiuLIQiAn-715/3D-Lyric-Player-ThreeJS/releases/tag/v3.0.1)

Add a glass music player and alternating 3D lyrics to a Three.js page. Lyrics fade in and dissolve in sync with the music, even when the host camera moves or the game stops drawing. No changes to the game loop, camera or existing audio player are needed.

v3.0.1 fixes the startup black screen, adds same-slot bilingual lyrics, and completes transparent player text and dropdown colours.

## Install on your site

1. Use Node.js 22.12+ (24 recommended). Check that the existing site works with Three.js installed, then stop its dev server.
2. Extract the plugin ZIP above. Copy **3D-Lyric-Player** into the directory where you normally start your project, usually next to package.json. Keep it outside public.
3. Double-click **Install.bat** inside that folder. Wait for “Installed”. If prompted, choose the page number. On other systems run `node 3D-Lyric-Player/tools/install.mjs` from the project directory.
4. Inside the plugin put `Night.mp3` in **UserData/Music/Audio/** and `Night.lrc` in **UserData/Music/Lyrics/**. Use browser-supported MP3, WAV or OGG and UTF-8 LRC. Audio also works without lyrics. Vite indexes the library automatically and reloads the dev page on changes.
5. Start the site as usual. Move to the **bottom right** and click ▶. The panel folds after you leave. On touch screens tap the title to open and the arrow to close. No autoplay or pointer lock changes.

**Just trying it out?** Extract the source ZIP and double-click Start.bat at its root. The first run needs internet access. Alternatively run `npm ci` then `npm run dev`, open the printed address and stop with Ctrl+C. The demo uses two samples when the user library is empty. The plugin ZIP contains no songs. Do not open HTML via file://.

## Customize appearance (config.js)

After installation, everyday changes only need **config.js** in the plugin folder. Save and refresh the page; you do **not** need to run Install again. A dev server reloads on save, while a deployed production site needs a rebuild and redeploy. config.js covers both lyrics and the player; you do not need to edit src or any other code.

**Priority (low to high):** built-in presets → values written in config.js → personal settings saved in the player's Appearance panel. Personal settings live in localStorage and apply only to that site and browser. If a config.js change seems ignored, open the player → Appearance → **Reset to defaults**; the new values apply immediately. Reset only clears this plugin's appearance preferences, never music, lyrics, fonts or images.

### Player themes and corner

`player.theme` accepts:

| Value | Look | Best for |
| --- | --- | --- |
| `glass-dark` | Dark glass, background blur, hairline border and shadow | Dark or night scenes, default |
| `glass-light` | Light glass with dark text | Bright or daytime scenes |
| `outline` | Fully transparent, no blur, fill or shadow, 1.5px outline | Blending into the scene |
| `minimal` | Fully transparent, no border or fill, text and controls only | Minimal overlays |

`corner` sets the docking corner: `br` bottom right (default), `bl` bottom left, `tr` top right, `tl` top left. `gapX` and `gapY` are horizontal and vertical margins in pixels. `uiScale` scales the whole player; `uiFont` and `uiSize` set the interface font and size. `expandOnHover: false` disables hover expansion, so only clicking the mini bar opens it; `autoFold` is the seconds before folding, and 0 never folds automatically.

For the transparent outline theme, change the theme and colors together (only these lines, keep the rest):

```js
theme: 'outline',
corner: 'br',
borderColor: '#ffffff',   // white lines on dark scenes
textColor: '#ffffff',
buttonColor: '#ffffff',
```

Use `'#111111'` on light scenes. `outline` and `minimal` ignore `opacity` and the background image so no fill remains. The player's Appearance panel offers the same four themes plus opacity, accent color, font, size and scale.

### Player text and menu colors

The `player` block controls UI text and menu colors; all four themes ship complete defaults:

| Option | Purpose | Default |
| --- | --- | --- |
| `textColor` | Main text, titles and icons | Follows the theme |
| `secondaryTextColor` | Artist, times and settings labels | Follows the theme |
| `borderColor` | Panel outline | Follows the theme |
| `buttonColor` | Play button, seek bar and waveform accent | Follows the theme |
| `menuBackground` | Select and input background | Follows the theme; transparent themes use a small opaque swatch |
| `menuTextColor` | Select and input text | Follows the theme, kept readable on the menu background |
| `textShadow` | Text shadow for bright scenes | Follows the theme; `'none'` disables it |

Transparent outline example for a dark scene:

```js
theme: 'outline',
borderColor: '#ffffff',
textColor: '#ffffff',
secondaryTextColor: '#d8dee9',
buttonColor: '#ffffff',
menuBackground: '#111111',
menuTextColor: '#ffffff',
textShadow: '0 1px 3px #000000cc',
```

`menuBackground` and `menuTextColor` only affect dropdowns and input fields, never the panel fill, so the transparent themes stay fully transparent. Dropdowns use the native `select` element, work with mouse and keyboard, sit above the lyric canvas and do not change host pointer behaviour.

### Lyric placement

`position` controls alternation: `alternate` (default), `left` (always left) or `right` (always right). `margin` is the distance from both screen edges; `leftMargin` / `rightMargin` override one side, and `null` keeps using margin. `y` is the vertical center (0 top, 1 bottom), `maxWidth` is the maximum width per side, and `maxVisible` is the number of simultaneous lines (1–6). These are viewport fractions.

```js
position: 'alternate',
margin: .055,
leftMargin: null,
rightMargin: null,
y: .485,
maxWidth: .34,
maxVisible: 2,
```

### Fonts, colors and size

Put a .ttf font in **UserData/Fonts/Source/** and set `fontFile` to its filename, such as `'my.ttf'`; leave it empty to use the system serif font. Replacing a font needs no reinstall and no code changes. `color` is the primary lyric color and `fontSize` is a viewport fraction (default .064, about 6.4% of the shorter side). Prefer light text on dark scenes and a dark value such as `#1b1b1b` on light scenes. The secondary language has its own font, color and size; see the next section.

```js
fontFile: 'my.ttf',
color: '#fff2d7',
fontSize: .064,
```

### Monolingual lyrics

One song uses one MP3 and one matching LRC: put the audio in **UserData/Music/Audio/** and `song.lrc` in **UserData/Music/Lyrics/** with the same stem. Each LRC line uses `[mm:ss.xx]text`; multiple timestamps on one line and `[offset:]` are supported. Without an LRC the audio still plays, just without lyrics. Monolingual lines take one slot each and alternate left/right.

```lrc
[00:10.00]风吹过樱花盛开的街道
[00:14.00]星光落在遥远的山谷
```

### Bilingual lyrics

One song uses one MP3 and one LRC. Bilingual lyrics need neither a second file nor a second player: put both languages in the **same LRC**, sharing the same timestamp. The player merges the two lines into one group, draws the primary language above the secondary one, and gives the group a single slot and a single fade/hold/dissolve cycle.

```lrc
[ti:Sakura Street]
[ar:Example]
[00:10.00]风吹过樱花盛开的街道
[00:10.00]桜の咲く街を風が吹き抜ける
[00:14.00]星光落在遥远的山谷
[00:14.00]星明かりが遠い谷に降り注ぐ
```

Rules:

- Exactly two distinct lines at the same timestamp (or within `pairTolerance`) are paired.
- By default the two lines must use different scripts (Chinese + Japanese, Chinese + English, Japanese + English, and so on), so Chinese + Chinese is not merged accidentally. Set `bilingual.pairSameScript` to `true` for simplified/traditional or same-language parallel lines.
- Three or more lines at one timestamp are ambiguous; they stay as separate cues and nothing is dropped or guessed.
- Monolingual LRC, multiple timestamps on one line, pure Chinese, pure Japanese, UTF-8 BOM and offset tags keep their existing behaviour.
- Left/right alternation counts the whole bilingual group as one unit; Chinese never goes left while Japanese goes right. Disable `bilingual.enabled` to restore the old line-by-line display.

Bilingual font, color and size:

```js
bilingual: {
  enabled: true,
  sameTimestampPairing: true,
  pairTolerance: 0,
  pairSameScript: false,
  gap: .012,
  primary: {
    fontFile: '',        // empty inherits the top-level fontFile
    color: null,         // null inherits the top-level color
    fontSize: null,      // null inherits the top-level fontSize
  },
  secondary: {
    fontFile: 'Japanese.ttf',
    color: '#b8c8d5',
    fontSize: .048,
  },
},
```

`primary.fontFile` and `secondary.fontFile` load separately from **UserData/Fonts/Source/**. If either font is missing or fails to load, the player falls back to a system font and the group still renders. `gap` is the vertical distance between the two lines as a viewport fraction. `pairTolerance` defaults to 0, matching identical timestamps only; raising it can pair lines a few milliseconds apart but may also merge ordinary consecutive lyrics, so keep 0 unless needed.

Change the primary lyric color with the top-level `color` or `bilingual.primary.color`, and the secondary color with `bilingual.secondary.color`. Lyric colors are not stored in localStorage, so editing config.js and refreshing is enough; no reinstall is required.

### Space and motion

`preset` provides four built-in looks:

| Preset | Effect |
| --- | --- |
| `default` | Current look: slight tilt and shallow arc |
| `flat` | Straight-on text without tilt, float or arc |
| `perspective` | Clear near-large/far-small depth on both sides |
| `floating` | Gentle drift and spatial tilt |

The lyric layer uses its own camera and never changes the host camera. A `perspective` value above 0 enables independent perspective projection; setting only `depth` also switches it on. `depth` sets the front-to-back distance between the left and right lines, and using both gives the clearest depth. `tiltX`, `tiltY` and `roll` are tilt angles in degrees, `float` is the vertical drift, and `arc` bends the text. These default to `null`, meaning follow the preset; a number overrides it.

```js
preset: 'perspective',
// or fine-tune on top of a preset:
tiltX: 0, tiltY: 20, roll: 0, float: .002,
perspective: 1.2, depth: .32, arc: 0,
```

### Lyric dissolve

`effect: 'dissolve'` uses pixel dissolve; `'fade'` uses a plain fade. `fadeIn`, `hold` and `fadeOut` are the fade-in, hold and exit times in seconds. `fadeOut` sets the total exit duration, `dissolveDirection` sets the order (`left-to-right`, `right-to-left`, `center-out`, `random`), `dissolveMode` sets the grain (`character` staggers per character, `line` per line, `pixel` pure noise), and `dissolveGroupSize` (1–10) sets the group size. The dissolve options do nothing when `effect` is `fade`.

```js
effect: 'dissolve',
fadeIn: .65, hold: 3.7, fadeOut: .35,
dissolveMode: 'character',
dissolveGroupSize: 1,
dissolveDirection: 'left-to-right',
```

### Background image

For glass themes, enter a PNG/JPG filename from **UserData/UI/Backgrounds/** in the player's Appearance panel, or set `player.backgroundImage` as the default. Only same-origin URLs are accepted; transparent themes ignore the image. Adding images needs no reinstall.

### Complete example

The block below can replace config.js as a whole (comments omitted):

```js
export const presets = Object.freeze({
  default: { tiltX: 2, tiltY: 9.2, roll: 2.2, float: .004, perspective: 0, depth: 0, arc: .023 },
  flat: { tiltX: 0, tiltY: 0, roll: 0, float: 0, perspective: 0, depth: 0, arc: 0 },
  perspective: { tiltX: 0, tiltY: 20, roll: 0, float: .002, perspective: 1.2, depth: .32, arc: 0 },
  floating: { tiltX: 4, tiltY: 10, roll: 4, float: .014, perspective: .45, depth: .06, arc: .012 },
});

export const defaults = Object.freeze({
  preset: 'default',
  fontFile: '',
  color: '#fff2d7',
  fontSize: .064,
  position: 'alternate',
  margin: .055,
  leftMargin: null,
  rightMargin: null,
  y: .485,
  maxWidth: .34,
  maxVisible: 2,
  fadeIn: .65,
  hold: 3.7,
  fadeOut: .35,
  effect: 'dissolve',
  dissolveMode: 'character',
  dissolveGroupSize: 1,
  dissolveDirection: 'left-to-right',
  tiltX: null,
  tiltY: null,
  roll: null,
  float: null,
  perspective: null,
  depth: null,
  arc: null,
  bilingual: {
    enabled: true,
    sameTimestampPairing: true,
    pairTolerance: 0,
    pairSameScript: false,
    gap: .012,
    primary: { fontFile: '', color: null, fontSize: null },
    secondary: { fontFile: '', color: '#b8c8d5', fontSize: .048 },
  },
});

export const player = Object.freeze({
  theme: 'glass-dark',
  corner: 'br',
  gapX: 24,
  gapY: 24,
  opacity: null,
  borderColor: null,
  textColor: null,
  secondaryTextColor: null,
  menuBackground: null,
  menuTextColor: null,
  textShadow: null,
  buttonColor: null,
  uiScale: 1,
  uiFont: 'system-ui',
  uiSize: 14,
  expandOnHover: true,
  autoFold: .65,
  backgroundImage: '',
});
```

## Update and uninstall

Editing **config.js**, adding music, LRC, fonts or backgrounds needs no reinstall: refresh the dev page, or rebuild and redeploy for production. Move the plugin folder, change the install entry or upgrade the plugin version only when following the update or removal steps below.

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

### Missing fonts and Unicode text

- Only `.ttf` files are supported. Put them in **UserData/Fonts/Source/**; filenames are case-sensitive and must match `fontFile` or `bilingual.*.fontFile` exactly.
- A failed load logs a warning and falls back to a system serif font, so lyrics never disappear. Boxes for only some characters mean the font lacks those glyphs; use a font that covers Chinese, Japanese or other scripts (for example Noto Serif CJK / Noto Sans CJK).
- Keep LRC content UTF-8; otherwise Chinese and Japanese text becomes garbled.
- Adding fonts or changing `fontFile` needs no reinstall: refresh the dev page, or rebuild and redeploy for production.

## Startup black screen

From 3.0.1 onward the plugin performs one transparent clear before revealing the lyric canvas, so startup no longer depends on playback, `timeupdate` or a lyric update. The old version revealed the canvas immediately but only cleared it transparently once lyrics became active; before playback the canvas kept an uninitialised drawing buffer, which some browsers and GPUs composite as black until the first clear triggered by audio. The clear now happens before the canvas is shown: while no music plays the lyric layer is fully transparent, and play, pause, track changes and track end never change that transparency.

If a black page still appears:

1. Confirm that 3.0.1 or newer is actually loaded, clear the browser cache and refresh. A production site must be rebuilt and redeployed; an old build does not pick up the fix.
2. Check WebGL 2 availability in developer tools. If it is unavailable the plugin shows a notice and releases the render layer, and the host page must still render.
3. Check for another full-screen canvas, CSS overlay or host style that forces an opaque background. The plugin uses `pointer-events:none`, `z-index:998`, and never touches the host renderer, scene, camera or render loop.
4. If the issue persists, record the browser version, GPU/hardware-acceleration state, host framework and console output. Do not mask the problem by delaying canvas display.

## Verified scope

Tested in Chrome with native HTML, Vite 8 JS and TS, custom root/publicDir/base, React 19, Vue 3, an isolated nested multi-page frontend, existing audio, EffectComposer, repeat installation and removal. Vite checks included development and production previews. 3.0.1 additionally verifies 30 seconds of transparency without playback, same-timestamp bilingual pairing, independent bilingual colours and menu colours in all four themes. Safari, physical mobile devices, XR, WebGPU and arbitrary framework combinations remain unverified.

The default layer uses one extra transparent WebGL 2 context, caps pixel ratio at 1.5, reuses glyph meshes and suspends drawing on hidden pages. For manual lifecycle control import mount from src/auto.js, save the result of `mount(dataUrl)` and call its dispose method on teardown. The demo keeps the advanced shared-renderer ThreeLyricPlayer interface.

Developer checks use `npm test`, `npm run test:hosts`, `npm run test:browser` (local Chrome, empty user library) and `npm run build`.

## Files

```text
3D-Lyric-Player-ThreeJS/
├─ 3D-Lyric-Player/                       # Installable folder
│  ├─ Install.bat / Uninstall.bat         # Install and uninstall
│  ├─ config.js                           # Lyric and player appearance
│  ├─ browser.js                          # Native HTML entry
│  ├─ vite-plugin.js / vite-plugin.d.ts   # HTML injection, assets and types
│  ├─ package.json / .gitignore           # Module metadata and ignore rules
│  ├─ src/
│  │  ├─ auto.js / auto.d.ts              # Transparent overlay lifecycle
│  │  ├─ index.js                         # Audio and shared renderer API
│  │  ├─ core/lrc.js                      # LRC parsing and sync
│  │  ├─ three/GlyphMesh.js               # Glyph mesh and dissolve
│  │  ├─ three/Overlay.js                 # Orthographic/perspective camera and pool
│  │  ├─ styles/glass.js                  # Glass and transparent themes
│  │  ├─ ui/Panel.js                      # Playback controls
│  │  └─ ui/appearance.js / ui/icons.js   # Theme presets and icons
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
