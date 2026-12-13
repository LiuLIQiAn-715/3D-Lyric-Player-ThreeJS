[简体中文](README.md) · [English](README.en.md)

# 3D Lyric Player for Three.js

**[下载插件 ZIP](https://github.com/LiuLIQiAn-715/3D-Lyric-Player-ThreeJS/releases/download/v3.0.1/3D-Lyric-Player.zip)** · [源码和演示](https://github.com/LiuLIQiAn-715/3D-Lyric-Player-ThreeJS/archive/refs/heads/main.zip) · [Release](https://github.com/LiuLIQiAn-715/3D-Lyric-Player-ThreeJS/releases/tag/v3.0.1)

为 Three.js 网页添加独立音乐播放器。歌词随音乐在左右两侧交替出现、淡入和消散。转动镜头或暂停游戏时仍可播放，无需改动游戏循环、相机或原播放器。

v3.0.1 修复开局黑屏，新增中日双语歌词同槽显示，并完善透明播放器文字和下拉菜单配色。

## 安装到自己的网页

1. 安装 Node.js 22.12 或更高版本（推荐 24），先确认原网页可以正常启动，已安装 Three.js。关闭开发服务。
2. 下载上方插件 ZIP 并解压。把整个 **3D-Lyric-Player** 放在平时启动项目的目录，通常与 package.json 同级。不要把它放进 public。
3. 双击文件夹中的 **Install.bat**。看到“已安装”后继续。多个页面无法区分时输入目标页面编号。其他系统在项目目录运行 `node 3D-Lyric-Player/tools/install.mjs`。
4. 在插件目录下把 `夜航.mp3` 放入 **UserData/Music/Audio/**，把 `夜航.lrc` 放入 **UserData/Music/Lyrics/**。支持浏览器能解码的 MP3、WAV、OGG，歌词用 UTF-8。没有歌词也能播放。Vite 自动扫描并生成索引，添加文件后开发页会刷新。
5. 照常启动网页，把鼠标移到**右下角**，点 ▶ 播放。移开后面板延迟收起。手机点歌名展开，点箭头收起。不会自动播放或解除游戏鼠标锁。

**只想看演示？** 下载源码和演示 ZIP，解压后双击根目录 Start.bat。首次需联网安装依赖。也可在根目录运行 `npm ci` 和 `npm run dev`，打开终端显示的网址，Ctrl+C 停止。演示在个人曲库为空时播放两首内置样曲，插件 ZIP 不含音乐。不能直接双击 HTML。

## 调整外观（config.js）

安装完成后，日常调整只需要编辑插件根目录的 **config.js**。保存后刷新网页即可生效，**不需要重新运行 Install**：开发环境刷新浏览器，已部署的生产网页需要重新构建并部署。config.js 同时管理歌词和播放器，普通使用不需要修改 src 或其他代码。

**优先级（从低到高）**：内置预设 → config.js 写出的值 → 播放器“外观设置”里保存的个人设置。个人设置保存在浏览器 localStorage，只对当前站点和浏览器生效。改了 config.js 却没有变化时，打开播放器 → 外观设置 → **恢复默认设置**，清除个人设置后新配置立即生效。该按钮只清除本插件的外观偏好，不会删除音乐、歌词、字体或图片。

### 播放器主题与停靠位置

`player.theme` 可选：

| 值 | 效果 | 适用场景 |
| --- | --- | --- |
| `glass-dark` | 深色玻璃，背景模糊、细边框和投影 | 深色或夜景游戏，默认 |
| `glass-light` | 浅色玻璃，深色文字 | 浅色、白天场景 |
| `outline` | 完全透明，无模糊、无底色、无阴影，1.5px 线框 | 想让播放器融入画面 |
| `minimal` | 完全透明，无边框、无底色，只显示文字和控件 | 极简叠层 |

`corner` 控制停靠角落：`br` 右下（默认）、`bl` 左下、`tr` 右上、`tl` 左上；`gapX`、`gapY` 是水平和垂直边距（像素）。`uiScale` 缩放整个播放器，`uiFont`、`uiSize` 控制界面字体和字号。`expandOnHover: false` 关闭鼠标悬停自动展开，只能点击迷你条；`autoFold` 是离开后自动折叠的秒数，设为 0 不自动折叠。

透明线框模式把主题和颜色一起改（只改这几行，其他保持默认）：

```js
theme: 'outline',
corner: 'br',
borderColor: '#ffffff',   // 深色场景用白色线框
textColor: '#ffffff',
buttonColor: '#ffffff',
```

浅色场景改用 `'#111111'`。`outline` 和 `minimal` 会忽略 `opacity` 和背景图片，确保没有残留底色。播放器“外观设置”里也能切换同样四种主题，并调整不透明度、强调色、字体、字号和缩放。

### 播放器文字与下拉菜单颜色

播放器 UI 的文字和菜单颜色由 `player` 下的参数控制，四种主题都有完整默认值：

| 参数 | 作用 | 默认 |
| --- | --- | --- |
| `textColor` | 主文字、标题、图标颜色 | 跟随主题 |
| `secondaryTextColor` | 歌手名、时间、设置标签等次级文字 | 跟随主题 |
| `borderColor` | 边框颜色 | 跟随主题 |
| `buttonColor` | 播放键、进度条、波形强调色 | 跟随主题 |
| `menuBackground` | 下拉菜单、输入框背景 | 跟随主题；透明主题使用小面积不透明色块 |
| `menuTextColor` | 下拉菜单、输入框文字 | 跟随主题，保证与菜单背景对比 |
| `textShadow` | 文字阴影，透明主题在明亮场景更清楚 | 跟随主题；填 `'none'` 关闭 |

深色场景的透明线框示例：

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

`menuBackground` / `menuTextColor` 只作用于下拉菜单和输入框，不会给播放器面板添加背景，透明主题仍然是全透明。下拉菜单使用浏览器原生 `select`，鼠标和键盘都可操作，层级高于歌词画布，不影响宿主网页的鼠标交互。

### 歌词位置

`position` 控制左右交替：`alternate`（默认）、`left`（固定左侧）、`right`（固定右侧）。`margin` 是两侧到屏幕边缘的距离；`leftMargin` / `rightMargin` 单独覆盖左/右距离，`null` 表示沿用 margin。`y` 是纵向中心（0 顶部，1 底部），`maxWidth` 是每侧最大宽度，`maxVisible` 是同时显示行数（1–6）。这些比例都按视口宽高计算。

```js
position: 'alternate',
margin: .055,
leftMargin: null,
rightMargin: null,
y: .485,
maxWidth: .34,
maxVisible: 2,
```

### 字体、颜色和字号

字体文件（.ttf）放入 **UserData/Fonts/Source/**，把 `fontFile` 写成文件名，例如 `'my.ttf'`；留空使用系统衬线字体。只替换字体文件不需要重新安装，也不需要改代码。`color` 是主语言歌词颜色，`fontSize` 是字号比例（默认 .064，约为视口短边的 6.4%）。深色场景建议浅色文字，浅色场景建议 `#1b1b1b` 一类深色。第二语言使用独立的字体、颜色和字号，见下一节。

```js
fontFile: 'my.ttf',
color: '#fff2d7',
fontSize: .064,
```

### 单语歌词

一首歌曲对应一个 MP3 和同名 LRC：把音频放入 **UserData/Music/Audio/**，把 `歌曲名.lrc` 放入 **UserData/Music/Lyrics/**，文件名（不含扩展名）保持一致。LRC 每行使用 `[mm:ss.xx]歌词`，也支持一行多个时间戳和 `[offset:]` 偏移；没有 LRC 时音乐仍可播放，只是不显示歌词。单语歌词默认每行占一个槽位，左右交替显示。

```lrc
[00:10.00]风吹过樱花盛开的街道
[00:14.00]星光落在遥远的山谷
```

### 双语歌词

一首歌曲对应一个 MP3 和一个 LRC。双语歌词不需要两个文件，也不需要两套播放器：把两种语言写在**同一个 LRC** 里，让它们共用同一时间戳。插件会把同一时间戳的两行合并成一个歌词组，按主语言在上、第二语言在下的方式显示，共用一个左右槽位和同一次淡入、停留、消散。

```lrc
[ti:樱花街道]
[ar:示例]
[00:10.00]风吹过樱花盛开的街道
[00:10.00]桜の咲く街を風が吹き抜ける
[00:14.00]星光落在遥远的山谷
[00:14.00]星明かりが遠い谷に降り注ぐ
```

规则：

- 只有**恰好两行、时间戳相同**（或落在 `pairTolerance` 内）且文字不同的歌词才会配对。
- 默认要求两行属于不同文字系统（中文 + 日文、中文 + 英文、日文 + 英文等），因此中文 + 中文不会被误合并。简体 + 繁体等相同文字系统的对照，把 `bilingual.pairSameScript` 改为 `true`。
- 同一时间戳出现三行及以上时，无法判断哪两行是一组，插件保留为独立歌词，不会丢弃或猜测。
- 单语 LRC、同一行带多个时间戳、纯中文、纯日文、UTF-8 BOM 和偏移标签都继续按原逻辑处理。
- 左右交替以整个双语组为单位，不会出现中文在左、日文在右；关掉 `bilingual.enabled` 则恢复旧版逐行显示。

双语字体、颜色和字号：

```js
bilingual: {
  enabled: true,
  sameTimestampPairing: true,
  pairTolerance: 0,
  pairSameScript: false,
  gap: .012,
  primary: {
    fontFile: '',        // 留空继承顶层 fontFile
    color: null,         // null 继承顶层 color
    fontSize: null,      // null 继承顶层 fontSize
  },
  secondary: {
    fontFile: 'Japanese.ttf',
    color: '#b8c8d5',
    fontSize: .048,
  },
},
```

`primary.fontFile` / `secondary.fontFile` 分别从 **UserData/Fonts/Source/** 加载；任一字体缺失或加载失败时自动回退到系统字体，不会导致整组歌词消失。`gap` 是两行之间的垂直间距（视口高度比例），`pairTolerance` 默认 0，只配对完全相同的时间戳；把它调大可以合并相差几十毫秒的双语行，但也可能误合并连续歌词，建议保持 0。

修改主语言颜色用顶层 `color`，或 `bilingual.primary.color`；第二语言颜色用 `bilingual.secondary.color`。歌词颜色不写入 localStorage，修改 config.js 后刷新即可生效，不需要重新安装。

### 空间透视与歌词运动

`preset` 提供四组内置外观：

| 预设 | 效果 |
| --- | --- |
| `default` | 当前默认：轻微倾斜、浅弧面 |
| `flat` | 正面平直，无倾斜、浮动和弧度 |
| `perspective` | 左右明显近大远小，空间纵深感最强 |
| `floating` | 轻微漂浮和空间倾斜 |

歌词层使用自己的相机，不会修改宿主相机。`perspective` 大于 0 时启用独立透视投影；只设置 `depth` 也会自动启用。`depth` 控制左右文字的前后距离，两者配合纵深最明显。`tiltX` / `tiltY` / `roll` 是三个方向的倾斜角度（度），`float` 是上下浮动幅度，`arc` 是文字弧面弯曲程度。这些参数默认 `null`，表示跟随预设；写数字则覆盖预设。

```js
preset: 'perspective',
// 或在预设基础上微调：
tiltX: 0, tiltY: 20, roll: 0, float: .002,
perspective: 1.2, depth: .32, arc: 0,
```

### 歌词消散

`effect: 'dissolve'` 使用像素消散，`'fade'` 是普通整体淡出。`fadeIn`、`hold`、`fadeOut` 分别是淡入、停留和消失的秒数。消散总时长由 `fadeOut` 决定，`dissolveDirection` 控制顺序（`left-to-right`、`right-to-left`、`center-out`、`random`），`dissolveMode` 控制颗粒（`character` 按字符错开、`line` 按行、`pixel` 纯像素噪点），`dissolveGroupSize`（1–10）控制分组粗细。改成 `fade` 后 dissolve 参数不生效。

```js
effect: 'dissolve',
fadeIn: .65, hold: 3.7, fadeOut: .35,
dissolveMode: 'character',
dissolveGroupSize: 1,
dissolveDirection: 'left-to-right',
```

### 背景图片

玻璃主题可以在播放器“外观设置”里输入 **UserData/UI/Backgrounds/** 下的 PNG/JPG 文件名，或用 `player.backgroundImage` 指定默认图片。只接受同源地址；透明主题会忽略背景图。添加图片不需要重新安装。

### 完整配置示例

下面的内容可以整体替换 config.js（不含注释）：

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

## 更新和卸载

修改 **config.js**、添加音乐、LRC、字体或背景图片都不需要重新 Install：开发环境保存后刷新网页，生产网页重新构建并部署。只有移动插件目录、改变安装入口或升级整个插件版本时，才需要按下面的流程更新或卸载。

安装器只改选定的静态 Vite 配置（缺少时创建 vite.config.mjs）或原生 HTML。原件备份位于用户主目录的 .three-lyrics，写入失败会尝试回滚。不要公开备份。相同目录重复安装会跳过。

在移动或更新前先双击 **Uninstall.bat**，或运行 `node 3D-Lyric-Player/tools/install.mjs --uninstall`。如果安装后改过配置，卸载会停止以保护新改动，请对照备份手动移除 three-lyrics 标记的调用及导入或 browser.js 标签。备份并保留 UserData 和 config.js，再替换其他插件文件并重装。彻底卸载可在恢复配置后移除插件并重新构建。旧版共享接入请先手动移除旧注入与循环调用。

**发布前检查授权。** 构建会复制曲库、配对歌词以及目录中的字体和图片。Git 忽略规则不阻止发布这些文件，也不能排除已经跟踪的文件。

## 安装失败时

确认目录位置、依赖和终端提示，重启服务。检查曲名、右下角入口和“词”开关。WebGL 2 初始化失败时会提示，请检查硬件加速。安装器只识别常见启动脚本、静态配置和可辨识的 HTML 入口。动态配置、特殊别名、SSR、严格 CSP、复杂路由或非标准目录请手动接入。Vite 项目在原配置加入以下导入和插件调用，保留其他配置。导入路径相对配置文件，页面路径相对实际 Vite root。

```js
import { lyricAssets } from './3D-Lyric-Player/vite-plugin.js';
// plugins: [ ..., lyricAssets({ pages: ['index.html'] }) ]
```

原生 HTML 需已有将 three 映射到本地 Three.js ES 模块的 import map，使用 HTTP 服务。自动安装会添加模块标签；手动时在 body 末尾添加以下标签。每次换歌后运行索引命令。

```html
<script type="module" src="./3D-Lyric-Player/browser.js"></script>
```

```sh
node 3D-Lyric-Player/tools/generate-music-manifest.mjs
```

### 字体缺失和 Unicode 显示异常

- 字体只支持 `.ttf`，放在 **UserData/Fonts/Source/**，文件名区分大小写，要和 `fontFile` / `bilingual.*.fontFile` 完全一致。
- 字体加载失败时控制台会提示，插件自动改用系统衬线字体，歌词不会消失；如果只有部分字显示成方框，说明字体缺少这些字形，换用覆盖中文、日文等字符的字体（例如 Noto Serif CJK / Noto Sans CJK）。
- LRC 和字体文件名建议使用 UTF-8；LRC 内容本身必须是 UTF-8，否则中日文会乱码。
- 添加字体、修改 `fontFile` 不需要重新 Install；开发环境刷新网页，生产环境重新构建部署。

## 开局黑屏

3.0.1 起，插件先完成一次透明清屏，再把歌词画布显示出来，启动时不再依赖播放、`timeupdate` 或歌词更新事件。旧版把画布直接显示出来，却只在歌词激活时才执行首次透明清屏；未播放时画布保留未初始化的绘制缓冲，部分浏览器和显卡会把它合成为黑色，播放后首次清屏才恢复正常。现在清屏发生在显示之前，未播放音乐时歌词层完全透明，播放、暂停、切歌、播放结束都不会改变画布的透明状态。

如果仍然黑屏，按顺序检查：

1. 确认实际加载的是 3.0.1 或更高版本，清除浏览器缓存后刷新；生产网页需要重新构建并部署，旧构建不会自动包含新代码。
2. 打开开发者工具确认 WebGL 2 是否可用。不可用时插件会提示并释放渲染层，宿主网页仍应正常显示。
3. 检查是否有其他全屏 canvas、CSS 覆盖层或宿主样式强制设置了不透明背景；插件自身使用 `pointer-events:none`、`z-index:998`，不会修改宿主的 renderer、scene、camera 或渲染循环。
4. 若问题仍存在，记录浏览器版本、显卡/硬件加速状态、宿主框架和控制台输出再排查；不要用延迟显示画布的方式掩盖初始化问题。

## 验证范围

Chrome 下验证了原生 HTML、Vite 8 的 JS 和 TS、自定义 root/publicDir/base、React 19、Vue 3、嵌套多入口前端隔离副本、已有播放器、EffectComposer、重复安装和卸载。Vite 项目覆盖开发和生产预览。3.0.1 额外验证了 30 秒无播放保持透明、双语同时间戳配对、双语独立颜色渲染和四种主题的菜单配色。未实测 Safari、手机真机、XR、WebGPU 或全部框架组合。

默认额外使用一个透明 WebGL 2 上下文，像素比上限 1.5，复用字形网格，页面隐藏时暂停绘制。需要自行管理生命周期时从 src/auto.js 导入 mount，使用 `mount(dataUrl)?.dispose()` 返回对象的释放方法（保存实例后在卸载时调用）。独立演示保留共享渲染器的 ThreeLyricPlayer 高级接口。

开发测试用 `npm test`、`npm run test:hosts`、`npm run test:browser`（本机 Chrome，演示曲库留空）和 `npm run build`。

## 目录

```text
3D-Lyric-Player-ThreeJS/
├─ 3D-Lyric-Player/                       # 插件
│  ├─ Install.bat / Uninstall.bat         # 安装与安全卸载
│  ├─ config.js                           # 歌词与播放器外观配置
│  ├─ browser.js                          # 原生 HTML 入口
│  ├─ vite-plugin.js / vite-plugin.d.ts   # 入口注入、资源处理和类型
│  ├─ package.json / .gitignore           # 模块定义和隐私排除
│  ├─ src/
│  │  ├─ auto.js / auto.d.ts              # 透明画布和生命周期
│  │  ├─ index.js                         # 音频与共享渲染器接口
│  │  ├─ core/lrc.js                      # 歌词解析、同步
│  │  ├─ three/GlyphMesh.js               # 逐字网格与消散
│  │  ├─ three/Overlay.js                 # 正交/透视相机和网格池
│  │  ├─ styles/glass.js                  # 玻璃与透明主题样式
│  │  ├─ ui/Panel.js                      # 播放器控件
│  │  └─ ui/appearance.js / ui/icons.js   # 主题预设和图标
│  ├─ tools/
│  │  ├─ install.mjs                      # 安装、备份、回滚与卸载
│  │  ├─ discover.mjs                     # 查找入口和配置
│  │  ├─ generate-music-manifest.mjs      # 扫描配对
│  │  └─ serve-music.mjs                  # 本地资源和音频分段读取
│  └─ UserData/
│     ├─ Music/Audio/                     # 歌曲
│     ├─ Music/Lyrics/                    # 同名 LRC
│     ├─ Fonts/Source/                    # TTF 字体
│     ├─ UI/Backgrounds/                  # 背景图
│     └─ Config/                          # 自动生成的索引
├─ Start.bat                              # 启动演示
├─ index.html / vite.config.js            # 演示入口与构建配置
├─ demo/main.js / demo/style.css          # 场景和页面样式
├─ demo/forest.jpg                        # 演示插画
├─ demo/Music/{Audio,Lyrics}/             # 原创样曲和歌词
├─ tests/{install,manifest,lrc}.test.js   # 安装、索引、同步测试
├─ tests/browser.mjs / tests/hosts.mjs    # 浏览器和宿主集成测试
├─ package.json / package-lock.json       # 命令和依赖版本
├─ .gitignore / LICENSE                   # 排除规则和 MIT 许可
└─ README.md / README.en.md               # 中英文手册
```

MIT 许可。演示使用原创合成曲、歌词和 ImageGen 森林插画。Three.js 和 Vite 使用 MIT，Playwright 使用 Apache-2.0。分发依赖时保留其上游声明。
