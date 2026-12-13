# Johnson Du · 瞬息之间 / In an Instant

[打开个人站](https://johnson-durui.github.io/) · [观看 72 秒短片](https://johnson-durui.github.io/?film=1) · [English](https://johnson-durui.github.io/?lang=en) · [互动实验室](https://johnson-durui.github.io/#quantum)

[![星空与海面之间，Johnson Du 个人站](public/social.jpg)](https://johnson-durui.github.io/)

眨一下眼。我把这一瞬放慢了。你看，光在流动。

看完《瞬息之间》，可以试试[伴学空间](https://johnson-durui.github.io/Companion-Space/demo/)、[ApexCluster](https://johnson-durui.github.io/ApexCluster/) 和[法硕真题关系网](https://johnson-durui.github.io/law-exam-atlas/)。量子实验的相关代码收录在 [QuantumVista 与 QShield](https://github.com/Johnson-Durui/QuantumVista-QShield)。

## 快速启动

```sh
npm ci
npm run dev
```

使用近期的 Node.js 22 LTS 或 Node.js 24 和 npm。开发服务默认运行在 `http://127.0.0.1:5173/`。部署前运行下列命令。

```sh
npm run build
npm test
npm run preview
```

`build` 先运行 TypeScript 检查，再由 Vite 输出静态目录 `dist/`。`preview` 在 `http://127.0.0.1:5190/` 提供成品预览。媒体需通过 HTTP 访问，以支持拖动播放和字幕加载。推送到 `main` 后，[GitHub Actions](.github/workflows/deploy-pages.yml) 在 Node.js 22 上重新构建、执行测试并发布到 GitHub Pages。

## 站点维护

| 内容 | 编辑位置 |
| --- | --- |
| 个人简介、开场分镜、跳转与导航 | [content.ts](src/portfolio/content.ts) |
| 开场与放映窗口 | [Opening.tsx](src/portfolio/Opening.tsx) 和 [Screening.tsx](src/portfolio/Screening.tsx) |
| 作品、演示链接与双语说明 | [projects.ts](src/portfolio/projects.ts) |
| 精选作品、项目索引、关于 | [Portfolio.tsx](src/portfolio/Portfolio.tsx) |
| 实验参数、干涉图与布洛赫球 | [Laboratory.tsx](src/portfolio/Laboratory.tsx)、[Optics.tsx](src/portfolio/Optics.tsx)、[quantumMath.ts](src/engine/quantumMath.ts) |
| 分享卡、网页标题和无脚本入口 | [index.html](index.html) 与 [social.jpg](public/social.jpg) |
| 静态资源和计算测试 | [site-audit.test.mjs](tests/site-audit.test.mjs) |

项目索引按公开仓库计数，量子仿真与抗量子密码两个目录归在同一仓库。项目入口和界面录制于 2026 年 12 月 12 日核对。星标为当日里程碑。更新条目或影片时一并维护测试里的链接、尺寸、帧率与时长。

- 语言可用 `?lang=zh` 和 `?lang=en` 指定。页面记住手动选择。
- 项目筛选可分享，例如 [智能体项目](https://johnson-durui.github.io/?topic=agents#projects)。
- [旧版互动展厅](https://johnson-durui.github.io/?archive=20261207) 保留了早期页面、当时的项目说明与数据，按需加载。旧的 `#agents` 和 `#architecture` 直达链接会进入相应历史章节。
- [Flow 媒体工作台](https://johnson-durui.github.io/?flow-preview=1) 管理旧版展厅的素材。详见 [接入指南](FLOW_MEDIA_GUIDE.md) 和 [旧版说明](https://github.com/Johnson-Durui/johnson-durui.github.io/blob/ae7764097503312d7676c80e3ea27543834fe4a0/README.md)。

## 影片与实验

一群鸟掠过暮色，一起转弯。我用笔画下飞行的弧线和几只鸟的方向，再写一段程序，让 2,048 只鸟在山前试飞。片尾把一次眨眼拉长到 8.4 秒。18 张照片和 9 个实拍片段随着弦乐加速闪过。睁眼时，蓝色与金色的浪头在海面升起，合成一只眼睛。等名字浮现，在水面点一下，下一圈涟漪就由你画出来。横屏和竖屏分别构图。项目界面只在作品区按需播放。

- [开场与短片](public/media/blink/72) 共 72 秒，每秒 30 帧，使用 H.264 / AAC，MP4 元数据前置。浏览器先显示首帧海报，脚本就绪后接入开场。首页配有中英文逐帧定时的文字，默认静音。可以开启声音、跳转章节、暂停或跳过。离开首屏会暂停，减少动态、节省流量或 2G 模式下先显示海报。
- [影院模式](https://johnson-durui.github.io/?film=1)和 [English screening](https://johnson-durui.github.io/?film=1&lang=en) 提供横屏和竖屏各三个规格，分别为 1080p、720p、540p，支持切换清晰度、英文字幕、文字版和下载。直达链接默认静音。首次播放根据屏幕与浏览器提供的网络信息、本站已有资源的加载速度选择版本，无需额外测速。
- 海上的虹膜、氢原子 3dxy 电子云、粒子花和水滴由程序生成。低温量子实验台照片由 NIST 提供。地月过境根据 NASA/NOAA 的 14 张卫星影像重建，国际空间站的极光影像来自 NASA，其他实拍视频选自 Pexels，片尾照片的来源和许可见完整署名。鸟群的三维模拟参考了 [Boids](https://www.red3d.com/cwr/boids/)。详见[片源与署名](public/media/blink/72/credits.txt)。
- [作品操作片段](public/media/work) 为 1280 × 720 静音短视频。课堂与协作片段来自公开的示范课与任务回放。
- 干涉示意使用两束等强相干光。探测点归一化光强为 cos²(Δφ / 2)。画面用颜色区分波形，计算不依赖颜色。单量子比特采用计算基，P(0) = cos²(θ / 2)，P(1) = sin²(θ / 2)。这些都是浏览器内的教学模型。

原创器乐配乐使用 [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) 管弦乐采样（CC0）。英文字体 Manrope 和 Instrument Serif，以及为片中文字制作的 Tide Text 中文字形子集由本站托管，授权文件见 [fonts](public/fonts/)。
