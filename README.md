# Johnson Du · 循光 / Following Light

[打开个人站](https://johnson-durui.github.io/) · [观看 36 秒短片](https://johnson-durui.github.io/?film=1) · [English](https://johnson-durui.github.io/?lang=en) · [互动实验室](https://johnson-durui.github.io/#quantum)

[![蓝金日蚀下的湖岸，Johnson Du 个人站](public/social.jpg)](https://johnson-durui.github.io/)

两束光相遇，一定会更亮吗？一群飞鸟如何同时转向？一页课本能不能变成一堂实验课？

从《循光》出发，试试[伴学空间](https://johnson-durui.github.io/Companion-Space/demo/)、[ApexCluster](https://johnson-durui.github.io/ApexCluster/) 和[法硕真题关系网](https://johnson-durui.github.io/law-exam-atlas/)。量子实验的相关代码收录在 [QuantumVista 与 QShield](https://github.com/Johnson-Durui/QuantumVista-QShield)。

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

开场日蚀、折射、群鸟和纸莲用 AI 辅助创作的场景底图与程序化光效、三维粒子和分层动画合成。横竖屏分别取景。作品封面是概念画面，点击后可看从各项目公开演示录制的真实操作。

- [开场与短片](public/media/light) 使用 H.264 / AAC、30 fps 并将 MP4 元数据前置。首页开场默认静音，访客可以跳转镜头、暂停和开声音。离开首屏会暂停。减少动态、节省流量或 2G 模式下先显示海报。
- 点击「观看短片」再加载带片名和真实界面的剪辑。支持 1080p、720p 和独立的 9∶16 竖版。横屏按视口和带宽选择初始清晰度，可随时手动切换。带宽估算只使用浏览器提供的连接信息和已下载的本站资源，不额外下载测速文件。播放器有英文字幕、文字版与下载入口。直达链接默认静音。
- [作品操作片段](public/media/work) 为 1280 × 720 静音短视频。课堂与协作片段来自公开的示范课与任务回放。
- 干涉示意使用两束等强相干光。探测点归一化光强为 cos²(Δφ / 2)。画面用颜色区分波形，计算不依赖颜色。单量子比特采用计算基，P(0) = cos²(θ / 2)，P(1) = sin²(θ / 2)。这些都是浏览器内的教学模型。

原创器乐配乐使用 [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) 管弦乐采样（CC0）。英文字体 Manrope 和 Instrument Serif 随站点自托管，授权文件见 [fonts](public/fonts/)。
