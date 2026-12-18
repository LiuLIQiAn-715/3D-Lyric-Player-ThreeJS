[简体中文](README.md) · [English](README.en.md)

# 3D Lyric Player for Three.js

Drop audio and matching lyrics into folders, start your site and play. Lyrics float on either side of your scene. Fonts and player backgrounds work the same way. Two languages can share a timestamp. Edit the current line during playback or while paused.

![Live demo showing two lyric cues and the player in the lower right](docs/demo.png)

**[Download the plugin](https://github.com/LiuLIQiAn-715/3D-Lyric-Player-ThreeJS/releases/download/v3.2.0/3D-Lyric-Player.zip)** · [Download the standalone demo](https://github.com/LiuLIQiAn-715/3D-Lyric-Player-ThreeJS/releases/download/v3.2.0/3D-Lyric-Player-Demo.zip) · [v3.2.0 release notes](https://github.com/LiuLIQiAn-715/3D-Lyric-Player-ThreeJS/releases/tag/v3.2.0)

## Quick start

**Try the demo** — Extract the demo ZIP and double-click `Start.bat`. The first launch downloads dependencies. Alternatively, run `npm ci` and `npm run dev` from the extracted demo folder and open the printed URL. The demo uses two bundled tracks until you add audio of your own.

**Install on your site**

1. Install Node.js 22.12 or later, preferably 24. Confirm your project runs, then stop its dev server. The plugin requires WebGL 2 and Three.js r170 or later in the 0.x series.
2. Extract the plugin ZIP. Put the entire **3D-Lyric-Player** folder next to `package.json` where you normally run `npm run dev`. Keep it outside `public`.
3. Double-click `Install.bat` and select your site entry if prompted. On other systems run `node 3D-Lyric-Player/tools/install.mjs` from the project folder. Repeating the install skips an existing integration.
4. Add at least one audio file as shown below. Start the site as usual. Hover over the bottom-right corner and click Play. On touchscreens tap the title to expand. Audio works without lyrics.

The installer handles common Vite JavaScript and TypeScript projects, including nested commands like `vite apps/racer`, custom root, publicDir, base and multi-page builds. Only the selected page gets the player. Keep your own camera, scene, audio controls and game loop. See below for plain HTML. The plugin archive contains no media, fonts or bundled dependencies.

## Add your files

Place files directly in the folders below. These are example filenames. Chinese, Japanese, spaces, `#` and `%` are supported. No hand-written JSON or reinstall is required.

```text
3D-Lyric-Player/
├─ UserData/                           Your resources
│  ├─ Music/Audio/夜航 #1.mp3           Browser-decodable MP3, WAV or OGG
│  ├─ Music/Lyrics/夜航 #1.lrc          Matching UTF-8 LRC
│  ├─ Fonts/Source/手写体.ttf           TTF, OTF, WOFF or WOFF2
│  ├─ UI/Backgrounds/夕暮れ.webp        PNG, JPG, JPEG or WebP
│  └─ Config/music-manifest.json        Index generated on startup, build or reindex
├─ config.js                           Shared developer defaults
├─ Install.bat / Uninstall.bat          Installation and safe removal
├─ Update.bat / Reindex.bat             Upgrade and static indexing
├─ browser.js / vite-plugin.js          HTML and Vite entry points
└─ src/ and tools/                     Core program and utilities, leave intact
```

**Music and bilingual lyrics** — Matching ignores the extension. The first two lines below share one side, one fade-in, one hold and one dissolve.

```lrc
[00:01.00]风吹过森林
[00:01.00]森を風が通り抜ける
[00:06.00]星光落在肩头
```

By default, grouping requires exactly two distinct lines with different writing systems at one timestamp. Set `pairSameScript` for same-script pairs. Switching tracks and seeking follow the audio clock.

**Fonts** — The player resolves each lyric language separately in this order. Choosing System default (系统默认) explicitly keeps system fonts. Choose Auto (自动) to follow configuration and discovery again.

1. A valid personal selection saved in this browser.
2. A valid font specified by `config.js`. Primary lyrics use `bilingual.primary.fontFile` or inherit `fontFile` when empty. Translation uses `bilingual.secondary.fontFile`.
3. The first loadable font in natural filename order. A single TTF applies automatically.
4. System fallback. The browser uses fallback fonts per missing glyph. A character absent from all available fonts may still appear as a box.

**Backgrounds** — A single image appears automatically by default. With several images, click a thumbnail, choose random once (随机一张) or random on track change (切歌时随机). No image (无背景图片) stays off until changed. Each page previews up to six images without generating thumbnail files. Pictures stay inside the player. Transparent themes retain their clear base.

## Controls

Hover to expand and move away to fold after a delay. Toggle settings next to the title. The editor stays open while editing. Click 词 for lyrics, adjust volume, switch tracks or seek independently. The plugin leaves pointer lock under the host's control.

| Settings page | Controls |
| --- | --- |
| Lyrics (歌词) | Choose and preview both lyric fonts separately. Use swatches or HEX fields for colors. Adjust sizes, spacing, side, margins and width. Tilt, float, perspective and dissolve apply to the current lyrics |
| Player (播放器) | Dark or light glass, outline or minimal. Set UI font, colors, scale, corner, glass opacity and fold delay. The UI font is independent of both lyric fonts |
| Background (背景) | Pick an image or random mode. Adjust opacity, blur, alignment and cover or contain |
| Resources (资源) | View tracks, matched lyrics, fonts and image counts. Rescan (重新扫描资源) or inspect current assets and effective fonts (检查资源) |

Changes save automatically. Save (保存当前设置) is also available. Priority from lowest to highest is built-in preset → `config.js` → personal settings in the browser for this site. Reset (恢复默认设置) clears only the plugin's appearance preferences. Media and host data stay intact.

## Configuration reference

Use the panel for everyday changes. Developers can adjust the existing fields in [config.js](3D-Lyric-Player/config.js). Colors accept CSS values. `null` follows the preset, theme or parent. Refresh in development and rebuild for production.

### defaults · Lyrics and spatial effects

| Field | Default | Meaning and options |
| --- | --- | --- |
| `preset` | `default` | `default` subtle curve, `flat` straight, `perspective` pronounced depth, `floating` gentle motion |
| `fontFile` / `color` / `fontSize` | `''` / `#fff2d7` / `0.064` | Filename, primary color and size relative to the short viewport dimension. Long lines shrink or wrap |
| `position` / `maxVisible` | `alternate` / `2` | Alternate sides or fix to `left` or `right`, 1–6 groups |
| `margin` / `leftMargin` / `rightMargin` | `0.055` / `null` / `null` | Fraction of viewport width, 0.02–0.30. Side-specific values override the shared margin |
| `y` / `maxWidth` | `0.485` / `0.34` | Vertical center from the top and maximum width per side, constrained by safe margins |
| `fadeIn` / `hold` / `fadeOut` | `0.65` / `3.7` / `0.35` seconds | Fade-in, hold and exit durations |
| `effect` / `dissolveMode` | `dissolve` / `character` | Choose `fade` for a plain fade. Dissolve modes are `character`, `line` and `pixel` |
| `dissolveGroupSize` / `dissolveDirection` | `1` / `left-to-right` | Group size 1–10. Also `right-to-left`, `center-out` or `random` |
| `tiltX` / `tiltY` / `roll` | `null` | Pitch, yaw and roll. The default preset uses 2°, 9.2° and 2.2° |
| `float` / `perspective` / `depth` / `arc` | `null` | Float amplitude, perspective, depth and curvature. Default preset values are 0.004, 0, 0 and 0.023. Positive perspective or depth enables an independent perspective camera |
| `bilingual.enabled` / `sameTimestampPairing` | `true` / `true` | All following pairing fields belong to `bilingual`. Disabling either switch stops pairing |
| `pairTolerance` / `pairSameScript` / `gap` | `0` / `false` / `0.012` | Time tolerance in seconds, same-script pairing and gap as a fraction of viewport height |
| `primary` fields `fontFile` / `color` / `fontSize` | `''` / `null` / `null` | Inherit top-level lyric settings |
| Same fields in `secondary` | `''` / `#b8c8d5` / `0.048` | Independent second language settings |

### player · Interface and background

| Field | Default | Meaning and options |
| --- | --- | --- |
| `theme` / `corner` | `glass-dark` / `br` | Also `glass-light`, `outline` or `minimal`. Corners are `br`, `bl`, `tr` or `tl` |
| `gapX` / `gapY` | `24` / `24` | Horizontal and vertical offsets, 0–80 px. Small screens limit available width |
| `opacity` / `borderColor` | `null` | Glass fill 0–1, normally 0.76. Theme border, none in minimal |
| `textColor` / `secondaryTextColor` / `textShadow` | `null` | Title, secondary text and text shadow |
| `menuBackground` / `menuTextColor` | `null` | Menu and editor background and text |
| `controlColor` / `buttonColor` | `null` | Regular icons and the accent used by Play and the seek bar |
| `uiFont` / `uiFontFile` | `system-ui` / `''` | CSS family and optional filename. File takes priority |
| `uiSize` / `uiScale` | `14` / `1` | 12–18 px and 0.8–1.3 scale |
| `expandOnHover` / `autoFold` | `true` / `0.65` | Hover expansion and delay of 0–10 seconds. Zero disables automatic folding |
| `backgroundImage` | `''` | Automatic single image, filename, same-origin URL, `@none` off, `@random` random once or `@track` random per track |
| `imageOpacity` / `imageBlur` | `1` / `0` | Image opacity 0–1 and blur 0–24 px |
| `imageFit` / `imagePosition` | `cover` / `center` | `cover` fills, `contain` keeps the full image. Align to `center`, `top`, `bottom`, `left` or `right` |

For example, edit the following fields inside the existing objects, keeping the remaining settings.

```js
// defaults
fontFile: '手写体.ttf',
color: '#ffe3ac',
perspective: 0.8,
depth: 0.18,

// player
backgroundImage: '@track',
imageOpacity: 0.45,
imageBlur: 3,
```

## Production and static sites

- **Vite** generates the index on startup and build. Development compares sizes and timestamps and applies stable changes locally. Replacing a playing audio file allows the current buffer to continue. Reselect the track for the new audio. For production run the host build command, typically `npm run build`, then publish the complete output including resources.
- **Plain HTML** requires HTTP and an import map resolving `three` to a Three.js ES module. The installer adds the entry. For manual integration put `<script type="module" src="./3D-Lyric-Player/browser.js"></script>` before the closing body tag.
- **Static hosting** cannot expose a server directory listing to the player automatically. Before the first deployment and after adding, removing or replacing files, double-click `Reindex.bat` or run `node 3D-Lyric-Player/tools/generate-music-manifest.mjs` from the project folder. Publish the index and files together, remove withdrawn public copies and rebuild if applicable. Rescan on a static site only rereads the published index.

## Upgrade and removal

- **Upgrade** — Back up your existing folder and stop the dev server. Extract the new ZIP separately. Run `Update.bat` from the **new** folder, drag in the installed folder and press Enter. Alternatively run `node new-folder/tools/update.mjs "installed-folder"`. The updater replaces program files while keeping `UserData`, `config.js` and host integration. Changed program files are backed up under `.three-lyrics/updates` in your home directory. Restart the server or rebuild.
- **Uninstall** — Run `Uninstall.bat` in the installed folder or `node 3D-Lyric-Player/tools/install.mjs --uninstall`. The installer restores an unchanged integration file. If you edited it after installation, removal stops. Compare the backup under `.three-lyrics` and remove only the plugin import and marked `three-lyrics` call or the HTML script. Move the plugin folder away after verification.
- **Routine media or configuration changes** need no reinstall, upgrade or uninstall.

## FAQ

**Windows EBUSY, EPERM or missing updates?** Let the copy finish and close any application holding an exclusive lock. The plugin avoids individual media watchers and checks readability up to five times before skipping a busy file. After releasing the lock use Resources → Rescan. Run `node 3D-Lyric-Player/tools/generate-music-manifest.mjs --check` for readability, format, pairing and index consistency.

**Why does the font look unchanged?** Check both lyric selectors. Choose Auto to bypass old manual choices. Resources → Check shows the source, HTTP status, FontFace registration and current background decode status. The glyph probe compares sample pixels with system output. Identical shapes indicate possible fallback. For HTML returned with HTTP 200, check asset paths, base and SPA rewrites.

**Vite or TS entry missing?** Check dependencies and the project folder. Dynamic config, SSR, special aliases and custom routes may need manual integration. Import `lyricAssets` relative to the Vite config and append `lyricAssets({ pages: ['index.html'] })` to its plugins array. Pages are relative to the Vite root. With the plugin at the project root and config in `apps/racer` the import path is `../../3D-Lyric-Player/vite-plugin.js`.

**No lyrics at startup?** The installed overlay stays transparent before playback. Check WebGL 2, press Play, enable 词 and seek to a timed lyric. The standalone demo previews two groups.

## License and development

Released under the [MIT license](LICENSE). The demo uses the repository's original synthesized tracks, lyrics and ImageGen forest artwork. Three.js and Vite use MIT, Playwright uses Apache-2.0. Preserve applicable notices. Builds include audio, matched lyrics, fonts and images. Confirm redistribution rights before publishing. Git ignore rules do not exclude files from static deployment.

From the full source tree, run `npm ci`, `npm test`, `npm run test:browser`, `npm run test:hosts` and `npm run build`. Browser tests require local Chrome.
