import type {
  FlagshipSpotlight,
  FlowSlotId,
  HeroFlagshipRibbon,
  LanguageShare,
  Locale,
  LocalizedText,
  NavigationItem,
  ProfileMetadata,
  ProjectItem,
  StageMode,
} from '../types/site';

export interface CatalogProjectItem extends ProjectItem {
  featured: boolean;
  stageMode: StageMode;
  flowSlotId: FlowSlotId;
  stars?: number;
  forks?: number;
  license?: string;
  release?: string;
  versionLabel?: string;
  lastPush?: string;
  primaryLanguage?: string;
  languages?: LanguageShare[];
  subtitle: LocalizedText;
  factualBoundary: LocalizedText;
}

export interface QuantumRdSuite {
  id: 'quantumvista-studio' | 'qshield-pqc';
  status: 'in-rd';
  localWorkspaceDir: string;
  imagePath: string;
  flowSlotId: FlowSlotId;
  title: LocalizedText;
  positioning: LocalizedText;
  kernelCount: number;
  auditedSloc: number;
  coreSpecs: LocalizedText[];
  factualBoundary: LocalizedText;
}

export interface ResearchRadarFork {
  repoName: string;
  forkUrl: string;
  upstreamRepo: string;
  upstreamUrl: string;
  isFork: true;
  claimAsAuthored: false;
  researchFocus: LocalizedText;
}

export function pickText(text: LocalizedText, locale: Locale): string {
  return text[locale];
}

export const GITHUB_PROFILE_STATS = {
  verifiedDate: '2026-12-07',
  totalPublicOriginalRepos: 8,
  totalPersonalWorks: 10,
  totalStars: 1287,
  totalForks: 126,
  twinFlagshipStars: 1285,
  twinFlagshipSharePct: 99.8,
  officialReleases: 2,
  liveInteractiveDemos: 3,
  activeQuantumPlatforms: 2,
  curatedPromptArchiveCount: 701,
} as const;

export const PROFILE_METADATA: ProfileMetadata = {
  handle: 'Johnson-Durui',
  realName: {
    zh: 'Johnson-Durui',
    en: 'Johnson-Durui',
  },
  roleTitle: {
    zh: '多智能体协同集群 · 本地优先 AI 系统 · 纯软件量子与抗量子密码研发',
    en: 'Multi-Agent Clusters · Local-First AI Systems · Pure-Software Quantum & PQC R&D',
  },
  heroHeadline: {
    zh: '在量子相干与自主智能的交汇处构建可验证系统',
    en: 'Building coherent systems across autonomous agents and quantum frontiers',
  },
  heroSupporting: {
    zh: '专注于多智能体协同集群、本地优先 AI 系统，以及正在推进的纯软件量子仿真与抗量子密码研发，8 个公开原创仓库累计收获 1,287 ★（Companion-Space 954 ★ · ApexCluster 331 ★）。',
    en: 'Independent builder of multi-agent clusters, local-first AI systems, and active pure-software C++20 quantum & PQC R&D, totaling 1,287 GitHub stars across 8 public original repos (Companion-Space 954 ★, ApexCluster 331 ★).',
  },
  githubUrl: 'https://github.com/Johnson-Durui',
};

export const NAVIGATION_ITEMS: NavigationItem[] = [
  {
    id: 'flagships',
    href: '#flagships',
    label: { zh: '高星旗舰', en: 'Flagships' },
  },
  {
    id: 'projects',
    href: '#projects',
    label: { zh: '开源矩阵', en: 'Projects' },
  },
  {
    id: 'quantum',
    href: '#quantum',
    label: { zh: '量子预研', en: 'Quantum R&D' },
  },
  {
    id: 'agents',
    href: '#agents',
    label: { zh: '多智能体', en: 'Multi-Agent' },
  },
  {
    id: 'architecture',
    href: '#architecture',
    label: { zh: '内核透视', en: 'Kernel X-Ray' },
  },
  {
    id: 'method',
    href: '#method',
    label: { zh: '工程方法', en: 'Method' },
  },
];

export const QUANTUM_RD_SUITES: QuantumRdSuite[] = [
  {
    id: 'quantumvista-studio',
    status: 'in-rd',
    localWorkspaceDir: '01-quantum-cloud-platform',
    imagePath: './media/quantum-cryo-core.jpg',
    flowSlotId: 'quantum-vista-sim',
    title: {
      zh: 'QuantumVista Studio · 纯软件全栈量子仿真与纠错工作台',
      en: 'QuantumVista Studio · Pure-Software Quantum Simulation & QEC Workbench',
    },
    positioning: {
      zh: '正在本地研发（In R&D · 纯软件预发布）：25 个零告警 C++20 AVX2/FMA/OpenMP 仿真与容错内核 + 多框架等价转译工作台',
      en: 'Active local R&D (pure-software pre-release): 25 zero-warning C++20 AVX2/FMA/OpenMP simulation & FTQC kernels + multi-framework transpiler',
    },
    kernelCount: 25,
    auditedSloc: 48192,
    coreSpecs: [
      {
        zh: '5 引擎异构仿真织物：24Q SoA 态矢、2,048Q POPCNT 位压缩稳定子、96Q 复数 MPS、10Q 精确 Kraus 密度矩阵与 24Q 含噪 MPO',
        en: '5-engine simulation fabric: 24Q SoA statevector, 2,048Q POPCNT stabilizer, 96Q complex MPS, 10Q Kraus DM, and 24Q noisy MPO',
      },
      {
        zh: '实时三路噪声对比：同屏量化理想态矢、自定义 T1/T2 Kraus 退相干与 1x/3x/5x 酉门折叠零噪声外推（ZNE）',
        en: 'Real-time 3-way noise comparator benchmarking Ideal statevector, custom T1/T2 Kraus evolution, and 1x/3x/5x unitary-folding ZNE',
      },
      {
        zh: '无损多框架互转与容错 QEC：OpenQASM 3.0 / Qiskit / Cirq / PennyLane 态矢等价认证（F = 1.0），配 ZX-Calculus、7-Pass SABRE 及旋转表面码 / Gross qLDPC 解码',
        en: 'Lossless QASM3/Qiskit/Cirq/PennyLane conversion (F = 1.0) paired with ZX-Calculus, 7-pass SABRE, and surface-code / Gross qLDPC QEC',
      },
    ],
    factualBoundary: {
      zh: '当前处于个人本地研发与预发布审计阶段，尚未推送公开 GitHub 仓库；全部指标源于本地 20 线程 x86-64 AVX2 纯软件内核实测，不涉及真实低温量子硬件控制。',
      en: 'Currently in active personal local R&D and not yet published on GitHub; all metrics reflect local 20-thread x86-64 AVX2 pure-software benchmarks with zero QPU hardware claims.',
    },
  },
  {
    id: 'qshield-pqc',
    status: 'in-rd',
    localWorkspaceDir: '02-pqc-security-platform',
    imagePath: './media/stills/quantum-pqc-shield.jpg',
    flowSlotId: 'quantum-pqc-shield',
    title: {
      zh: '量盾 QShield PQC · 零依赖抗量子密码安全与迁移平台',
      en: 'QShield PQC · Zero-Dependency Post-Quantum Security & Migration Platform',
    },
    positioning: {
      zh: '正在本地研发（In R&D · 纯软件预发布）：6 个零外部 OpenSSL 依赖 C++20 密码内核，完整覆盖 NIST FIPS 202 / 203 / 204 / 205',
      en: 'Active local R&D (pure-software pre-release): 6 zero-OpenSSL C++20 engines implementing NIST FIPS 202 / 203 / 204 / 205',
    },
    kernelCount: 6,
    auditedSloc: 15625,
    coreSpecs: [
      {
        zh: '原生抗量子算法与 KAT 验证：ML-KEM-512/768/1024、ML-DSA-44/65/87、SLH-DSA 及 X25519 + ML-KEM-768 混合信封通过 48/48 项向量与 1-bit 篡改拦截验证',
        en: 'Self-contained ML-KEM, ML-DSA, SLH-DSA, and X25519 + ML-KEM-768 hybrid envelopes verified across 48/48 KATs and 1-bit tamper rejection',
      },
      {
        zh: 'CBOM 密码资产审计与 CycloneDX 1.6：AVX2/OpenMP 多模式扫描源码、TLS 配置与 X.509 DER 证书，输出迁移补丁 Diff',
        en: 'AVX2/OpenMP CBOM scanner auditing source code, TLS configs, and X.509 DER certificates into CycloneDX 1.6 reports and migration diffs',
      },
      {
        zh: '防篡改 KMS、三级 PQC PKI 与 Mosca 评估：SHA-256 哈希链审计日志、SLH-DSA 根证书三级信任链及 X + Y > Z 量子风险时间线',
        en: 'SHA-256 hash-chained KMS, SLH-DSA Root -> ML-DSA-65 3-tier PKI with cascading CRL, and Mosca X + Y > Z HNDL risk analyzer',
      },
    ],
    factualBoundary: {
      zh: '当前处于个人本地研发阶段，尚未推送公开 GitHub 仓库；定位为纯软件密码工程架构与标准向量验证，不声明商用密码型号认证。',
      en: 'Currently in active personal local R&D and not yet published on GitHub; engineered as open-architecture pure software without claiming formal government cryptographic certification.',
    },
  },
];

export const FLAGSHIP_SPOTLIGHTS: FlagshipSpotlight[] = [
  {
    id: 'companion-space',
    projectId: 'companion-space',
    rank: 1,
    tier: 'twin-titan',
    interactiveKind: 'companion-board',
    flowSlotId: 'flagship-companion-space',
    posterPath: './media/stills/flagship-companion-space.jpg',
    accent: 'cyan',
    stars: 954,
    forks: 111,
    license: 'Apache-2.0',
    release: 'v1.0.0',
    lastPush: '2026-12-05',
    repoUrl: 'https://github.com/Johnson-Durui/Companion-Space',
    liveUrl: 'https://johnson-durui.github.io/Companion-Space/',
    languages: [
      { name: 'Python', sharePct: 53.5, color: '#0284C7' },
      { name: 'TypeScript', sharePct: 39.7, color: '#D97706' },
      { name: 'JS / CSS / Shell', sharePct: 6.8, color: '#64748B' },
    ],
    rankTag: {
      zh: 'NO.01 · 954 ★ 开源旗舰 · GOOGLE FLOW 协同作品',
      en: 'NO.01 · 954 ★ OPEN-SOURCE FLAGSHIP · GOOGLE FLOW NATIVE',
    },
    title: {
      zh: 'Companion Space · 伴学空间',
      en: 'Companion Space · Local-First AI Tutor',
    },
    headline: {
      zh: '1 个 API Key 或本机订阅驱动的 1v1 视频通话式动态 AI 导师',
      en: '1v1 video-call AI tutoring studio driven by 1 API key or zero-key local subscriptions',
    },
    summary: {
      zh: '面向轻薄本与本机隐私（127.0.0.1）打造的沉浸式 AI 教室：内置 16 位动态导师（其中 4 位 720p Flow HD 导师由 Google Flow Omni 1.2 Flash 生成 108 段 27 槽 H.264 短片并配实时口型图集）、零 eval 的 AST 参数化函数白板、双轮独立核题工坊、可溯源学习记忆与 FSRS 科学复习闭环。',
      en: 'Privacy-first (127.0.0.1) interactive AI classroom combining 16 built-in tutors (4 flagship 720p Flow HD tutors rendered via Google Flow Omni 1.2 Flash across 108 H.264 27-slot loops + real-time viseme lip-sync), a zero-eval mathjs AST parametric whiteboard, dual-loop ItemVerifier problem solving, auditable memory, and FSRS spaced repetition.',
    },
    synergyBadge: {
      zh: '内置 4 位 Google Flow 720p HD 实时口型导师 · 653 项受管媒体资产',
      en: '4 Google Flow 720p HD Lip-Sync Tutors · 653 Managed Media Assets',
    },
    tabs: [
      {
        id: 'flow-tutors',
        label: { zh: 'Flow HD 16 位导师', en: 'Google Flow HD 16 Tutors' },
        headline: {
          zh: '27 槽双 <video> 180ms 零独显切换 + 720p 实时人脸口型合成',
          en: '27-slot dual-<video> 180ms zero-GPU crossfading + 720p real-time viseme synthesis',
        },
        summary: {
          zh: '摒弃高显卡占用且动作僵硬的浏览器 3D 模型，采用 4 位 720p Flow HD 导师（雪川 / 沈砚 / 岚玥 / 初棠）+ 8 位 576p VP9 动态导师 + 4 位 Apache-2.0 13 层轻量木偶，实现全相位丝滑衔接与 150ms 即时鼓励微动作。',
          en: 'Replaces heavy browser 3D rigs with 4 Flow HD 720p tutors (Xuechuan, Shenyan, Lanyue, Chutang), 8 VP9 576p tutors, and 4 Apache-2.0 13-layer puppets delivering smooth phase transitions and 150ms instant micro-reactions on integrated GPUs.',
        },
        bullets: [
          {
            zh: '108 段 720p H.264 闭口循环短片（单段 <= 1.99 MB）+ 实时 <canvas> 音素口型图集',
            en: '108 H.264 720p loops (<= 1.99 MB each) paired with real-time <canvas> viseme mouth atlases',
          },
          {
            zh: '可选 CUDA 本地 Qwen3-TTS 零样本声音克隆与 Ditto-TalkingHead 实时驱动侧车',
            en: 'Optional local CUDA Qwen3-TTS zero-shot voice cloning and Ditto-TalkingHead live sidecars',
          },
          {
            zh: '内置 40 分钟零后端 GitHub Pages 编程与逻辑启蒙互动课堂（含 98 段神经语音）',
            en: 'Ships a 40-minute zero-backend GitHub Pages interactive classroom with 98 neural voice clips',
          },
        ],
        metrics: [
          {
            id: 'cs-crossfade',
            label: { zh: '双视频状态切换延迟', en: 'Dual-Video Crossfade' },
            valueDisplay: '180 ms',
            fillPct: 92,
            unitNote: { zh: '零独显负担首帧解码交接', en: 'Zero-GPU decoded-frame handoff' },
            accent: 'cyan',
          },
          {
            id: 'cs-micro',
            label: { zh: '判题即时微动作响应', en: 'Micro-Reaction Latency' },
            valueDisplay: '150 ms',
            fillPct: 96,
            unitNote: { zh: '点赞 / 鼓掌 / 安抚闭环反馈', en: 'Instant tutor feedback loop' },
            accent: 'gold',
          },
          {
            id: 'cs-assets',
            label: { zh: '受管动态与表情资产', en: 'Managed Avatar Assets' },
            valueDisplay: '653',
            fillPct: 88,
            unitNote: { zh: '16 位内置导师完整媒体清单', en: '16 built-in tutor media packs' },
            accent: 'cyan',
          },
          {
            id: 'cs-loops',
            label: { zh: 'Flow HD 27 槽 H.264 短片', en: 'Flow HD 27-Slot Loops' },
            valueDisplay: '108',
            fillPct: 84,
            unitNote: { zh: 'Google Flow Omni 1.2 Flash 720p', en: 'Google Flow Omni 1.2 Flash 720p' },
            accent: 'gold',
          },
        ],
      },
      {
        id: 'ast-whiteboard',
        label: { zh: '零 eval 参数白板', en: 'Zero-Eval AST Whiteboard' },
        headline: {
          zh: '声明式 <board_param> 语音同步调参与双循环独立核题工坊',
          en: 'Voice-synced <board_param> parametric graphs & dual-loop ItemVerifier workshop',
        },
        summary: {
          zh: '课堂公式与函数图像由 mathjs/number AST 白名单严格求值（零 eval），导师讲解时可实时推动滑块参数，学生也能随时拖拽探索；「问一题」先经 ItemVerifier 双轮独立验算再分步引导，杜绝幻觉剧透。',
          en: 'Whiteboard graphs evaluate strictly inside a zero-eval mathjs/number AST whitelist while syncing sliders with tutor narration; Problem Solver runs dual-loop ItemVerifier math checks before step-by-step hints.',
        },
        bullets: [
          {
            zh: '结构化教材章节树检索 + 1-hop 知识点依赖回源，强隔离 space_id 防止跨课幻觉',
            en: 'Structured textbook tree RAG + 1-hop dependency grounding with strict per-course space_id isolation',
          },
          {
            zh: '「老师记住的你」三层可审计学习记忆：每条记忆点击直达实证回放，支持一键永久忘掉',
            en: 'Auditable 3-tier learning memory with click-to-source verification and permanent one-click forget',
          },
          {
            zh: '11 类白板积木一键收进课程笔记，支持只读 Diff 补易错点、转 FSRS 闪卡与 Anki TSV 导出',
            en: '11 reusable board block types converting directly to FSRS flashcards, Markdown, and Anki TSV',
          },
        ],
        metrics: [
          {
            id: 'cs-eval',
            label: { zh: '白板动态 eval 暴露面', en: 'Dynamic eval() Surface' },
            valueDisplay: '0 eval()',
            fillPct: 100,
            unitNote: { zh: 'mathjs/number 严格 AST 白名单', en: 'Strict mathjs AST whitelist' },
            accent: 'cyan',
          },
          {
            id: 'cs-verifier',
            label: { zh: '解题工坊独立复核轮次', en: 'ItemVerifier Passes' },
            valueDisplay: '2x Loop',
            fillPct: 90,
            unitNote: { zh: '分歧诚实标注且不虚增掌握度', en: 'Honest conflict flagging, no fake mastery' },
            accent: 'gold',
          },
          {
            id: 'cs-blocks',
            label: { zh: '复用积木笔记类型', en: 'Reusable Block Types' },
            valueDisplay: '11 Types',
            fillPct: 82,
            unitNote: { zh: '公式 / 函数图 / 流程图 / 易错点', en: 'KaTeX, parametric plots, Mermaid, tips' },
            accent: 'cyan',
          },
          {
            id: 'cs-demo',
            label: { zh: 'GitHub Pages 交互课堂', en: 'Live Static Classroom' },
            valueDisplay: '40 min',
            fillPct: 86,
            unitNote: { zh: '支持 3 分钟精华速览与 15 站跳转', en: '15 stops + 3-min express tour' },
            accent: 'gold',
          },
        ],
      },
      {
        id: 'local-pwa',
        label: { zh: '零密钥与移动 PWA', en: '0-Key Local-First & PWA' },
        headline: {
          zh: '复用本机订阅免购密钥，127.0.0.1 本地主权与同 Wi-Fi 扫码伴学',
          en: 'Zero-key local subscription reuse, 127.0.0.1 privacy & same-Wi-Fi mobile PWA',
        },
        summary: {
          zh: '直接复用本机已登录的 Antigravity（agy acp）、ChatGPT Codex（codex app-server）或 Ollama，或仅填 1 个大模型 API Key 全包讲课、核题与识图；显式开启局域网模式后手机扫码即享可拖拽 9:16 悬浮导师课堂。',
          en: 'Directly reuses signed-in Antigravity, ChatGPT Codex, or Ollama local engines (or a single API key across 10+ presets). Opt-in LAN mode pairs phones via one-time QR/PIN into a fullscreen PWA with a draggable 9:16 PiP tutor.',
        },
        bullets: [
          {
            zh: '默认严格监听 127.0.0.1:8000，原始语音与实时对话仅驻留内存绝不落盘，常驻 check_no_fakes.py 门禁',
            en: 'Loopback-only 127.0.0.1:8000 default, RAM-only raw audio, and continuous check_no_fakes.py integrity checks',
          },
          {
            zh: '局域网模式强制 RFC1918 私有网段校验 + 256-bit 一次性扫码令牌或 10 分钟单次 6 位 PIN',
            en: 'LAN mode enforces RFC1918 origin guards with 256-bit one-time QR tokens or 10-min single-use 6-digit PINs',
          },
          {
            zh: 'Windows 免安装便携 ZIP 包（v1.0.0）+ Docker Compose 单容器 + 一键课程 ZIP 备份恢复',
            en: 'Ships portable Windows v1.0.0 ZIP, single-container Docker Compose, and ZIP course backup/restore',
          },
        ],
        metrics: [
          {
            id: 'cs-loopback',
            label: { zh: '默认本地隐私边界', en: 'Default Bind Scope' },
            valueDisplay: '127.0.0.1',
            fillPct: 100,
            unitNote: { zh: '本地 SQLite + 加密凭据保险箱', en: 'Local SQLite + encrypted vault' },
            accent: 'cyan',
          },
          {
            id: 'cs-keys',
            label: { zh: '本机订阅起步门槛', en: 'Local Sub Setup' },
            valueDisplay: '0 API Key',
            fillPct: 98,
            unitNote: { zh: 'Antigravity / Codex / Ollama 直连', en: 'Antigravity, Codex, or Ollama' },
            accent: 'gold',
          },
          {
            id: 'cs-qr',
            label: { zh: '手机配对令牌强度', en: 'LAN Pairing Entropy' },
            valueDisplay: '256-bit',
            fillPct: 90,
            unitNote: { zh: '一次性消费 + 防 DNS Rebinding', en: 'Single-use + DNS Rebinding guard' },
            accent: 'cyan',
          },
          {
            id: 'cs-touch',
            label: { zh: '移动端触控热区标准', en: 'Mobile Hit Targets' },
            valueDisplay: '>= 44 px',
            fillPct: 86,
            unitNote: { zh: '360-430px 零水平溢出 + 磁吸小窗', en: 'Zero overflow + magnetic 9:16 PiP' },
            accent: 'gold',
          },
        ],
      },
    ],
    boardPresets: [
      {
        id: 'damped-wave',
        label: { zh: '量子包络波', en: 'Wave Packet' },
        expression: 'f(x) = sin(k * x) * exp(-0.18 * x^2)',
        formulaKind: 'damped-wave',
        paramName: 'k',
        paramRange: [0.6, 4.2],
        paramStep: 0.1,
        defaultValue: 2.2,
        unit: 'rad',
        tutorName: { zh: '雪川 · Flow HD 720p', en: 'Xuechuan · Flow HD 720p' },
        tutorPhase: { zh: '语音联动 <board_param>', en: 'Voice-Synced <board_param>' },
        boardNote: {
          zh: '拖动频率参数 k，白板经 mathjs AST 白名单实时重绘高斯包络波并同步关键节点。',
          en: 'Drag k to evaluate a Gaussian wave packet inside the zero-eval AST whitelist with synchronized markers.',
        },
      },
      {
        id: 'parabola-shift',
        label: { zh: '二次函数曲率', en: 'Quadratic Curvature' },
        expression: 'f(x) = a * (x - 0.5)^2 - 0.75',
        formulaKind: 'parabola-shift',
        paramName: 'a',
        paramRange: [-1.8, 2.4],
        paramStep: 0.1,
        defaultValue: 1.1,
        unit: 'coef',
        tutorName: { zh: '初棠 · Flow HD 720p', en: 'Chutang · Flow HD 720p' },
        tutorPhase: { zh: '分步推导 · 实时高亮', en: 'Step Proof · Live Highlight' },
        boardNote: {
          zh: '调节开口系数 a 观察极值点与零点变化，课堂讲解支持单步回放与收藏进积木笔记。',
          en: 'Sweep curvature coefficient a to inspect vertex stability and root shifts before saving to block notes.',
        },
      },
      {
        id: 'fsrs-retention',
        label: { zh: 'FSRS 记忆留存', en: 'FSRS Retention' },
        expression: 'R(t) = (1 + t / (9 * S))^(-1)',
        formulaKind: 'fsrs-retention',
        paramName: 'S',
        paramRange: [0.8, 6.0],
        paramStep: 0.2,
        defaultValue: 2.6,
        unit: 'days',
        tutorName: { zh: '岚玥 · Flow HD 720p', en: 'Lanyue · Flow HD 720p' },
        tutorPhase: { zh: '科学复习调度 · FSRS', en: 'Spaced Repetition · FSRS' },
        boardNote: {
          zh: '调整记忆稳定性 S（天），动态计算复习留存衰减曲线与下一次最优唤醒节点。',
          en: 'Adjust stability S (days) to preview the FSRS memory retention curve and optimal review window.',
        },
      },
    ],
    factualBoundary: {
      zh: 'Apache-2.0 公开开源仓库（v1.0.0）；GitHub Pages 提供零后端 40 分钟编程与逻辑启蒙互动课堂，Flow HD 短片按 Google AI 条款声明来源且支持本地独立构建。',
      en: 'Public Apache-2.0 repo (v1.0.0); GitHub Pages hosts the zero-backend 40-min AI & logic interactive classroom, while Flow HD clips document Google AI provenance cleanly.',
    },
  },
  {
    id: 'apex-cluster',
    projectId: 'apex-cluster',
    rank: 2,
    tier: 'twin-titan',
    interactiveKind: 'apex-router',
    flowSlotId: 'flagship-apex-cluster',
    posterPath: './media/stills/flagship-apex-cluster.jpg',
    accent: 'gold',
    stars: 331,
    forks: 15,
    license: 'MIT',
    release: 'v1.0.0',
    lastPush: '2026-12-02',
    repoUrl: 'https://github.com/Johnson-Durui/ApexCluster',
    liveUrl: 'https://johnson-durui.github.io/ApexCluster/',
    secondaryLiveUrl: 'https://johnson-durui.github.io/ApexCluster/demo-project/',
    secondaryLiveLabel: {
      zh: '试用交付物 RoomDesk ↗',
      en: 'Try Delivered RoomDesk ↗',
    },
    languages: [
      { name: 'TypeScript', sharePct: 83.2, color: '#D97706' },
      { name: 'HTML / JS / CSS', sharePct: 14.5, color: '#0284C7' },
      { name: 'C# / Python / Shell', sharePct: 2.3, color: '#64748B' },
    ],
    rankTag: {
      zh: 'NO.02 · 331 ★ 爆发增长 · 6 大厂商多 AGENT 集群',
      en: 'NO.02 · 331 ★ VIRAL SURGE · 6-LAB MULTI-AGENT CLUSTER',
    },
    title: {
      zh: 'ApexCluster · 多智能体工程集群',
      en: 'ApexCluster · Multi-Agent Engineering Cluster',
    },
    headline: {
      zh: '程序掌权、跨六大厂商三权分立的生产级软件工程工作台',
      en: 'Code-governed, 6-lab separation-of-powers multi-agent engineering workbench',
    },
    summary: {
      zh: '核心铁律「模型文本无权推进流水线」：以 W4 -> W1 严格加权委派编排 Anthropic、OpenAI、Google、xAI、DeepSeek、Meta 六大生态与最高 4x64 并发算力池；关卡 A 直出冻结契约与原型，关卡 B 在 sha256 锁定不可变 Docker 沙箱完成异厂编码、互审与独立验收。上线 5 天 0 -> 184 ★（单小时峰值 +28 ★），18 天达 331 ★。',
      en: 'Built on one strict rule: model prose has zero authority to advance the pipeline. Orchestrates Anthropic, OpenAI, Google, xAI, DeepSeek, and Meta under W4 -> W1 weighted delegation and up to 4x64 workers: Gate A freezes specs & prototypes, Gate B runs cross-vendor coding, review, and acceptance inside sha256-pinned Docker sandboxes. Surged 0 -> 184 ★ in 5 days (+28 ★/hr peak) to 331 ★ in 18 days.',
    },
    synergyBadge: {
      zh: '首周 5 天 0 -> 184 ★ · 峰值 +28 ★/h · 18 天 331 ★',
      en: '0 -> 184 ★ in 5 Days · +28 ★/hr Peak · 331 ★ in 18 Days',
    },
    peakVelocityLabel: {
      zh: '首颗星后 5 天 0 -> 184 ★（峰值 +28 ★/h），18 天累计 331 ★',
      en: '0 -> 184 ★ in 5 days (+28 ★/hr peak), reaching 331 ★ in 18 days',
    },
    velocityCurve: [
      {
        dayLabel: { zh: 'D0 发布', en: 'Day 0' },
        dayIndex: 0,
        stars: 0,
        verifiedMilestone: true,
        annotation: { zh: 'v1.0.0 开源上线', en: 'v1.0.0 Launch' },
      },
      {
        dayLabel: { zh: 'D2 爆发', en: 'Day 2' },
        dayIndex: 2,
        stars: 68,
        verifiedMilestone: false,
        annotation: { zh: '峰值 +28 ★/h', en: '+28 ★/hr peak' },
      },
      {
        dayLabel: { zh: 'D5 里程碑', en: 'Day 5' },
        dayIndex: 5,
        stars: 184,
        verifiedMilestone: true,
        annotation: { zh: 'README 实测 184 ★', en: 'Verified 184 ★' },
      },
      {
        dayLabel: { zh: 'D10 增长', en: 'Day 10' },
        dayIndex: 10,
        stars: 256,
        verifiedMilestone: false,
        annotation: { zh: 'Command Deck 在线演示', en: 'Live Command Deck' },
      },
      {
        dayLabel: { zh: 'D18 实时', en: 'Day 18' },
        dayIndex: 18,
        stars: 331,
        verifiedMilestone: true,
        annotation: { zh: '2026-12-07 实时 331 ★', en: 'Live 331 ★ Verified' },
      },
    ],
    gateChecklist: [
      {
        zh: 'Gate A 架构冻结：产出 PRD.md + ARCHITECTURE.md + DEV_GUIDE.md + demo/ 原型 + CONTRACT.json（PM 可独立签收）',
        en: 'Gate A Freeze: emits PRD.md, ARCHITECTURE.md, DEV_GUIDE.md, interactive demo/, and CONTRACT.json (PM-ready)',
      },
      {
        zh: '异厂实现与互审：Sol (OpenAI) 主区写入 <-> Opus (Anthropic) 隔离候选副本实现与跨家族交叉评审',
        en: 'Cross-Vendor Checks: Sol (OpenAI) writes main workspace <-> Opus (Anthropic) isolated candidate & cross-review',
      },
      {
        zh: '不可变沙箱实证：结构化 argv 在 sha256 锁定无网非 root Docker 容器执行测试，拒绝自述通过',
        en: 'Immutable Sandbox Proof: structured argv tests run in sha256-pinned offline non-root Docker containers',
      },
      {
        zh: 'Gate B 独立验收：Astra 在冻结副本上独立验收，源码采纳后生成加密 TRACE 与产物 SHA-256 证据链',
        en: 'Gate B Acceptance: Astra verifies frozen snapshot independently, emitting cryptographic TRACE & SHA-256 hashes',
      },
    ],
    routerPresets: [
      {
        id: 'ui-design',
        label: { zh: 'UI 与视觉设计', en: 'UI Design Craft' },
        promptSample: {
          zh: '设计高对比暗色产品落地页与交互式演示原型，同步输出视觉规范',
          en: 'Design a high-contrast dark product landing page and interactive prototype with spec tokens',
        },
        routeBadge: 'AUTO -> claudedesign + Design Skills',
        gateFlow: [
          { zh: '场景路由识别设计任务', en: 'Scene Router detects UI/Visual task' },
          { zh: 'Fable (W4) 澄清并挂载设计 Skills', en: 'Fable (W4) clarifies & mounts design skills' },
          { zh: 'Carbon (W2) 发散方案 + Sol (W2) 构建 demo/', en: 'Carbon (W2) ideates + Sol (W2) builds demo/' },
          { zh: 'Gate A 冻结原型与视觉契约', en: 'Gate A freezes prototype & design contract' },
        ],
        seats: [
          {
            seat: 'claude · Fable',
            weight: 'W4',
            model: 'claude-fable-5-2',
            vendor: 'Anthropic',
            role: { zh: '主控澄清与任务拆解', en: 'Lead clarification & orchestration' },
            active: true,
          },
          {
            seat: 'opus · Design',
            weight: 'W3',
            model: 'claudedesign (opus-5-5)',
            vendor: 'Anthropic',
            role: { zh: '美术构图与视觉评审', en: 'Visual direction & craft review' },
            active: true,
          },
          {
            seat: 'carbon · Ideator',
            weight: 'W2',
            model: 'gemini-4-carbon',
            vendor: 'Google',
            role: { zh: '多维方案发散与盲区检查', en: 'Multi-angle layout ideation' },
            active: true,
          },
          {
            seat: 'sol · Builder',
            weight: 'W2',
            model: 'gpt-6.2-sol',
            vendor: 'OpenAI',
            role: { zh: '主区代码实现与原型构建', en: 'Main workspace builder & demo/' },
            active: true,
          },
          {
            seat: 'astra · Acceptance',
            weight: 'W3',
            model: 'gpt-6.2-astra',
            vendor: 'OpenAI',
            role: { zh: '按需开启跨家族验收', en: 'Optional cross-family acceptance' },
            active: false,
          },
        ],
        workerPool: 'grok-4.7 / gemini-4-hydrogen (up to 64x)',
        verificationNote: {
          zh: '自动挂载前端 / 视觉海报 / 幻灯片开源 Skills，预览路由结果后再启动。',
          en: 'Auto-attaches open UI, poster, and slide skills with pre-flight route preview.',
        },
      },
      {
        id: 'academic-research',
        label: { zh: '学术论文与科研', en: 'Academic Deep Research' },
        promptSample: {
          zh: '完成跨模型文献综述、实验统计核验与顶会 LaTeX 论文结构评审',
          en: 'Run cross-lab literature synthesis, statistical checks, and peer review in LaTeX format',
        },
        routeBadge: 'AUTO -> astra6.2max + claude science',
        gateFlow: [
          { zh: '场景路由激活跨厂商科研双核', en: 'Scene Router activates dual-lab science pair' },
          { zh: 'Hydrogen (W1) 长上下文文献提取', en: 'Hydrogen (W1) long-context source extraction' },
          { zh: 'Astra (W3) <-> Opus (W3) 独立同行评审', en: 'Astra (W3) <-> Opus (W3) independent peer review' },
          { zh: '输出带引用溯源的科研报告与 LaTeX 模板', en: 'Delivers cited report & LaTeX manuscript' },
        ],
        seats: [
          {
            seat: 'claude · Fable',
            weight: 'W4',
            model: 'claude-fable-5-2',
            vendor: 'Anthropic',
            role: { zh: '研究目标边界与结构编排', en: 'Research scope & synthesis lead' },
            active: true,
          },
          {
            seat: 'astra · Science',
            weight: 'W3',
            model: 'gpt-6.2-astra (max)',
            vendor: 'OpenAI',
            role: { zh: '形式化推演与统计检验', en: 'Formal verification & statistics' },
            active: true,
          },
          {
            seat: 'opus · Science',
            weight: 'W3',
            model: 'claude-opus-5-5',
            vendor: 'Anthropic',
            role: { zh: '跨家族同行评议与反例排查', en: 'Cross-vendor peer review & audit' },
            active: true,
          },
          {
            seat: 'carbon · Ideator',
            weight: 'W2',
            model: 'gemini-4-carbon',
            vendor: 'Google',
            role: { zh: '跨学科视角与对照实验假设', en: 'Alternative hypotheses & ablations' },
            active: true,
          },
          {
            seat: 'sol · Builder',
            weight: 'W2',
            model: 'gpt-6.2-sol',
            vendor: 'OpenAI',
            role: { zh: '实验复现脚本与图表生成', en: 'Repro scripts & figure build' },
            active: false,
          },
        ],
        workerPool: 'gemini-4-hydrogen (64x) + deepseek-v4-pro (64x)',
        verificationNote: {
          zh: '自动激活文献综述、同行评审、统计分析与 LaTeX 顶会模板 Skills，双厂商独立复核。',
          en: 'Activates literature review, peer review, statistics, and LaTeX skills with dual-lab cross-check.',
        },
      },
      {
        id: 'fullstack-delivery',
        label: { zh: '全栈双关工程交付', en: 'Full-Stack Delivery' },
        promptSample: {
          zh: '端到端交付带冲突检测、iCal 导出与 30 个自动化测试的 RoomDesk 预约应用',
          en: 'Deliver RoomDesk booking app end-to-end with conflict detection, iCal export, and 30 tests',
        },
        routeBadge: 'FLAGSHIP -> 5 Seats + 4x64 Pool + Gate A/B',
        gateFlow: [
          { zh: 'Gate A 冻结 PRD、架构 DAG 与 CONTRACT.json', en: 'Gate A freezes PRD, milestone DAG & CONTRACT.json' },
          { zh: 'Sol 主区编码 <-> Opus 隔离候选并发实现', en: 'Sol main write <-> Opus isolated candidate build' },
          { zh: '4x64 Worker 池并发执行测试与模块拆分', en: '4x64 worker pool executes bounded sub-tasks' },
          { zh: 'Gate B Docker sha256 沙箱验收 + TRACE', en: 'Gate B sha256 Docker acceptance + TRACE' },
        ],
        seats: [
          {
            seat: 'claude · Fable',
            weight: 'W4',
            model: 'claude-fable-5-2',
            vendor: 'Anthropic',
            role: { zh: '唯一用户入口与全局共识维护', en: 'Sole user lead & consensus keeper' },
            active: true,
          },
          {
            seat: 'astra · Verifier',
            weight: 'W3',
            model: 'gpt-6.2-astra',
            vendor: 'OpenAI',
            role: { zh: '架构风险审查与跨家族独立验收', en: 'Architecture audit & independent acceptance' },
            active: true,
          },
          {
            seat: 'opus · CrossRef',
            weight: 'W3',
            model: 'claude-opus-5-5',
            vendor: 'Anthropic',
            role: { zh: '隔离副本实现与跨厂代码互审', en: 'Isolated candidate & cross-lab review' },
            active: true,
          },
          {
            seat: 'carbon · Ideator',
            weight: 'W2',
            model: 'gemini-4-carbon',
            vendor: 'Google',
            role: { zh: '方案发散与边界盲区识别', en: 'Architecture divergence & blindspots' },
            active: true,
          },
          {
            seat: 'sol · Builder',
            weight: 'W2',
            model: 'gpt-6.2-sol',
            vendor: 'OpenAI',
            role: { zh: '主工作区唯一写者与集成发布', en: 'Sole main workspace writer & integrator' },
            active: true,
          },
        ],
        workerPool: '4x64 = 256 slots (grok / hydrogen / deepseek / mini)',
        verificationNote: {
          zh: '在线演示实际运行真实 React 19 Command Deck，完整呈现 RoomDesk（30 个自动化测试）交付轨迹。',
          en: 'Live GitHub Pages demo runs the authentic React 19 Command Deck delivering RoomDesk with 30 tests.',
        },
      },
    ],
    tabs: [
      {
        id: 'separation-of-powers',
        label: { zh: '六大厂商三权分立', en: '6-Lab Separation of Powers' },
        headline: {
          zh: '程序掌权状态机 + W4 -> W1 严格加权委派 + 256 并发算力池',
          en: 'Code-governed state machine + W4 -> W1 delegation + 256-worker compute pool',
        },
        summary: {
          zh: '权限严格绑定在席位与阶段而非模型名称：任何 Agent 只能向权重严格更低的目标派单，强制代码作者与代码评审分属不同模型家族，从制度上杜绝同源放水与自说自话。',
          en: 'Permissions bind strictly to seat and stage rather than model name. Agents can only delegate strictly downward (W4 -> W1), while authors and reviewers are forced across different lab families.',
        },
        bullets: [
          {
            zh: '5 大旗舰决策/工程席位（Fable / Astra / Opus / Carbon / Sol）配 4 大 64 并发 Worker 池',
            en: '5 flagship decision & engineering seats paired with 4 specialized 64-concurrency worker pools',
          },
          {
            zh: '精确模型注册表（config/models.registry.json）零推理核验，缺失即显式阻断绝不静默降级',
            en: 'Strict model registry with zero-inference verification; missing models block explicitly with zero silent fallback',
          },
          {
            zh: '先预留后核算的预算硬护栏（budget.maxUsd / maxTokens）与无损上下文窗口轮换交接',
            en: 'Pre-reserved budget hard caps (maxUsd / maxTokens) plus lossless context window rotation',
          },
        ],
        metrics: [
          {
            id: 'ac-labs',
            label: { zh: '原生编排前沿厂商', en: 'Orchestrated Frontier Labs' },
            valueDisplay: '6 Labs',
            fillPct: 100,
            unitNote: { zh: 'Anthropic / OpenAI / Google / xAI / DeepSeek / Meta', en: 'Anthropic, OpenAI, Google, xAI, DeepSeek, Meta' },
            accent: 'gold',
          },
          {
            id: 'ac-workers',
            label: { zh: '高并发 Worker 算力上限', en: 'Max Worker Concurrency' },
            valueDisplay: '256 (4x64)',
            fillPct: 96,
            unitNote: { zh: 'grok / hydrogen / deepseek / mini', en: 'grok, hydrogen, deepseek, mini pools' },
            accent: 'cyan',
          },
          {
            id: 'ac-weight',
            label: { zh: '单向防倒挂委派层级', en: 'Weighted Delegation Tiers' },
            valueDisplay: 'W4 -> W1',
            fillPct: 90,
            unitNote: { zh: '席位权限由代码强校验', en: 'Code-enforced seat authority' },
            accent: 'gold',
          },
          {
            id: 'ac-downgrade',
            label: { zh: '静默模型降级容忍度', en: 'Silent Model Downgrades' },
            valueDisplay: '0 Allowed',
            fillPct: 100,
            unitNote: { zh: '缺席明确标注并走单厂或自定义编队', en: 'Explicit status, zero silent swaps' },
            accent: 'cyan',
          },
        ],
      },
      {
        id: 'gate-sandbox',
        label: { zh: 'Gate A/B 与 Docker 沙箱', en: 'Gate A -> B Docker Sandbox' },
        headline: {
          zh: '双关契约门控 + sha256 不可变无网容器 + 加密 TRACE 证据链',
          en: 'Two-gate contract checkpoints + sha256 immutable sandbox + cryptographic TRACE',
        },
        summary: {
          zh: '关卡 A 面向产品经理直出冻结 PRD、架构文档与可点击 demo/ 原型；确认进入实现层后，所有命令均以结构化 argv 跑在钉死 sha256 摘要的无网非 root Docker 容器中，采纳后签发加密 TRACE。',
          en: 'Gate A emits PM-ready PRDs, architecture blueprints, and clickable demo/ prototypes. Gate B runs structured argv commands inside sha256-pinned offline non-root Docker containers and seals accepted builds with cryptographic TRACE.',
        },
        bullets: [
          {
            zh: '支持 Docker 不可变容器、WSL2 bwrap 与 Windows MXC 隔离执行，宿主密钥零透传',
            en: 'Supports immutable Docker, WSL2 bwrap, and Windows MXC isolation with zero host secret passthrough',
          },
          {
            zh: '在线演示内置真实 RoomDesk 会议室预约交付物（30 个自动化测试可查验）',
            en: 'Live demo ships the delivered RoomDesk room-booking app verified by 30 automated tests',
          },
          {
            zh: '全套离线零费用演练命令（npm run demo:offline）可验证完整容器沙箱链路',
            en: 'Zero-cost offline rehearsal (npm run demo:offline) verifies the full Docker sandbox pipeline locally',
          },
        ],
        metrics: [
          {
            id: 'ac-gates',
            label: { zh: '人工签收与契约关卡', en: 'Formal Contract Gates' },
            valueDisplay: 'Gate A + B',
            fillPct: 95,
            unitNote: { zh: 'PRD/原型冻结 + 独立验收交付', en: 'Spec freeze + sandbox acceptance' },
            accent: 'gold',
          },
          {
            id: 'ac-docker',
            label: { zh: '执行沙箱镜像完整性', en: 'Sandbox Pinning' },
            valueDisplay: 'sha256:',
            fillPct: 100,
            unitNote: { zh: '无网非 root 不可变容器执行', en: 'Offline non-root immutable container' },
            accent: 'cyan',
          },
          {
            id: 'ac-tests',
            label: { zh: '演示交付 RoomDesk 测试', en: 'RoomDesk Auto Tests' },
            valueDisplay: '30 Tests',
            fillPct: 88,
            unitNote: { zh: '冲突检测 + iCal 导出完整验收', en: 'Conflict check + iCal verified' },
            accent: 'gold',
          },
          {
            id: 'ac-trace',
            label: { zh: '源码采纳后溯源证明', en: 'Post-Accept Provenance' },
            valueDisplay: 'TRACE',
            fillPct: 92,
            unitNote: { zh: 'CONTRACT.json + SHA-256 产物哈希', en: 'CONTRACT.json + SHA-256 digests' },
            accent: 'cyan',
          },
        ],
      },
      {
        id: 'sub-skills',
        label: { zh: '本地订阅复用与 14 项技能', en: '0-API-Key Sub Reuse & 14 Skills' },
        headline: {
          zh: '剥离 *_API_KEY 原生复用本机订阅 · 缺模型自由配队 · 14 项开源 Skills',
          en: 'Native local CLI subscription reuse, graceful partial-model teams & 14 open skills',
        },
        summary: {
          zh: '子进程启动前自动剥离全部 *_API_KEY 环境变量，开箱复用本机 Claude Code 与 Codex CLI 订阅；哪怕只有 1 家模型也能通过 FrozenChatTeam 与 single-provider 跑通完整架构层，并内置 5 大日常智能加速器和 14 项 agentskills.io 技能。',
          en: 'Strips *_API_KEY env vars before spawning child CLIs to natively reuse local Claude Code and Codex subscriptions. Runs even with a single provider via FrozenChatTeam, backed by 5 everyday accelerators and 14 open agentskills.io skills.',
        },
        bullets: [
          {
            zh: '自动场景路由（claudedesign / astra6.2max + claude science）+ Fabel 快速 DAG 编排',
            en: 'Auto scene routing (claudedesign / astra6.2max + claude science) plus Fabel fast DAG planning',
          },
          {
            zh: '一键部署本地回环 @GrokBot（18782）与 @Muse（18783）直连对话，无 Docker 自动回退零依赖 Node',
            en: 'One-click loopback @GrokBot (18782) & @Muse (18783) deployment with zero-dep Node fallback',
          },
          {
            zh: '小模型守卫自动去重相似问题并直答寒暄，避免误触发重型多 Agent 算力消耗',
            en: 'Small-model guard deduplicates repeated prompts and short-circuits chitchat to protect budget',
          },
        ],
        metrics: [
          {
            id: 'ac-skills',
            label: { zh: '内置开源 agentskills.io', en: 'Built-in Open Skills' },
            valueDisplay: '14 Skills',
            fillPct: 94,
            unitNote: { zh: 'MIT / Apache-2.0 实核设计科研技能', en: 'Audited design, paper & ops skills' },
            accent: 'gold',
          },
          {
            id: 'ac-roster',
            label: { zh: '自定义冻结协作编队', en: 'FrozenChatTeam Size' },
            valueDisplay: '1 - 16',
            fillPct: 88,
            unitNote: { zh: '自由指定主 Agent 与读写验收权', en: 'Custom lead, writers & reviewers' },
            accent: 'cyan',
          },
          {
            id: 'ac-sub',
            label: { zh: '双模型评审 API 成本', en: 'Local CLI Review Keys' },
            valueDisplay: '0 Extra Key',
            fillPct: 100,
            unitNote: { zh: '自动剥离 *_API_KEY 走本机订阅', en: 'Strips *_API_KEY for local subs' },
            accent: 'gold',
          },
          {
            id: 'ac-accel',
            label: { zh: '内置智能加速子系统', en: 'Built-in Accelerators' },
            valueDisplay: '5 Modules',
            fillPct: 86,
            unitNote: { zh: '路由 / Fabel / Bot / 守卫 / Skills', en: 'Router, Fabel, Bots, Guard, Skills' },
            accent: 'cyan',
          },
        ],
      },
    ],
    factualBoundary: {
      zh: 'MIT 公开开源仓库（v1.0.0）；Star 增长数据源于仓库实测曲线（首周 5 天 0 -> 184 ★，单小时峰值 +28 ★）与 2026-12-07 公开 API 实测 331 ★（D2/D10 为曲线中间参考点）；在线演示基于确定性预设轨迹运行真实 React 19 前端。',
      en: 'Public MIT repo (v1.0.0); verified anchor counts reflect README surge records (0 -> 184 ★ in 5 days, +28 ★/hr peak) and live 2026-12-07 GitHub API (331 ★; Day 2/10 are curve waypoints); live demo replays deterministic trajectories on the real React 19 UI.',
    },
  },
  {
    id: 'law-exam-atlas',
    projectId: 'law-exam-atlas',
    rank: 3,
    tier: 'featured-live',
    interactiveKind: 'law-search',
    flowSlotId: 'flagship-law-atlas',
    posterPath: './media/knowledge-holo-stage.jpg',
    accent: 'cyan',
    stars: 2,
    forks: 0,
    license: 'Custom',
    lastPush: '2026-11-18',
    repoUrl: 'https://github.com/Johnson-Durui/law-exam-atlas',
    liveUrl: 'https://johnson-durui.github.io/law-exam-atlas/',
    secondaryLiveUrl: 'https://johnson-durui.github.io/law-exam-atlas/study/',
    secondaryLiveLabel: {
      zh: '打开冲刺工作台 ↗',
      en: 'Open Study Workbench ↗',
    },
    languages: [
      { name: 'JavaScript', sharePct: 65.2, color: '#0284C7' },
      { name: 'Python', sharePct: 31.2, color: '#D97706' },
      { name: 'HTML', sharePct: 3.6, color: '#64748B' },
    ],
    rankTag: {
      zh: 'NO.03 · 2 ★ 在线交互图谱 · 零依赖离线优先',
      en: 'NO.03 · 2 ★ LIVE GRAPH WORKBENCH · ZERO-DEPENDENCY',
    },
    title: {
      zh: '法硕关系网 · Law Exam Atlas',
      en: 'Law Exam Atlas · Legal Knowledge Graph',
    },
    headline: {
      zh: '零外部依赖、支持 file:// 直开的 1,579 题与 6,025 边交互知识图谱',
      en: 'Zero-dependency, offline file:// knowledge graph linking 1,579 questions & 6,025 edges',
    },
    summary: {
      zh: '不依赖任何第三方前端框架或服务端，以自研 HTML5 Canvas 密集图引擎、矢量 SVG 导出与单文件 HTML 打包器串联 1,579 道历年真题、80 个核心考点、6,025 条可追溯边、五科 27 阶审题逻辑路线与 20 个 2027 备考假设子图。',
      en: 'Built without external runtime frameworks or servers: custom HTML5 Canvas dense-graph rendering, vector SVG export, and single-file HTML packaging link 1,579 past exam questions, 80 core topics, 6,025 traceable edges, 5 subject reasoning routes (27 stages), and 20 forecast study subgraphs.',
    },
    graphStats: {
      questions: 1579,
      topics: 80,
      edges: 6025,
      routes: 5,
      stages: 27,
      subgraphs: 20,
    },
    lawQueryPresets: [
      {
        id: 'zhengfang',
        query: '正防',
        matchedTitle: { zh: '正当防卫 · 刑法高频核心考点', en: 'Justifiable Defense · Criminal Law Core Topic' },
        matchMode: { zh: '缩写子序列秒跳 (Ctrl+K)', en: 'Abbreviation Subsequence (Ctrl+K)' },
        subject: { zh: '刑法学', en: 'Criminal Law' },
        reasoningPath: {
          zh: '不法侵害现实性 -> 防卫意图 -> 时间/对象条件 -> 限度判断',
          en: 'Unlawful act -> Defensive intent -> Timing/Target -> Proportionality',
        },
        deepLinkUrl: 'https://johnson-durui.github.io/law-exam-atlas/',
      },
      {
        id: 'biaodai',
        query: '表代',
        matchedTitle: { zh: '代理制度与表见代理 · 民法高频链路', en: 'Agency & Apparent Agency · Civil Law Chain' },
        matchMode: { zh: '缩写子序列秒跳 (Ctrl+K)', en: 'Abbreviation Subsequence (Ctrl+K)' },
        subject: { zh: '民法学', en: 'Civil Law' },
        reasoningPath: {
          zh: '无权代理确认 -> 权利外观要件 -> 本人可归责性 -> 相对人善意无过失',
          en: 'Unauthorized act -> Appearance of authority -> Attributability -> Bona fide third party',
        },
        deepLinkUrl: 'https://johnson-durui.github.io/law-exam-atlas/',
      },
      {
        id: 'forecast-cr-01',
        query: 'forecast-cr-01',
        matchedTitle: { zh: '2027 刑法备考假设子图 #01（深链直达）', en: '2027 Criminal Law Study Subgraph #01 (Deep Link)' },
        matchMode: { zh: '代码直达深链 (#forecast-cr-01)', en: 'Direct Code Deep-Link (#forecast-cr-01)' },
        subject: { zh: '刑法学 · 2027 考向假设', en: 'Criminal Law · 2027 Hypothesis' },
        reasoningPath: {
          zh: '情景分类 -> 关联核心考点 -> 原创自查拟题 -> 历年真题线索溯源',
          en: 'Scenario -> Linked Core Topics -> Original Drill -> Historical Question Clues',
        },
        deepLinkUrl: 'https://johnson-durui.github.io/law-exam-atlas/#forecast-cr-01',
      },
    ],
    tabs: [
      {
        id: 'canvas-svg',
        label: { zh: '原生 Canvas/SVG 图谱', en: 'Zero-Dep Canvas/SVG' },
        headline: {
          zh: '6,025 条可追溯关系边 · 全景 / 三栏工作台 / 题库三视图联动',
          en: '6,025 traceable graph edges across Panorama, 3-Pane Workbench, and Question Bank views',
        },
        summary: {
          zh: '纯 Vanilla JS 自研密集图与逻辑路线渲染器，支持滚轮缩放、方向键平移、`N`/`E` 节点与边巡航，并一键导出高清矢量 SVG。',
          en: 'Custom zero-dependency Vanilla JS renderer supporting zoom/pan, keyboard node/edge traversal (N/E), and crisp vector SVG export.',
        },
        bullets: [
          {
            zh: 'Python ETL 语料构建流水线 + scripts/validate_data.py 完整性校验 + 8 套零依赖 Node 测试',
            en: 'Python ETL corpus builder + validate_data.py integrity gate + 8 zero-dep Node test suites',
          },
          {
            zh: '透明披露提取口径：1,579 题中 1,035 题自动提取、544 题显式标为提取待核对',
            en: 'Transparent provenance: 1,035 auto-extracted and 544 explicitly flagged pending verification',
          },
        ],
        metrics: [
          {
            id: 'la-edges',
            label: { zh: '可追溯图谱关系边', en: 'Traceable Graph Edges' },
            valueDisplay: '6,025',
            fillPct: 96,
            unitNote: { zh: '串联 1,579 题与 80 个核心考点', en: 'Linking 1,579 items & 80 topics' },
            accent: 'cyan',
          },
          {
            id: 'la-routes',
            label: { zh: '五科审题判断步骤', en: 'Reasoning Route Stages' },
            valueDisplay: '5 / 27',
            fillPct: 86,
            unitNote: { zh: '刑法/民法/法理/宪法/法制史', en: '5 core legal subjects, 27 stages' },
            accent: 'gold',
          },
        ],
      },
      {
        id: 'offline-first',
        label: { zh: '离线直开与快搜', en: 'Offline file:// & Ctrl+K' },
        headline: {
          zh: 'JSON/JS 双载荷支持 file:// 直开 + 毫秒级缩写子序列检索',
          en: 'Dual JSON/JS payloads for file:// offline use + millisecond Ctrl+K subsequence search',
        },
        summary: {
          zh: '通过 package_graph.py 可打包内嵌全量数据的离线单文件 HTML/ZIP；本地复盘收藏支持 JSON 导出导入，并兼容无 localStorage 严格环境的内存降级。',
          en: 'package_graph.py bundles a self-contained single-file HTML/ZIP; local study bookmarks export/import via JSON with automatic memory fallback when localStorage is blocked.',
        },
        bullets: [
          {
            zh: '支持题号代码（cr04、forecast-cr-01）、关键词（善意取得）与缩写子序列（正防、表代）秒跳',
            en: 'Supports code IDs (cr04, forecast-cr-01), keywords, and Chinese abbreviation subsequences',
          },
          {
            zh: '配套独立 /study/ 冲刺工作台子应用与 #forecast-cr-01 独立深链分享',
            en: 'Includes dedicated /study/ sprint workbench and shareable deep-link hashes',
          },
        ],
        metrics: [
          {
            id: 'la-deps',
            label: { zh: '前端第三方运行时依赖', en: 'Runtime Dependencies' },
            valueDisplay: '0 Deps',
            fillPct: 100,
            unitNote: { zh: '双击 index.html 即刻离线运行', en: 'Double-click index.html offline' },
            accent: 'cyan',
          },
          {
            id: 'la-subgraphs',
            label: { zh: '2027 结构化备考子图', en: '2027 Study Subgraphs' },
            valueDisplay: '20',
            fillPct: 82,
            unitNote: { zh: '常规轮换 / 补充覆盖 / 情境迁移', en: 'Structured hypotheses, non-guarantee' },
            accent: 'gold',
          },
        ],
      },
    ],
    factualBoundary: {
      zh: '公开仓库并提供 GitHub Pages 在线体验；2027 考向分支透明界定为结构化备考复习假设，非押题承诺，原卷著作权归原权利人所有。',
      en: 'Public repo live on GitHub Pages; 2027 forecast branches are framed transparently as structured study hypotheses with zero exam-prediction guarantees.',
    },
  },
];

export const HERO_FLAGSHIP_RIBBON: HeroFlagshipRibbon = {
  totalStars: GITHUB_PROFILE_STATS.totalStars,
  totalForks: GITHUB_PROFILE_STATS.totalForks,
  originalRepoCount: GITHUB_PROFILE_STATS.totalPublicOriginalRepos,
  flagshipStarSharePct: GITHUB_PROFILE_STATS.twinFlagshipSharePct,
  liveDemoCount: GITHUB_PROFILE_STATS.liveInteractiveDemos,
  verifiedDate: GITHUB_PROFILE_STATS.verifiedDate,
  summary: {
    zh: '公开原创仓库累计 1,287 ★ · 126 Forks（双旗舰占 99.8% 社区关注度）',
    en: '1,287 ★ · 126 Forks across 8 public original repos (99.8% concentrated in twin flagships)',
  },
  items: [
    {
      id: 'ribbon-companion-space',
      projectId: 'companion-space',
      title: { zh: 'Companion-Space', en: 'Companion-Space' },
      stars: 954,
      forks: 111,
      badge: { zh: 'NO.01 · Flow HD 导师', en: 'NO.01 · Flow HD Tutor' },
      highlight: { zh: '954 ★ · 111 Forks · 40 分钟在线课堂', en: '954 ★ · 111 Forks · Live 40-Min Classroom' },
      repoUrl: 'https://github.com/Johnson-Durui/Companion-Space',
      liveUrl: 'https://johnson-durui.github.io/Companion-Space/',
      anchorHref: '#flagships',
      flowSlotId: 'flagship-companion-space',
      accent: 'cyan',
    },
    {
      id: 'ribbon-apex-cluster',
      projectId: 'apex-cluster',
      title: { zh: 'ApexCluster', en: 'ApexCluster' },
      stars: 331,
      forks: 15,
      badge: { zh: 'NO.02 · 5天 0->184★', en: 'NO.02 · 0->184★ in 5d' },
      highlight: { zh: '331 ★ · 6 厂商三权分立集群', en: '331 ★ · 6-Lab Multi-Agent Cluster' },
      repoUrl: 'https://github.com/Johnson-Durui/ApexCluster',
      liveUrl: 'https://johnson-durui.github.io/ApexCluster/',
      anchorHref: '#flagships',
      flowSlotId: 'flagship-apex-cluster',
      accent: 'gold',
    },
    {
      id: 'ribbon-law-exam-atlas',
      projectId: 'law-exam-atlas',
      title: { zh: 'law-exam-atlas', en: 'law-exam-atlas' },
      stars: 2,
      forks: 0,
      badge: { zh: 'NO.03 · 零依赖图谱', en: 'NO.03 · 0-Dep Graph' },
      highlight: { zh: '2 ★ · 1,579 题 / 6,025 边在线图谱', en: '2 ★ · 1,579 Items / 6,025 Edges Live' },
      repoUrl: 'https://github.com/Johnson-Durui/law-exam-atlas',
      liveUrl: 'https://johnson-durui.github.io/law-exam-atlas/',
      anchorHref: '#flagships',
      flowSlotId: 'flagship-law-atlas',
      accent: 'cyan',
    },
  ],
};

export const SEED_PROJECTS: CatalogProjectItem[] = [
  {
    id: 'companion-space',
    slug: 'companion-space',
    category: 'knowledge-systems',
    status: 'verified-public',
    featured: true,
    stageMode: 'interferometry',
    flowSlotId: 'flagship-companion-space',
    stars: 954,
    forks: 111,
    license: 'Apache-2.0',
    release: 'v1.0.0',
    lastPush: '2026-12-05',
    primaryLanguage: 'Python',
    languages: [
      { name: 'Python', sharePct: 53.5, color: '#0284C7' },
      { name: 'TypeScript', sharePct: 39.7, color: '#D97706' },
      { name: 'Other', sharePct: 6.8, color: '#64748B' },
    ],
    updatedYear: 2026,
    repoUrl: 'https://github.com/Johnson-Durui/Companion-Space',
    liveUrl: 'https://johnson-durui.github.io/Companion-Space/',
    mediaPath: './media/stills/flagship-companion-space.jpg',
    title: {
      zh: 'Companion Space · 伴学空间（本地优先 1v1 动态 AI 导师）',
      en: 'Companion Space · Local-First 1v1 Interactive AI Tutor',
    },
    subtitle: {
      zh: '954 ★ · 111 Forks · 16 位动态导师（4 位 Flow HD 720p）· AST 参数白板 · 40 分钟在线课堂',
      en: '954 ★ · 111 Forks · 16 Dynamic Tutors (4 Flow HD 720p), AST Whiteboard & Live 40-Min Demo',
    },
    summary: {
      zh: '只需 1 个 API Key 或复用本机订阅（Antigravity / Codex / Ollama）即可运行的本地优先 1v1 视频通话式 AI 导师，集成 16 位动态导师（含 4 位 Google Flow 720p 实时口型导师）、AST 安全参数化函数白板、双循环独立验算解题工坊、可溯源学习记忆与 FSRS 科学复习闭环。',
      en: 'Privacy-first (127.0.0.1) 1v1 video-call AI tutoring studio powered by 1 API key or zero-key local subscriptions, combining 16 animated tutors (4 Google Flow HD 720p real-time viseme lip-sync), an AST-whitelisted parametric whiteboard, verified problem solving, auditable memory, and FSRS spaced repetition.',
    },
    architectureHighlight: {
      zh: '采用双 <video> 180ms 零独显负担状态切换与 <canvas> 实时音素口型贴图，白板基于 mathjs/number AST 白名单（零 eval）实现 <board_param> 语音同步调参，解题强制经 ItemVerifier 双轮独立验算。',
      en: 'Pairs zero-GPU 180ms dual-video crossfading and real-time canvas viseme lip-sync with a zero-eval mathjs AST parametric whiteboard (<board_param>) and a dual-loop ItemVerifier.',
    },
    techStack: ['Python', 'FastAPI', 'React 19', 'TypeScript', 'Qwen3-TTS', 'FSRS', 'SQLite'],
    factualBoundary: {
      zh: 'Apache-2.0 公开开源仓库（v1.0.0）；GitHub Pages 提供零后端 40 分钟编程与逻辑启蒙交互课堂，自有教材导入与本地语音运行于 127.0.0.1。',
      en: 'Public Apache-2.0 repo (v1.0.0); GitHub Pages hosts the zero-backend 40-min interactive AI & logic classroom while custom textbook RAG runs locally on 127.0.0.1.',
    },
  },
  {
    id: 'apex-cluster',
    slug: 'apex-cluster',
    category: 'multi-agent',
    status: 'verified-public',
    featured: true,
    stageMode: 'interferometry',
    flowSlotId: 'flagship-apex-cluster',
    stars: 331,
    forks: 15,
    license: 'MIT',
    release: 'v1.0.0',
    lastPush: '2026-12-02',
    primaryLanguage: 'TypeScript',
    languages: [
      { name: 'TypeScript', sharePct: 83.2, color: '#D97706' },
      { name: 'Web / CSS', sharePct: 14.5, color: '#0284C7' },
      { name: 'Other', sharePct: 2.3, color: '#64748B' },
    ],
    updatedYear: 2026,
    repoUrl: 'https://github.com/Johnson-Durui/ApexCluster',
    liveUrl: 'https://johnson-durui.github.io/ApexCluster/',
    mediaPath: './media/stills/flagship-apex-cluster.jpg',
    title: {
      zh: 'ApexCluster · 跨六大厂商三权分立多 Agent 工程集群',
      en: 'ApexCluster · 6-Lab Separation-of-Powers Multi-Agent Cluster',
    },
    subtitle: {
      zh: '331 ★ · 15 Forks · 5天 0->184 ★ · 本地订阅复用 · 场景路由 · Docker 不可变沙箱',
      en: '331 ★ · 15 Forks · 0->184 ★ in 5d · Local CLI Sub Reuse, Auto Routing & Docker Sandbox',
    },
    summary: {
      zh: '遵循“程序掌权、模型文本无权推进流水线”的跨厂商多 Agent 软件工程工作台：编排 Anthropic、OpenAI、Google、xAI、DeepSeek、Meta 六大生态，关卡 A 直出冻结规格契约与交互原型，关卡 B 在不可变 Docker 沙箱完成异厂编码、互审与独立验收。',
      en: 'Code-governed multi-agent engineering cluster orchestrating Anthropic, OpenAI, Google, xAI, DeepSeek, and Meta: Gate A freezes specification contracts, architecture, and prototype; Gate B runs cross-vendor coding, review, and verification inside sha256-pinned Docker sandboxes.',
    },
    architectureHighlight: {
      zh: '自动剥离 *_API_KEY 复用本机 Claude Code / Codex 订阅，严格执行 W4 -> W1 加权委派与最高 4x64 并发算力池，内置场景路由、Fabel 编排、小模型去重守卫与 14 项开源 Skills。',
      en: 'Isolates *_API_KEY env vars to reuse local Claude Code / Codex CLI subscriptions, enforces W4->W1 weighted delegation with up to 4x64 worker fanout, and ships 14 built-in open skills.',
    },
    techStack: ['TypeScript 6', 'Node.js 22', 'React 19', 'Docker Sandbox', '6-Lab SDKs', 'Zod'],
    factualBoundary: {
      zh: 'MIT 公开开源仓库（v1.0.0）；GitHub Pages 在线演示运行真实 React 19 Command Deck 前端（基于确定性预设轨迹，无需 API Key）。',
      en: 'Public MIT repo (v1.0.0); the GitHub Pages live demo runs the authentic React 19 Command Deck UI over deterministic scripted telemetry.',
    },
  },
  {
    id: 'quantumvista-studio',
    slug: 'quantumvista-studio',
    category: 'quantum',
    status: 'in-rd',
    featured: true,
    stageMode: 'bloch',
    flowSlotId: 'quantum-vista-sim',
    updatedYear: 2026,
    mediaPath: './media/quantum-cryo-core.jpg',
    title: {
      zh: 'QuantumVista Studio · 纯软件全栈量子仿真与容错工作台（正在研发）',
      en: 'QuantumVista Studio · Pure-Software Quantum Simulation & QEC Workbench (In R&D)',
    },
    subtitle: {
      zh: 'In R&D · 正在研发 · 25 个 C++20 AVX2/OpenMP 仿真与容错纠错内核',
      en: 'In R&D · 25 C++20 AVX2/OpenMP Simulation, Transpiler & FTQC Kernels',
    },
    summary: {
      zh: '正在本地推进的纯软件量子计算研发平台：包含 5 引擎异构仿真织物（24Q SoA 态矢 / 2,048Q 位压缩稳定子 / 96Q MPS / 10Q Kraus DM / 24Q 含噪 MPO）、理想 vs Kraus vs ZNE 实时三路噪声对比、QASM3/Qiskit/Cirq/PennyLane 无损互转与旋转表面码 / qLDPC 纠错。',
      en: 'Active local R&D pure-software quantum workbench integrating a 5-engine C++20 simulation fabric, real-time 3-way Ideal/Kraus/ZNE noise comparison, lossless QASM3/Qiskit/Cirq/PennyLane transpilation, and rotated surface-code / qLDPC error correction.',
    },
    architectureHighlight: {
      zh: '采用分离实虚部 SoA AVX2+FMA 态矢与 64-bit POPCNT 辛表压缩稳定子，集成 ZX-Calculus 图重写、7-Pass SABRE 路由及确定性 MWPM / Union-Find 表面码解码器。',
      en: 'Combines Structure-of-Arrays AVX2+FMA statevector and 64-bit POPCNT stabilizer kernels with ZX-Calculus rewriting, 7-pass SABRE routing, and MWPM/Union-Find surface-code decoders.',
    },
    techStack: ['C++20 AVX2/OpenMP', 'Python 3.11', 'FastAPI', 'React 18', 'OpenQASM 3.0', 'ZX-Calculus'],
    factualBoundary: {
      zh: '个人本地活跃在研项目（尚未公开推送 GitHub），定位为 100% 纯软件数值仿真与编译工程，所有基准源于本地 20 线程工作站实测，不涉及真实低温量子硬件。',
      en: 'Active personal local R&D not yet published on GitHub; 100% pure-software numerical simulation benchmarked on a local 20-thread workstation with zero QPU hardware claims.',
    },
  },
  {
    id: 'qshield-pqc',
    slug: 'qshield-pqc',
    category: 'quantum',
    status: 'in-rd',
    featured: true,
    stageMode: 'lattice',
    flowSlotId: 'quantum-pqc-shield',
    updatedYear: 2026,
    mediaPath: './media/stills/quantum-pqc-shield.jpg',
    title: {
      zh: '量盾 QShield PQC · 零依赖抗量子密码安全与迁移平台（正在研发）',
      en: 'QShield PQC · Zero-Dependency Post-Quantum Security Suite (In R&D)',
    },
    subtitle: {
      zh: 'In R&D · 正在研发 · NIST FIPS 203 / 204 / 205 原生 C++20 密码内核',
      en: 'In R&D · NIST FIPS 203 / 204 / 205 Zero-OpenSSL C++20 Core & CBOM Scanner',
    },
    summary: {
      zh: '面向“先窃取、后解密（HNDL）”风险正在本地研发的纯软件抗量子安全平台：无 OpenSSL 依赖实现 ML-KEM、ML-DSA、SLH-DSA 与 IETF 混合加密信封，配套 CycloneDX 1.6 CBOM 资产扫描、SHA-256 哈希链 KMS 与三级抗量子 PKI。',
      en: 'Active local R&D pure-software post-quantum security platform implementing zero-dependency C++20 ML-KEM, ML-DSA, and SLH-DSA kernels, IETF hybrid envelopes, CycloneDX 1.6 CBOM scanning, hash-chained KMS, and 3-tier PQC PKI.',
    },
    architectureHighlight: {
      zh: '6 个零外部依赖 C++20 AVX2+OpenMP 引擎通过 48/48 项 NIST/RFC KAT 与 1-bit 全字段篡改隐式拒绝验证，融合 Mosca (X + Y > Z) 量子迁移时间线分析。',
      en: 'Six self-contained C++20 AVX2+OpenMP engines verified across 48/48 NIST/RFC KATs and constant-time 1-bit tamper rejection, paired with Mosca X + Y > Z risk horizon analysis.',
    },
    techStack: ['C++20 FIPS 203-205', 'X25519 + ML-KEM-768', 'FastAPI', 'CycloneDX 1.6', 'React 18'],
    factualBoundary: {
      zh: '个人本地活跃在研项目（尚未公开推送 GitHub），定位为纯软件抗量子密码工程架构与标准向量验证。',
      en: 'Active personal local R&D not yet published on GitHub; engineered and KAT-verified locally as open-architecture pure software.',
    },
  },
  {
    id: 'law-exam-atlas',
    slug: 'law-exam-atlas',
    category: 'knowledge-systems',
    status: 'verified-public',
    featured: true,
    stageMode: 'lattice',
    flowSlotId: 'flagship-law-atlas',
    stars: 2,
    forks: 0,
    lastPush: '2026-11-18',
    primaryLanguage: 'JavaScript',
    updatedYear: 2026,
    repoUrl: 'https://github.com/Johnson-Durui/law-exam-atlas',
    liveUrl: 'https://johnson-durui.github.io/law-exam-atlas/',
    mediaPath: './media/knowledge-holo-stage.jpg',
    title: {
      zh: '法硕关系网 · Law Exam Atlas（1,579 题零依赖知识图谱工作台）',
      en: 'Law Exam Atlas · Zero-Dependency 1,579-Item Legal Knowledge Graph',
    },
    subtitle: {
      zh: '2 ★ · 6,025 条可追溯关系 · 原生 Canvas/SVG 双渲染 · 支持 file:// 直开',
      en: '2 ★ · 6,025 Traceable Edges · Custom Vanilla Canvas/SVG Engine & Offline file:// Mode',
    },
    summary: {
      zh: '零外部依赖、支持 GitHub Pages 在线体验与本地 file:// 直开的法硕真题知识图谱：连接 1,579 道历年真题、80 个核心考点、6,025 条图谱边、五科 27 阶审题逻辑路线与 20 个 2027 备考考向子图。',
      en: 'Zero-dependency, offline-first legal exam knowledge graph connecting 1,579 past questions, 80 core topics, 6,025 traceable edges, 5 subject reasoning routes (27 stages), and 20 forecast subgraphs.',
    },
    architectureHighlight: {
      zh: '采用 Python 语料构建与完整性校验流水线，生成 JSON/JS 双格式静态载荷，自研 HTML5 Canvas 密集图/逻辑图渲染器与矢量 SVG 导出，支持缩写子序列秒跳（Ctrl+K）。',
      en: 'Combines a Python corpus ETL & integrity validator with dual JSON/JS static payloads, a custom HTML5 Canvas graph renderer, vector SVG export, and Ctrl+K subsequence search.',
    },
    techStack: ['Vanilla JS', 'HTML5 Canvas', 'Vector SVG', 'Python ETL', 'Offline-First', 'PWA'],
    factualBoundary: {
      zh: '公开仓库并提供 GitHub Pages 在线版；2027 考向明确界定为结构化备考复习假设，非押题承诺。',
      en: 'Live on GitHub Pages; 2027 forecast branches are transparently documented as structured study hypotheses.',
    },
  },
  {
    id: 'cognitive-lagrange-point',
    slug: 'cognitive-lagrange-point',
    category: 'multi-agent',
    status: 'verified-public',
    featured: true,
    stageMode: 'interferometry',
    flowSlotId: 'agent-lagrange-field',
    stars: 0,
    forks: 0,
    license: 'MIT',
    lastPush: '2026-11-18',
    primaryLanguage: 'Python',
    updatedYear: 2026,
    repoUrl: 'https://github.com/Johnson-Durui/Cognitive-Lagrange-Point',
    mediaPath: './media/agent-cluster-lattice.jpg',
    title: {
      zh: '认知拉格朗日点 · 双引擎多智能体决策推演与时间线模拟器',
      en: 'Cognitive Lagrange Point · Dual-Engine Decision & Timeline Simulator',
    },
    subtitle: {
      zh: '三幕式决策突破协议 · 真假 50:50 僵局筛查 · Monte Carlo 多代理分支碰撞',
      en: '3-Act Decision Breakthrough · Pseudo-Deadlock Sieves & Monte Carlo Timelines',
    },
    summary: {
      zh: '将高转换成本两难抉择推演为可验证、可止损的未来路径：Engine A 通过三道结构筛子区分公理级拉格朗日平衡与信息缺失伪僵局，Engine B 发掘低成本可逆“第三条路”，第三幕模拟顺风/平稳/逆风时间线并导出双轨 PDF。',
      en: 'Turns high-stakes dilemmas into stop-loss-protected timelines: Engine A separates true axiomatic Lagrange equilibria from pseudo-50:50 deadlocks via 3 structural sieves, Engine B synthesizes reversible Third Paths, and Act 3 runs Monte Carlo branch simulations.',
    },
    architectureHighlight: {
      zh: '支持 quick / deep / pro / ultra 四档深度原地无损升档，集成 Canvas 2D 力场星图、Three.js 宇宙视图、单调进度锁防抖动与 fpdf2 双轨出版级报告引擎。',
      en: 'Supports lossless in-place upgrades across quick/deep/pro/ultra reasoning tiers with a FastAPI SSE state machine, 2D force star-map, Three.js view, and dual-track fpdf2 publisher.',
    },
    techStack: ['Python 3.11', 'FastAPI SSE', 'Vite ESM', 'Canvas / Three.js', 'Monte Carlo', 'fpdf2'],
    factualBoundary: {
      zh: 'MIT 公开仓库，内置 --demo 零密钥离线完整演示模式。',
      en: 'Public MIT repository shipping an out-of-the-box zero-key --demo mode.',
    },
  },
  {
    id: 'meta-dev-agent',
    slug: 'meta-dev-agent',
    category: 'multi-agent',
    status: 'verified-public',
    featured: false,
    stageMode: 'interferometry',
    flowSlotId: 'method-studio-reel',
    stars: 0,
    forks: 0,
    license: 'MIT',
    lastPush: '2026-11-18',
    primaryLanguage: 'Python',
    updatedYear: 2026,
    repoUrl: 'https://github.com/Johnson-Durui/Meta-Dev-Agent',
    mediaPath: './media/stills/method-studio-craft.jpg',
    title: {
      zh: 'Meta-Dev-Agent · 全自动自愈型多智能体软件工场',
      en: 'Meta-Dev-Agent · Self-Healing Multi-Agent Software Factory',
    },
    subtitle: {
      zh: 'PM / DEV / QA / Arbiter / Judge 五角编排 · LEGB AST 护栏 · 沙盒错误反思自愈',
      en: '5-Role Orchestration · LEGB-Scoped AST Guard & Pytest Self-Healing Sandbox',
    },
    summary: {
      zh: '模块化 Python 全自动多智能体软件工场：编排五类专职角色，在隔离沙盒内闭环执行需求澄清、架构矩阵、代码与单测生成、LEGB AST 静态防护、死锁量化仲裁与错误反思自愈。',
      en: 'Modular Python autonomous software factory orchestrating five specialized roles across Clarify -> Design -> Build -> Verify -> Release with LEGB AST guards, deadlock arbitration, and pytest self-healing.',
    },
    architectureHighlight: {
      zh: '当 deadlock_index >= 0.70 时触发 10 维论点与后悔值最小化仲裁；内置遵循 Python LEGB 词法作用域的阻塞 input() 拦截器与路径穿越防御。',
      en: 'Triggers a 10-dimensional Brier-weighted Arbiter when deadlock_index >= 0.70, protected by a Python LEGB-scoped blocking-input AST guard and path-traversal containment.',
    },
    techStack: ['Python 3.10+', 'LEGB AST Guard', 'Deadlock Arbiter', 'Pytest Sandbox', 'Git Ops'],
    factualBoundary: {
      zh: 'MIT 公开仓库，内置零密钥确定性 --dry-run 流水线验证完整缺陷注入与自愈闭环。',
      en: 'Public MIT repository with a deterministic zero-key --dry-run self-healing verification pipeline.',
    },
  },
  {
    id: 'tuiyanju',
    slug: 'tuiyanju',
    category: 'multi-agent',
    status: 'verified-public',
    featured: false,
    stageMode: 'interferometry',
    flowSlotId: 'agent-lagrange-field',
    stars: 0,
    forks: 0,
    license: 'MIT',
    versionLabel: '2.0',
    lastPush: '2026-11-18',
    primaryLanguage: 'Python',
    updatedYear: 2026,
    repoUrl: 'https://github.com/Johnson-Durui/tuiyanju',
    mediaPath: './media/agent-cluster-lattice.jpg',
    title: {
      zh: '推演局 2.0 · 物理上下文隔离的多智能体认知推演终端',
      en: 'Tuiyanju 2.0 · Context-Isolated Multi-Agent Deduction Terminal',
    },
    subtitle: {
      zh: '动态选角 · 独立上下文暗房独白 · 圆桌点名激辩 · 100 分制契约评测',
      en: 'Dynamic Casting · Physical Context-Isolated Dark Rooms & 100-Point Rubric Evals',
    },
    summary: {
      zh: '根除单上下文角色扮演“串味”的真多 Agent 推演终端：动态解构利益相关方，通过 asyncio 在物理隔离的独立上下文窗口并发生成暗房独白，经圆桌交锋后收敛出 2x2 声量筹码矩阵与双模式 PDF 报告。',
      en: 'Eliminates single-prompt roleplay bleed via physical context-window isolation: casts stakeholders dynamically, runs concurrent asyncio dark-room monologues, stages cross-examination roundtables, and exports Full/Share PDFs.',
    },
    architectureHighlight: {
      zh: '支持 multi_agent / single_stream / demo 三模式切换，采用 80ms 流式节流保持折叠状态稳定、AbortController 断连即时取消上游协程，并配 10 组基准案例评测器。',
      en: 'Features 3 execution modes, an 80ms throttled SSE renderer preserving disclosure states, AbortController upstream cancellation, and a 10-case JSON Schema & 100-point rubric eval runner.',
    },
    techStack: ['Python', 'FastAPI', 'Asyncio Isolation', 'SSE', 'Pydantic v2', 'JSON Schema Evals'],
    factualBoundary: {
      zh: 'MIT 公开仓库，未配置 API Key 时自动启用内置离线流式演示模式。',
      en: 'Public MIT repository with automatic zero-key offline streaming demo fallback.',
    },
  },
  {
    id: 'viralforge-ai',
    slug: 'viralforge-ai',
    category: 'multi-agent',
    status: 'verified-public',
    featured: false,
    stageMode: 'interferometry',
    flowSlotId: 'flagship-apex-cluster',
    stars: 0,
    forks: 0,
    license: 'MIT',
    versionLabel: 'v0.2.0',
    lastPush: '2026-11-18',
    primaryLanguage: 'Python',
    updatedYear: 2026,
    repoUrl: 'https://github.com/Johnson-Durui/viralforge-ai',
    mediaPath: './media/stills/flagship-apex-cluster.jpg',
    title: {
      zh: 'ViralForge AI · 智营指挥舱（7 智能体实时 SSE 战役编排系统）',
      en: 'ViralForge AI · 7-Agent Real-Time SSE Campaign Orchestration OS',
    },
    subtitle: {
      zh: 'Next.js 15 + FastAPI Turborepo · 七角色接力流式编排 · 最大余额法预算分配',
      en: 'Next.js 15 + FastAPI Turborepo · 7-Agent Pipeline & Exact Budget Math',
    },
    summary: {
      zh: '由 7 位专职智能体经实时 SSE 接力编排的全栈营销工作台：从单份简报自动生成竞争楔子、受众画像、评分钩子、多平台文案（小红书 / 抖音 / X / Product Hunt）、视觉分镜、精确预算分配与 A/B 实验手册。',
      en: 'Full-stack 7-agent SSE pipeline transforming a product brief into positioning wedges, ICP psychology, scored hooks, multi-channel copy, visual storyboards, largest-remainder budget math, and 1-click Markdown/JSON playbooks.',
    },
    architectureHighlight: {
      zh: '基于 Turborepo 构建 Next.js 15 + React 19 前端与 FastAPI SSE 后端，双模集成零密钥自适应策略引擎与实时 xAI/OpenAI 推理。',
      en: 'Built as a Next.js 15 + React 19 + FastAPI SSE Turborepo pairing a zero-key context-adaptive strategy engine with optional live xAI/OpenAI reasoning.',
    },
    techStack: ['Next.js 15', 'React 19', 'TypeScript', 'Tailwind v4', 'FastAPI SSE', 'Turborepo'],
    factualBoundary: {
      zh: 'MIT 公开仓库（v0.2.0），预测指标为策略规划校准区间与 A/B 实验假设。',
      en: 'Public MIT repository (v0.2.0); KPI ranges represent calibrated planning estimates and A/B test matrices.',
    },
  },
  {
    id: 'heartfinding-2',
    slug: 'heartfinding-2',
    category: 'knowledge-systems',
    status: 'verified-public',
    featured: false,
    stageMode: 'bloch',
    flowSlotId: 'flagship-companion-space',
    stars: 0,
    forks: 0,
    license: 'MIT',
    versionLabel: '2.0',
    lastPush: '2026-11-18',
    primaryLanguage: 'Python',
    updatedYear: 2026,
    repoUrl: 'https://github.com/Johnson-Durui/heartfinding-2',
    mediaPath: './media/stills/flagship-companion-space.jpg',
    title: {
      zh: 'HeartFinding 2.0 · 7步寻心（零依赖持久记忆与角色卡工坊）',
      en: 'HeartFinding 2.0 · Zero-Dependency Lorebook & Character Card V2 Studio',
    },
    subtitle: {
      zh: '纯 Python 标准库零依赖 · 原子防损坏持久化 · SillyTavern chara_card_v2 导出',
      en: 'Pure Python Stdlib · Crash-Safe os.replace Storage & SillyTavern V2 Export',
    },
    summary: {
      zh: '零第三方运行时依赖的 AI 角色共创与持久记忆（Lorebook）工坊，贯通 CLI、本地 WSGI Web 与系统指令，内置 30 位原型、双门槛互动锁、7 阶人格水晶凝练及标准 SillyTavern V2 角色卡直通导出。',
      en: 'Zero-runtime-dependency Python persona synthesis and Lorebook studio spanning CLI and local WSGI Web UI, featuring 30 archetypes, 7-stage crystal synthesis, and SillyTavern chara_card_v2 export.',
    },
    architectureHighlight: {
      zh: '纯标准库实现 xAI / OpenAI / 本地离线三模自动无损回退，采用临时文件写入 + os.replace 原子替换与 Schema 自动迁移防止断电损坏。',
      en: 'Implements 3-mode LLM fallback (xAI, OpenAI-compatible, offline synthesis) and crash-safe os.replace atomic state persistence with schema migration.',
    },
    techStack: ['Python 3.10+ Stdlib', 'WSGI Web UI', 'Atomic Persistence', 'SillyTavern V2'],
    factualBoundary: {
      zh: 'MIT 公开仓库，零第三方运行时依赖即可在本地启动 CLI 与 Web 工坊。',
      en: 'Public MIT repository running 100% locally on Python stdlib with zero mandatory API keys.',
    },
  },
];

export const RESEARCH_RADAR_FORKS: ResearchRadarFork[] = [
  {
    repoName: 'dsh-superagent-prototype',
    forkUrl: 'https://github.com/Johnson-Durui/dsh-superagent-prototype',
    upstreamRepo: 'deepseek-ai/dsh-superagent-prototype',
    upstreamUrl: 'https://github.com/deepseek-ai/dsh-superagent-prototype',
    isFork: true,
    claimAsAuthored: false,
    researchFocus: {
      zh: '自主长程 Super-Agent 执行沙箱与工具编排参考',
      en: 'Autonomous long-horizon super-agent harness reference',
    },
  },
  {
    repoName: 'MiroFish',
    forkUrl: 'https://github.com/Johnson-Durui/MiroFish',
    upstreamRepo: '666ghj/MiroFish',
    upstreamUrl: 'https://github.com/666ghj/MiroFish',
    isFork: true,
    claimAsAuthored: false,
    researchFocus: {
      zh: '群体智能推演与高密度关系图谱视觉参考',
      en: 'Swarm intelligence & dense relationship graph visual study',
    },
  },
  {
    repoName: 'any-buddy',
    forkUrl: 'https://github.com/Johnson-Durui/any-buddy',
    upstreamRepo: 'cpaczek/any-buddy',
    upstreamUrl: 'https://github.com/cpaczek/any-buddy',
    isFork: true,
    claimAsAuthored: false,
    researchFocus: {
      zh: '终端编码 Agent 交互定制机制参考',
      en: 'CLI coding-agent companion customization study',
    },
  },
];
