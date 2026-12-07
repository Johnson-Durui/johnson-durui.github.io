# Johnson-Durui Personal Website

专注于高星开源 AI 系统、多智能体协同集群，以及纯软件量子仿真与抗量子密码研发的个人技术主站（累计 `1,287 ★ / 126 Forks`：Companion-Space `954 ★` + ApexCluster `331 ★` + law-exam-atlas `2 ★`）。全站采用 **Photonic Daylight & Architectural Optical Quartz（光子昼光与建筑级光学石英：`#F4F7FC` / `#EBF0F8` / `#FFFFFF`、`#0B1324` 深石板墨色、`#0066B8` 相干蓝宝石与 `#9E5800` 光学琥珀铜）** 浅色高对比视觉体系，为纯静态构建，内置 8 槽位 Google Flow 电影级动态媒体与实时试映工作台，可直接部署到 GitHub Pages。

A static personal flagship site for Johnson-Durui crafted in a **Photonic Daylight & Architectural Optical Quartz** light design (`#F4F7FC` / `#EBF0F8` / `#FFFFFF` surfaces, WCAG AA/AAA `#0B1324` & `#475872` typography, `#0066B8` coherent sapphire & `#9E5800` optical bronze accents), spotlighting high-star open-source AI systems (`1,287 ★ / 126 Forks`), multi-agent clusters, and pure-software quantum simulation & post-quantum cryptography R&D, with built-in Google Flow cinema loops and an instant audition studio.

## 页面结构 · Page structure

| 顺序 | Section | 文件 · File | 内容 · Content |
| --- | --- | --- | --- |
| 1 | `#quantum-stage` | `src/sections/HeroStageSection.tsx` | 全屏 Three.js Bloch 态空间 / 相干干涉 / PQC 格密码晶格舞台 + 高星双旗舰速览丝带 · Full-bleed WebGL stage, Flow ambient loop, and Flagship Traction Ribbon (`1,287 ★`) |
| 2 | `#flagships` | `src/sections/FlagshipSpotlightSection.tsx` | 高星开源旗舰剧场：Companion-Space (`954 ★`) 参数化白板交互、ApexCluster (`331 ★`) 增长曲线与 6 厂商路由器、law-exam-atlas (`2 ★`) `Ctrl+K` 检索预览 · High-star flagship cinema theater with live Google Flow loops & interactive micro-demos |
| 3 | `#projects` | `src/sections/ProjectsPreviewSection.tsx` | 8 个公开开源仓库与 2 套纯软件量子研发套件矩阵 · Complete 10-work personal open-source and Quantum/PQC R&D catalog |
| 4 | `#quantum` | `src/sections/QuantumLabSection.tsx` | QuantumVista Studio 与 QShield PQC 研发实验台（正在研发，本地纯软件） · Active R&D workbench, pure software, unpublished |
| 5 | `#agents` | `src/sections/AgentSystemsSection.tsx` | 多智能体拉格朗日平衡与 DAG 数据包模拟 · Multi-agent equilibrium and DAG packet simulator |
| 6 | `#architecture` | `src/sections/RoboticsChamberSection.tsx` + `src/components/OpticalXRayStage.tsx` | 五层纯软件内核 X-Ray 光学透视与四大工程支柱 · 5-layer pure-software kernel X-ray lens and engineering pillars |
| 7 | `#method` | `src/sections/SiteFooter.tsx` | 可验证协作工程方法、Flow Media Studio 入口与 GitHub 直达终端 · Engineering method, Flow Studio drawer trigger, and GitHub footer |

Hero 的量子门与 Quantum Lab 的 θ / φ 滑块共享 `src/App.tsx` 中的同一份量子态，二者都会实时驱动三维舞台。

## Google Flow 动态视频与静帧接入 · Flow Media Cinema

站点为 8 个核心视觉槽位内置了零 404 自动发现与热重载架构（`vite.config.ts` 虚拟清单 `virtual:flow-media-inventory` + `<FlowMediaStage />` + `<FlowStudioDrawer />`）：

- **即刻拖放预览**：访问 `?flow-preview=1` 或点击页脚「Flow 媒体工作台 / Flow Media Studio」即可在浏览器内本地拖放 MP4 / WebM / 图片进行无刷新试片。
- **永久落盘集成**：将 Google Flow 导出的 `.mp4` / `.webm` / `.jpg` 按槽位名放入 `public/media/flow/`（详见 [FLOW_MEDIA_GUIDE.md](./FLOW_MEDIA_GUIDE.md) 与 `public/media/flow/README.txt`），开发态自动热更新，构建态自动打包进 `dist/`。
- **8 个锁定槽位**：`hero-quantum-core`、`flagship-companion-space`、`flagship-apex-cluster`、`flagship-law-atlas`、`quantum-vista-sim`、`quantum-pqc-shield`、`agent-lagrange-field`、`method-studio-reel`。

## 技术栈 · Stack

- Vite 8 · React 19 · TypeScript 7 (strict)
- Tailwind CSS v4 via `@tailwindcss/vite`, design tokens in `src/styles/tokens.css`
- Three.js 0.186 split into its own `vendor-three` chunk (`vite.config.ts`)
- lucide-react icons
- Fonts: Space Grotesk + Noto Sans SC only, `tabular-nums` for telemetry

## 目录 · Layout

```text
src/
  App.tsx               shared locale, stage mode, quantum state, and Flow preview provider
  main.tsx
  vite-env.d.ts         Vite virtual:flow-media-inventory module types
  types/site.ts         shared types (Locale, StageMode, FlowSlotId, FlagshipSpotlight, ...)
  context/              FlowPreviewContext (drag-and-drop audition state + drawer controls)
  data/                 single-source-of-truth GitHub catalog, flagship spotlights, and flowMedia manifest
  engine/               frameBus (single rAF + scroll solver), daylight NormalBlending shaders, QuantumStageCanvas
  components/           TopNav, SegmentedTabs, OpticalXRayStage, FlowMediaStage, FlowStudioDrawer
  sections/             Hero, Flagship Showcase, Quantum Lab, Multi-Agent, Projects, Kernel X-Ray, Footer
  styles/tokens.css     Photonic Daylight palette, type scale, frosted quartz glass, reduced-motion, and cinema utilities
public/media/
  *.jpg                 3 core optical & constellation plates
  stills/*.jpg          4 dedicated flagship & studio default stills (flagship-companion-space, flagship-apex-cluster, quantum-pqc-shield, method-studio-craft)
  flow/                 drop-in folder for Google Flow MP4/WebM/still assets (auto-discovered by Vite)
tests/site-audit.test.mjs  12-test zero-dependency audit (assets, copy hygiene, confidentiality, daylight contrast & dist paths)
github-profile-kit/     Photonic Daylight README + SVG banner for the Johnson-Durui/Johnson-Durui profile repo
FLOW_MEDIA_GUIDE.md     Google Flow slot specs, encoding checklist, and drop-in guide
.github/workflows/deploy-pages.yml  GitHub Pages deployment
```

## 本地运行 · Local commands

```bash
npm ci
npm run dev      # http://127.0.0.1:5173/
npm run build    # tsc --noEmit && vite build -> dist/
npm test         # node --test tests/site-audit.test.mjs
npm run preview  # http://127.0.0.1:5190/
```

## 部署 · Deployment

`vite.config.ts` 使用 `base: './'`，构建产物全部使用相对路径，可放在任意 GitHub Pages 子路径下。推送到 `main` 分支后由 `.github/workflows/deploy-pages.yml` 自动构建并发布 `dist/`（含 `public/media/flow/` 中全部 8 支 Google Flow 8 秒无缝循环视频与 8 张配套首帧）。

## 内容边界 · Content boundaries

- 全站仅收录个人 100% 独立公开的 8 个 GitHub 原创仓库（实时核验 `1,287 ★ / 126 Forks`：Companion-Space `954 ★`、ApexCluster `331 ★`、law-exam-atlas `2 ★` 及 5 个原创项目）与 2 套个人本地纯软件量子/抗量子研发套件（共 10 项个人软件工程），零雇主、商业或私有敏感资产。
- QuantumVista Studio 与 QShield PQC 标注为「正在研发」，为本地纯软件实现，尚未发布仓库，不涉及物理量子硬件声明。
- Fork 仓库仅作为研究参考列出，不作为原创作品。

## 无障碍与动效 · Accessibility and motion

- `prefers-reduced-motion: reduce` 时停止粒子漂移、环境视频自动播放与入场动画，保留静态首帧、手动播放选项与完整交互能力。
- WebGL 不可用时 Hero 回退为内联 SVG Bloch / 格密码晶格图。
- 所有模式切换使用 `role="tablist"` / `role="radiogroup"` 分段控件，支持键盘方向键与移动端流畅横滚。
