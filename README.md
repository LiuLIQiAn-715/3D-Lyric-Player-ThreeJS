[简体中文](README.md) · [English](README.en.md)

# 3D Lyric Player for Three.js

把音乐和歌词放进文件夹，启动网页，歌词就会跟着音乐在场景两侧浮现。字体和播放器背景也可以直接放进对应文件夹。支持同一时间戳的双语歌词，播放和暂停时都能调整外观。

![独立演示实机截图，星光小径的两句歌词与右下角播放器](docs/demo.png)

**[下载插件 ZIP](https://github.com/LiuLIQiAn-715/3D-Lyric-Player-ThreeJS/releases/download/v3.2.0/3D-Lyric-Player.zip)** · [下载独立演示 ZIP](https://github.com/LiuLIQiAn-715/3D-Lyric-Player-ThreeJS/releases/download/v3.2.0/3D-Lyric-Player-Demo.zip) · [v3.2.0 发布说明](https://github.com/LiuLIQiAn-715/3D-Lyric-Player-ThreeJS/releases/tag/v3.2.0)

## 一分钟上手

**先看演示**　解压演示 ZIP，双击 `Start.bat`。首次需要联网安装依赖。也可以在解压出的演示目录执行 `npm ci` 和 `npm run dev`，访问终端显示的网址。演示内置两首样曲，个人音频目录有歌曲时优先使用个人曲库。

**安装到自己的网页**

1. 安装 Node.js 22.12 或更高版本，推荐 24。确认你的 Three.js 项目能正常启动，再关闭开发服务。插件支持 Three.js r170 起的 0.x 版本，需要 WebGL 2。
2. 解压插件 ZIP，将整个 **3D-Lyric-Player** 文件夹放到平时执行 `npm run dev` 的目录，与 `package.json` 同级。请放在 `public` 之外。
3. 双击 `Install.bat`。如果有多个候选页面，按提示选择游戏或网站入口。其他系统在项目目录运行 `node 3D-Lyric-Player/tools/install.mjs`。重复安装会跳过已有接入。
4. 按下图添加至少一个音频文件。照常启动网站，鼠标移到右下角，点击播放。触屏设备点歌名展开。没有歌词的歌曲也能播放。

支持常见 Vite JavaScript / TypeScript 项目，包括 `vite apps/racer` 一类嵌套入口、自定义 root、publicDir、base 和多页构建。安装器只接入选定页面，保留原有相机、场景、播放器和游戏循环。原生 HTML 见下文。独立插件 ZIP 不含媒体、字体或第三方依赖。

## 放入自己的资源

以下文件名仅作示例。把文件直接放到对应目录，支持中日文、空格、`#` 和 `%`。不需要手写 JSON，也不用再次安装。

```text
3D-Lyric-Player/
├─ UserData/                           个人资源
│  ├─ Music/Audio/夜航 #1.mp3           MP3、WAV、OGG，需浏览器能解码
│  ├─ Music/Lyrics/夜航 #1.lrc          同名 UTF-8 LRC
│  ├─ Fonts/Source/手写体.ttf           TTF、OTF、WOFF、WOFF2
│  ├─ UI/Backgrounds/夕暮れ.webp        PNG、JPG、JPEG、WebP
│  └─ Config/music-manifest.json        启动、构建或手动扫描时生成的索引
├─ config.js                           开发者可修改的默认值
├─ Install.bat / Uninstall.bat          安装和安全卸载
├─ Update.bat / Reindex.bat             从新版升级和静态索引生成
├─ browser.js / vite-plugin.js          原生网页入口和 Vite 接入
└─ src/ 与 tools/                       核心程序和维护工具，建议保持原样
```

**音乐与双语歌词**　音频和歌词按去掉扩展名的文件名配对。LRC 示例中两行共用一个时间戳，在同一侧上下显示，共用淡入、停留和消散时间。

```lrc
[00:01.00]风吹过森林
[00:01.00]森を風が通り抜ける
[00:06.00]星光落在肩头
```

默认只合并恰好两行不同文字且文字系统不同的歌词。同语种对照可开启 `pairSameScript`。切歌和拖动进度以实际音频时间为准。

**字体**　主歌词和第二语言分别按以下顺序选择。手动选择“系统默认”会保留该选择，切回“自动”即可重新跟随配置和资源。

1. 当前浏览器保存的有效选择。
2. `config.js` 指定的有效字体。主歌词先读 `bilingual.primary.fontFile`，留空继承 `fontFile`。译文读 `bilingual.secondary.fontFile`。
3. 自然排序后首个能加载的字体。只有一个 TTF 时也会自动应用。
4. 系统后备字体。某个字缺失时，浏览器会按字形尝试后备字体。若系统也没有该字形，仍可能显示方框。

**背景**　默认只在目录中有一张图片时自动显示。多图可在“背景”页点缩略图，或选“随机一张”“切歌时随机”。选“无背景图片”会保留关闭状态。每页最多预览 6 张，不生成额外缩略图文件。图片只覆盖播放器本身，透明主题仍保持透明底色。

## 播放器操作

悬停展开，移开后延迟折叠。点击标题右侧的设置按钮打开或关闭编辑器，编辑时保持展开。点“词”控制歌词显示，可独立调音量、切歌、拖动进度。插件不会主动解除宿主的鼠标锁定。

| 设置页 | 可以做什么 |
| --- | --- |
| 歌词 | 分别选择两种歌词字体并看字样预览。点颜色块或输入 HEX，调整字号、行间距、左右位置、边距和宽度。倾斜、浮动、透视和消散实时作用于当前歌词 |
| 播放器 | 切换深色玻璃、浅色玻璃、透明线框、极简透明。调整界面字体、颜色、缩放、停靠角落、玻璃不透明度和折叠时间。界面字体与歌词字体相互独立 |
| 背景 | 选择图片或随机模式，调整图片不透明度、模糊、对齐、铺满或完整显示 |
| 资源 | 查看歌曲、已配对歌词、字体和图片数量。点“重新扫描资源”或“检查资源”查看当前资源和生效字体 |

设置自动保存，也可点“保存当前设置”。优先级从低到高为内置预设 → `config.js` → 本站浏览器保存的个人设置。“恢复默认设置”仅移除插件自己的外观偏好，保留媒体和宿主数据。

## 配置参考

普通使用直接操作面板即可。开发者可编辑 [config.js](3D-Lyric-Player/config.js) 中已有的字段。配置支持 CSS 颜色。`null` 沿用预设、主题或上级设置。开发时保存并刷新，生产站点重新构建发布。

### defaults · 歌词与空间效果

| 字段 | 默认值 | 作用和选项 |
| --- | --- | --- |
| `preset` | `default` | `default` 轻微弧面、`flat` 平面、`perspective` 强透视、`floating` 轻浮动 |
| `fontFile` / `color` / `fontSize` | `''` / `#fff2d7` / `0.064` | 文件名、主色、相对视口短边的字号。过长时自动缩小或换行 |
| `position` / `maxVisible` | `alternate` / `2` | 左右交替或 `left`、`right` 固定一侧，最多 1–6 组 |
| `margin` / `leftMargin` / `rightMargin` | `0.055` / `null` / `null` | 左右安全边距占视口宽度的比例，0.02–0.30。单侧设置优先 |
| `y` / `maxWidth` | `0.485` / `0.34` | 从顶部算起的纵向中心和单侧最大宽度，受安全边距限制 |
| `fadeIn` / `hold` / `fadeOut` | `0.65` / `3.7` / `0.35` 秒 | 淡入、停留、消失 |
| `effect` / `dissolveMode` | `dissolve` / `character` | 可切换 `fade` 普通淡出。消散支持 `character`、`line`、`pixel` |
| `dissolveGroupSize` / `dissolveDirection` | `1` / `left-to-right` | 分组大小 1–10。另有 `right-to-left`、`center-out`、`random` |
| `tiltX` / `tiltY` / `roll` | `null` | 俯仰、左右倾斜和滚转角度，默认预设为 2°、9.2°、2.2° |
| `float` / `perspective` / `depth` / `arc` | `null` | 浮动幅度、透视强度、纵深、弧度。默认预设为 0.004、0、0、0.023。透视或纵深大于 0 启用独立透视相机 |
| `bilingual.enabled` / `sameTimestampPairing` | `true` / `true` | 下列配对参数均位于 `bilingual` 内。任一开关关闭后不合并 |
| `pairTolerance` / `pairSameScript` / `gap` | `0` / `false` / `0.012` | 配对容差（秒）、是否合并同文字系统、双语间距占视口高度比例 |
| `primary` 的 `fontFile` / `color` / `fontSize` | `''` / `null` / `null` | 继承主歌词配置 |
| `secondary` 的同名字段 | `''` / `#b8c8d5` / `0.048` | 独立的第二语言设置 |

### player · 界面与背景

| 字段 | 默认值 | 作用和选项 |
| --- | --- | --- |
| `theme` / `corner` | `glass-dark` / `br` | 另有 `glass-light`、`outline`、`minimal`。角落可选 `br`、`bl`、`tr`、`tl` |
| `gapX` / `gapY` | `24` / `24` | 水平、垂直边距 0–80 px，小屏限制可用宽度 |
| `opacity` / `borderColor` | `null` | 玻璃底色不透明度 0–1，默认 0.76。边框随主题，极简无边框 |
| `textColor` / `secondaryTextColor` / `textShadow` | `null` | 标题、次级文字和文字阴影 |
| `menuBackground` / `menuTextColor` | `null` | 菜单和设置项底色、文字色 |
| `controlColor` / `buttonColor` | `null` | 常规按钮图标和播放键、进度条等强调色 |
| `uiFont` / `uiFontFile` | `system-ui` / `''` | CSS 字体族和可选字体文件名，文件优先 |
| `uiSize` / `uiScale` | `14` / `1` | 12–18 px，缩放 0.8–1.3 |
| `expandOnHover` / `autoFold` | `true` / `0.65` | 悬停展开、自动折叠等待 0–10 秒，0 禁用自动折叠 |
| `backgroundImage` | `''` | 自动单图、文件名、同源 URL、`@none` 禁用、`@random` 随机、`@track` 切歌随机 |
| `imageOpacity` / `imageBlur` | `1` / `0` | 图片不透明度 0–1，模糊 0–24 px |
| `imageFit` / `imagePosition` | `cover` / `center` | `cover` 铺满、`contain` 完整显示。对齐 `center`、`top`、`bottom`、`left`、`right` |

例如，在现有配置对象里分别修改以下字段，保留其他参数。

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

## 构建与静态部署

- **Vite** 在启动和构建时生成索引。开发中定期比较文件大小、修改时间等信息，稳定后局部更新。替换正在播放的音频时，当前缓冲可继续播放，重新选择曲目后使用新文件。生产执行宿主构建命令，通常为 `npm run build`，同步完整输出目录和对应资源。
- **原生 HTML** 需通过 HTTP 提供文件，并在 import map 中把 `three` 映射到可用的 Three.js ES 模块。自动安装会添加入口。手动接入可在 body 末尾加入 `<script type="module" src="./3D-Lyric-Player/browser.js"></script>`。
- **纯静态站点** 的浏览器无法枚举服务器目录。首次发布及每次增删、替换资源后，双击插件里的 `Reindex.bat`，或在项目目录运行 `node 3D-Lyric-Player/tools/generate-music-manifest.mjs`。把新索引和文件一起发布，清理撤下的公开文件。有构建步骤时重新构建。静态页面的“重新扫描资源”只会重新读取已发布的索引。

## 升级与卸载

- **升级**　备份旧插件，关闭开发服务。解压新版到单独目录，双击**新版** `Update.bat`，拖入旧插件目录并回车。也可以运行 `node 新版目录/tools/update.mjs "旧插件目录"`。工具只替换程序文件，保留原有 `UserData`、`config.js` 和宿主接入。改动前的程序文件备份在用户主目录 `.three-lyrics/updates`。重启服务或重新构建即可。
- **卸载**　双击已安装目录的 `Uninstall.bat`，或运行 `node 3D-Lyric-Player/tools/install.mjs --uninstall`。原接入文件未改变时自动恢复。安装后若又修改过接入文件，卸载会停止。请参照 `.three-lyrics` 的备份，仅移除插件导入和带 `three-lyrics` 标记的调用，或原生 HTML 的插件脚本。确认后再移走插件目录。
- **日常换素材或改配置**　无需卸载、升级或重新 Install。

## 常见问题

**Windows 报 EBUSY、EPERM 或复制后列表未更新？** 等复制完成，关闭独占文件的程序。插件不逐个监听媒体文件，读取检查最多重试 5 次，失败后暂时跳过。解除占用后点“资源 → 重新扫描资源”。可运行 `node 3D-Lyric-Player/tools/generate-music-manifest.mjs --check` 检查文件可读性、扩展名、配对和索引一致性。

**字体看起来没变？** 在“歌词”页确认主歌词与第二语言选项，切回“自动”排除旧偏好。点“资源 → 检查资源”查看来源、HTTP、FontFace 注册和当前背景解码情况。字形检查抽样比较实际像素，与系统字形相同只表示疑似回退。若返回 200 却是 HTML，请检查静态目录、base 和单页路由重写。

**Vite / TS 找不到入口？** 确认已安装依赖，运行的是正确项目。动态配置、SSR、特殊别名和复杂路由可能需要手动接入。以 Vite 配置文件为基准导入 `lyricAssets`，向现有 plugins 数组加入 `lyricAssets({ pages: ['index.html'] })`。入口相对于 Vite root。插件位于项目根、配置位于 `apps/racer` 时，导入路径为 `../../3D-Lyric-Player/vite-plugin.js`。

**启动时没看到歌词？** 独立插件在播放前保持透明。确认 WebGL 2 可用，已点击播放，“词”已开启，当前播放位置有有效歌词。演示项目会预览前两组歌词。

## 授权与开发

项目采用 [MIT 许可](LICENSE)。演示使用仓库已有的原创合成曲、歌词和 ImageGen 森林插画。Three.js、Vite 采用 MIT，Playwright 采用 Apache-2.0。发布时保留适用的许可声明。构建会复制用户的音频、配对歌词、字体和图片，请先确认有公开分发权。Git 忽略规则无法阻止静态站点发布文件。

在完整源码目录运行 `npm ci`、`npm test`、`npm run test:browser`、`npm run test:hosts` 和 `npm run build`。浏览器测试需要本机 Chrome。
