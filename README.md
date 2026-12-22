[English](README.en.md)

<a href="https://johnson-durui.github.io/"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/hero.jpg"><img src="docs/hero.webp" width="100%" alt="海面上方，一只蓝橙两色的眼睛缓缓睁开。Johnson Du，瞬息之间"></picture></a>

**[打开网站](https://johnson-durui.github.io/)** · [72 秒短片《瞬息之间》](https://johnson-durui.github.io/?film=1) · [互动实验室](https://johnson-durui.github.io/#quantum)

Johnson Du 的个人站。先是一段 72 秒的短片，从一次眨眼开始；片子停下以后，画面里的海还在动，点一下水面就有涟漪。

再往下是一张桌子，放着六件东西。指到哪件，哪件的灯就亮，点开就能用。

<a href="https://johnson-durui.github.io/#flagships"><picture><source media="(prefers-reduced-motion: reduce)" srcset="public/media/table/wide.webp"><img src="docs/table.webp" width="100%" alt="月光下的桌面：水杯里折断的铅笔、一张收据、一块底片、五间亮灯的小屋、停在两个坑之间的钢珠、一页压花。灯依次亮起"></picture></a>

## 三处可以自己动手的地方

**片尾的海。** 水面逐帧算出来，点一下海，波纹带着折射向远处推开；点一下天，一滴水落下来。电脑上有 2,048 只鸟，手机上有 1,024 只，指针靠近，它们就散开。

**桌上的灯。** 六件东西是三维渲染的，光分成七层存着：一层月光，六盏灯各一层。浏览器把它们按亮度加起来，所以每盏灯都能单独开关，影子也跟着变。

**实验室。** 两束光怎么互相抵消，测一个量子比特会得到什么，电子云长什么样，鸟群没有领队怎么一起转弯。公式和抽样都有测试。

## 在自己电脑上跑

```sh
git clone --depth 1 https://github.com/Johnson-Durui/johnson-durui.github.io.git
cd johnson-durui.github.io
npm ci
npm run dev
```

需要 Node.js 22.18 以上。短片的每个旧版本都在历史里，所以只取最新一层（`--depth 1`）。终端会显示本机地址。

```sh
npm run build          # 类型检查，再输出到 dist/
npm test               # 先构建，再查链接、媒体文件、字幕、公式
npm run test:browser   # 在真的浏览器里走一遍，要装有 Chrome 或 Edge
```

4K 版短片放在 Releases 里，本地要看先运行 `npm run film:4k`，它会核对校验值。

## 想改哪里

| 内容 | 文件 |
| --- | --- |
| 桌上的六件东西和说明 | [things.ts](src/portfolio/things.ts)，灯光在 [lamps.ts](src/portfolio/lamps.ts) |
| 精选作品和项目索引的文字 | [projects.ts](src/portfolio/projects.ts) |
| 短片的分镜、字幕，导航 | [content.ts](src/portfolio/content.ts) |
| 片尾的海、瞳孔和鸟群 | [stage/](src/portfolio/stage)、[flock.ts](src/engine/flock.ts) |
| 实验室 | [Laboratory.tsx](src/portfolio/Laboratory.tsx)、[quantumMath.ts](src/engine/quantumMath.ts)、[orbitals.ts](src/engine/orbitals.ts) |

推到 `main` 以后，[GitHub Actions](.github/workflows/deploy-pages.yml) 会重新构建、跑测试、发布。影片、媒体和实验的细节在[制作笔记](docs/NOTES.md)里。

## 片源

星空、虹膜、电子云、粒子花和鸟群由程序生成。低温量子实验台的照片来自 NIST，地月过境和极光来自 NASA 与 NOAA，其余实拍来自 Pexels 和 Unsplash。配乐用 [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) 的管弦乐采样（CC0）写成。[完整署名](public/media/blink/72/credits.txt)。
