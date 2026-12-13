[简体中文](README.md) · [English](README.en.md)

# 3D Lyric Player for Three.js

**[下载插件 ZIP](https://github.com/LiuLIQiAn-715/3D-Lyric-Player-ThreeJS/releases/download/v3.0.0/3D-Lyric-Player.zip)** · [源码和演示](https://github.com/LiuLIQiAn-715/3D-Lyric-Player-ThreeJS/archive/refs/heads/main.zip) · [Release](https://github.com/LiuLIQiAn-715/3D-Lyric-Player-ThreeJS/releases/tag/v3.0.0)

为 Three.js 网页添加独立音乐播放器。歌词随音乐在左右两侧交替出现、淡入和消散。转动镜头或暂停游戏时仍可播放，无需改动游戏循环、相机或原播放器。

## 安装到自己的网页

1. 安装 Node.js 22.12 或更高版本（推荐 24），先确认原网页可以正常启动，已安装 Three.js。关闭开发服务。
2. 下载上方插件 ZIP 并解压。把整个 **3D-Lyric-Player** 放在平时启动项目的目录，通常与 package.json 同级。不要把它放进 public。
3. 双击文件夹中的 **Install.bat**。看到“已安装”后继续。多个页面无法区分时输入目标页面编号。其他系统在项目目录运行 `node 3D-Lyric-Player/tools/install.mjs`。
4. 在插件目录下把 `夜航.mp3` 放入 **UserData/Music/Audio/**，把 `夜航.lrc` 放入 **UserData/Music/Lyrics/**。支持浏览器能解码的 MP3、WAV、OGG，歌词用 UTF-8。没有歌词也能播放。Vite 自动扫描并生成索引，添加文件后开发页会刷新。
5. 照常启动网页，把鼠标移到**右下角**，点 ▶ 播放。移开后面板延迟收起。手机点歌名展开，点箭头收起。不会自动播放或解除游戏鼠标锁。

**只想看演示？** 下载源码和演示 ZIP，解压后双击根目录 Start.bat。首次需联网安装依赖。也可在根目录运行 `npm ci` 和 `npm run dev`，打开终端显示的网址，Ctrl+C 停止。演示在个人曲库为空时播放两首内置样曲，插件 ZIP 不含音乐。不能直接双击 HTML。

## 调整样式

打开插件内的 **config.js**，修改 defaults 中的值并刷新。字体放入 UserData/Fonts/Source，文件名留空时使用系统字体。中文、日文等需要字体覆盖对应字符。

```js
fontFile: 'my.ttf', color: '#fff2d7', fontSize: .064,
position: 'alternate', margin: .055, y: .485, maxWidth: .34, maxVisible: 2,
fadeIn: .65, hold: 3.7, fadeOut: .35, effect: 'dissolve',
```

字号、边距、纵向中心和每侧宽度按视口比例设置。position 可选 alternate、left、right。maxVisible 为 1–6。淡入、停留、消散以秒计，默认消散 0.35 秒。effect 改为 fade 可关闭像素效果。长句自动换行，超过 90 个字素省略。

背景图放入 UserData/UI/Backgrounds，在播放器外观中输入文件名（PNG/JPG）并移开焦点。可调主题、透明度、颜色、字体和位置，恢复默认只清除此插件的偏好。

## 更新和卸载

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

## 验证范围

Chrome 下验证了原生 HTML、Vite 8 的 JS 和 TS、自定义 root/publicDir/base、React 19、Vue 3、嵌套多入口前端隔离副本、已有播放器、EffectComposer、重复安装和卸载。Vite 项目覆盖开发和生产预览。未实测 Safari、手机真机、XR、WebGPU 或全部框架组合。

默认额外使用一个透明 WebGL 2 上下文，像素比上限 1.5，复用字形网格，页面隐藏时暂停绘制。需要自行管理生命周期时从 src/auto.js 导入 mount，使用 `mount(dataUrl)?.dispose()` 返回对象的释放方法（保存实例后在卸载时调用）。独立演示保留共享渲染器的 ThreeLyricPlayer 高级接口。

开发测试用 `npm test`、`npm run test:hosts`、`npm run test:browser`（本机 Chrome，演示曲库留空）和 `npm run build`。

## 目录

```text
3D-Lyric-Player-ThreeJS/
├─ 3D-Lyric-Player/                       # 插件
│  ├─ Install.bat / Uninstall.bat         # 安装与安全卸载
│  ├─ config.js                           # 歌词外观与消散时间
│  ├─ browser.js                          # 原生 HTML 入口
│  ├─ vite-plugin.js / vite-plugin.d.ts   # 入口注入、资源处理和类型
│  ├─ package.json / .gitignore           # 模块定义和隐私排除
│  ├─ src/
│  │  ├─ auto.js / auto.d.ts              # 透明画布和生命周期
│  │  ├─ index.js                         # 音频与共享渲染器接口
│  │  ├─ core/lrc.js                      # 歌词解析、同步
│  │  ├─ three/GlyphMesh.js               # 逐字网格与消散
│  │  ├─ three/Overlay.js                 # 正交相机和网格池
│  │  ├─ styles/glass.js                  # 玻璃样式
│  │  ├─ ui/Panel.js                      # 播放器控件
│  │  ├─ ui/appearance.js / ui/icons.js   # 外观和图标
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
