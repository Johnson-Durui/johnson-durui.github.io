import FLOW_MEDIA_INVENTORY_DEFAULT, {
  type FlowInventoryEntry,
  type FlowMediaInventoryMap,
} from 'virtual:flow-media-inventory';
import type { Locale, LocalizedText } from '../types/site';

export type FlowSlotId =
  | 'hero-quantum-core'
  | 'flagship-companion-space'
  | 'flagship-apex-cluster'
  | 'flagship-law-atlas'
  | 'quantum-vista-sim'
  | 'quantum-pqc-shield'
  | 'agent-lagrange-field'
  | 'method-studio-reel';

export type FlowPlaybackMode = 'ambient-loop' | 'viewport-auto' | 'hover-or-visible';

export type FlowAccentTone = 'cyan' | 'gold' | 'dual';

export type FlowMediaSourceKind =
  | 'audition-video'
  | 'audition-still'
  | 'live-flow-video'
  | 'live-flow-still'
  | 'default-still';

export interface FlowRuntimeOverride {
  kind: 'video' | 'image';
  objectUrl: string;
  fileName: string;
  mimeType: string;
  bytes: number;
  updatedAt: number;
}

export type FlowRuntimeOverrideMap = Partial<Record<FlowSlotId, FlowRuntimeOverride>>;

export interface FlowSlotMetadata {
  id: FlowSlotId;
  /** Plain drop-in basename without path prefix or extension. */
  expectedBasename: FlowSlotId;
  placement: LocalizedText;
  title: LocalizedText;
  caption: LocalizedText;
  aspectRatio: '16/9' | '16/10';
  recommendedDurationSec: string;
  objectPosition: string;
  defaultPoster: string;
  playbackMode: FlowPlaybackMode;
  accentTone: FlowAccentTone;
  safeZone: LocalizedText;
  flowPromptBrief: LocalizedText;
  flowPromptEn: string;
}

export interface ResolvedFlowMedia {
  slot: FlowSlotMetadata;
  sourceKind: FlowMediaSourceKind;
  posterUrl: string;
  videoMp4Url?: string;
  videoWebmUrl?: string;
  auditionVideoUrl?: string;
  auditionVideoMime?: string;
  hasVideo: boolean;
  hasFlowOverride: boolean;
  hasAuditionOverride: boolean;
  activeFileLabel: string;
  bytes?: number;
  updatedAt?: number;
  mediaKey: string;
}

export const FLOW_SLOT_IDS: readonly FlowSlotId[] = [
  'hero-quantum-core',
  'flagship-companion-space',
  'flagship-apex-cluster',
  'flagship-law-atlas',
  'quantum-vista-sim',
  'quantum-pqc-shield',
  'agent-lagrange-field',
  'method-studio-reel',
] as const;

export const FLOW_MEDIA_SLOTS: Readonly<Record<FlowSlotId, FlowSlotMetadata>> = {
  'hero-quantum-core': {
    id: 'hero-quantum-core',
    expectedBasename: 'hero-quantum-core',
    placement: {
      zh: '首屏主舞台 · #quantum-stage',
      en: 'Hero Stage · #quantum-stage',
    },
    title: {
      zh: '光子昼光相干谐振场',
      en: 'Photonic Daylight Coherent Resonator',
    },
    caption: {
      zh: '左侧保留明亮石英白画廊负空间承托标题与星标带，右侧呈现层叠青铜蓝宝石相干棱镜波纹与通透昼光折射。',
      en: 'Photonic alabaster gallery clearing frames hero typography while tiered sapphire-bronze interferometry ripples breathe on the right.',
    },
    aspectRatio: '16/9',
    recommendedDurationSec: '8s',
    objectPosition: '72% 50%',
    defaultPoster: './media/quantum-cryo-core.jpg',
    playbackMode: 'ambient-loop',
    accentTone: 'dual',
    safeZone: {
      zh: '左侧 0-48% 昼光石英留白',
      en: 'Left 0-48% photonic alabaster clearing',
    },
    flowPromptBrief: {
      zh: '固定机位微推进（<=2%），通透石英白画廊空间之上悬浮层叠拉丝青铜光学谐振环，深蓝宝石色同心干涉波纹缓慢扩散，无任何文字与 UI。',
      en: 'Locked micro-dolly (<=2%) inside a sunlit photonic alabaster gallery; tiered brushed-bronze optical quartz resonator emits slow concentric sapphire interferometry ripples, zero text or HUD.',
    },
    flowPromptEn:
      'Ultra-clean architectural cinema loop on #F4F7FC Photonic Alabaster gallery daylight studio backdrop: tiered brushed-bronze optical quartz resonator suspended on the right third (x: 56-86%) casting crisp #0066B8 coherent sapphire and #C8740A warm bronze interferometry caustics across a frosted white quartz plane, pure luminous #F4F7FC negative space across left 0-48%, locked camera with <=2% breathing drift, seamless 8s loop, zero text, zero logos, zero UI.',
  },
  'flagship-companion-space': {
    id: 'flagship-companion-space',
    expectedBasename: 'flagship-companion-space',
    placement: {
      zh: '旗舰 #1 · Companion-Space (954 ★)',
      en: 'Flagship #1 · Companion-Space (954 ★)',
    },
    title: {
      zh: '声光参数化伴学空间',
      en: 'Acoustic Parametric Companion Studio',
    },
    caption: {
      zh: '通透光学石英参数曲面在白色画廊书桌上方随蓝宝石与琥珀声波环流畅形变，呼应 1v1 伴学与无 eval AST 数学白板。',
      en: 'Optical crystal parametric wave surface morphing smoothly above a luminous gallery desk with sapphire-bronze acoustic rings for 1v1 AI tutoring and zero-eval AST whiteboards.',
    },
    aspectRatio: '16/9',
    recommendedDurationSec: '6-8s',
    objectPosition: '68% 50%',
    defaultPoster: './media/stills/flagship-companion-space.jpg',
    playbackMode: 'viewport-auto',
    accentTone: 'cyan',
    safeZone: {
      zh: '左下 0-40% 昼光画廊静区',
      en: 'Lower-left 0-40% daylight clearing',
    },
    flowPromptBrief: {
      zh: '4 度轻缓视差弧移，透明光学晶体参数曲面在哑光石英白桌面上方平滑演进，蓝宝石蓝与暖青铜同心声波焦散环周期律动，无文字无图标。',
      en: 'Gentle 4-degree parallax arc around a clear optical quartz parametric wave surface morphing above a white architectural desk with pulsing sapphire and warm-bronze acoustic caustics, zero text.',
    },
    flowPromptEn:
      'Minimalist sunlit gallery studio cinematography on #F4F7FC Photonic Alabaster daylight backdrop: clear optical crystal parametric mathematical wave surface morphing smoothly with #0066B8 coherent sapphire splines and #C8740A warm bronze nodes above a matte white architectural quartz desk with subtle concentric acoustic caustic rings, calm lower-left 0-40% luminous negative space, gentle 4-degree parallax arc, seamless 6-8s loop, zero text, zero letters, zero UI overlays.',
  },
  'flagship-apex-cluster': {
    id: 'flagship-apex-cluster',
    expectedBasename: 'flagship-apex-cluster',
    placement: {
      zh: '旗舰 #2 · ApexCluster (331 ★)',
      en: 'Flagship #2 · ApexCluster (331 ★)',
    },
    title: {
      zh: '六棱镜多模型协同沙箱',
      en: 'Six-Prism Multi-Lab Containment Sandbox',
    },
    caption: {
      zh: '六座切割石英光学棱镜呈六边形环列，向中央晶体隔离舱发射蓝宝石与青铜校验光束，映射六大模型分权协作与双门禁沙箱。',
      en: 'Six cut-quartz optical prism monoliths arranged hexagonally firing sapphire and bronze verification beams into a central crystal containment cube for cross-vendor orchestration.',
    },
    aspectRatio: '16/9',
    recommendedDurationSec: '6-8s',
    objectPosition: '62% 50%',
    defaultPoster: './media/stills/flagship-apex-cluster.jpg',
    playbackMode: 'viewport-auto',
    accentTone: 'gold',
    safeZone: {
      zh: '左上 0-36% 昼光静区',
      en: 'Upper-left 0-36% daylight clearing',
    },
    flowPromptBrief: {
      zh: '6 度高位缓轨环移，六座切割光学棱镜立柱在哑光石英白基座围成六边形，蓝宝石与暖青铜折射光束汇聚至中央晶体容器并周期脉冲，无任何字符。',
      en: 'Slow 6-degree elevated orbital glide over six cut-quartz optical prism monoliths on matte white stone firing crisp sapphire and bronze beams into a central crystal containment cube.',
    },
    flowPromptEn:
      'Precision sunlit architectural product film on #F4F7FC Photonic Alabaster gallery daylight: six cut fused-quartz optical prism monoliths arranged in a hexagonal ring on a #FFFFFF matte architectural plinth firing crisp #0066B8 sapphire and #C8740A optical bronze light beams into a central crystal containment cube with sunlit prismatic caustics, quiet upper-left 0-36% alabaster clearing, slow 6-degree elevated orbital glide, seamless 6-8s loop, zero text, zero numbers, zero UI.',
  },
  'flagship-law-atlas': {
    id: 'flagship-law-atlas',
    expectedBasename: 'flagship-law-atlas',
    placement: {
      zh: '旗舰 #3 · law-exam-atlas (2 ★ 在线)',
      en: 'Flagship #3 · law-exam-atlas (2 ★ Live)',
    },
    title: {
      zh: '全景知识星图推演台',
      en: 'Knowledge Graph Constellation Table',
    },
    caption: {
      zh: '磨砂石英长台悬浮青铜金节点与极细蓝宝石连边光丝，沿推理路径周期点亮，对应 1,579 真题与 6,025 知识边。',
      en: 'Frosted optical quartz gallery table suspending brushed-bronze nodes and hair-thin sapphire pathway filaments across 1,579 items and 6,025 graph edges.',
    },
    aspectRatio: '16/9',
    recommendedDurationSec: '6s',
    objectPosition: '66% 52%',
    defaultPoster: './media/knowledge-holo-stage.jpg',
    playbackMode: 'hover-or-visible',
    accentTone: 'gold',
    safeZone: {
      zh: '左侧 0-35% 画廊静区留白',
      en: 'Left 0-35% gallery clearing',
    },
    flowPromptBrief: {
      zh: '微距前推摇臂缓移，通透磨砂石英建筑展台之上悬浮致密青铜节点与蓝宝石细丝几何星群，光线沿 5 条逻辑路径周期流转，无文字无水印。',
      en: 'Slow forward crane micro-drift over a frosted white quartz gallery table holding a suspended 3D filigree constellation of bronze nodes and hair-thin sapphire filaments in natural daylight.',
    },
    flowPromptEn:
      'Sunlit Nordic gallery cinema shot on #F4F7FC Photonic Alabaster daylight backdrop: frosted white quartz architectural table cradling a dense suspended 3D filigree constellation of #9E5800 brushed-bronze nodes and hair-thin #0066B8 sapphire optical filaments with calm rhythmic pathway pulses reflecting softly in polished crystal, quiet left 0-35% luminous margin, slow forward crane micro-drift, seamless 6s loop, zero text, zero UI.',
  },
  'quantum-vista-sim': {
    id: 'quantum-vista-sim',
    expectedBasename: 'quantum-vista-sim',
    placement: {
      zh: '量子实验 · QuantumVista Studio (正在研发)',
      en: 'Quantum Lab · QuantumVista Studio (In R&D)',
    },
    title: {
      zh: '纯软件光学干涉仿真台',
      en: 'Optical Mach-Zehnder Interferometry Bench',
    },
    caption: {
      zh: '85mm 微距昼光光学干涉台面，蓝宝石相干光束穿过拉丝青铜分光镜形成清晰干涉焦散条纹，呈现理想态、Kraus 与 ZNE 纯软件演化。',
      en: 'Macro 85mm sunlit optical interferometer bench where coherent sapphire beams split through bronze mounts into crisp interference caustics visualizing pure-software simulation.',
    },
    aspectRatio: '16/9',
    recommendedDurationSec: '6-8s',
    objectPosition: '50% 42%',
    defaultPoster: './media/quantum-cryo-core.jpg',
    playbackMode: 'viewport-auto',
    accentTone: 'cyan',
    safeZone: {
      zh: '底部 18% 石英白画廊留白',
      en: 'Bottom 18% alabaster gallery margin',
    },
    flowPromptBrief: {
      zh: '85mm 微距横移滑轨，白色光学石英台面上蓝宝石相干光束经拉丝青铜分光镜形成清晰干涉折射条纹，纯软件光学抽象表达，无文字无仪表盘。',
      en: 'Locked slow lateral macro 85mm slider across a white quartz optical interferometer bench: coherent sapphire beams split through brushed-bronze mounts into sharpening interference caustics, zero text.',
    },
    flowPromptEn:
      'Macro 85mm optical cinematography on #F4F7FC Photonic Alabaster daylight bench: coherent #0066B8 sapphire light beams splitting through precision brushed-bronze #9E5800 optical beam-splitters and fused-silica lenses to form crisp refracted interference caustics across honed white quartz, clean luminous bottom 18% margin, locked slow lateral slider, seamless 6-8s loop, zero text, zero HUD.',
  },
  'quantum-pqc-shield': {
    id: 'quantum-pqc-shield',
    expectedBasename: 'quantum-pqc-shield',
    placement: {
      zh: '量子实验 · QShield PQC (正在研发)',
      en: 'Quantum Lab · QShield PQC (In R&D)',
    },
    title: {
      zh: 'Module-LWE 抗量子晶格护盾',
      en: 'Module-LWE Post-Quantum Crystal Vault',
    },
    caption: {
      zh: '透明石英玻璃与拉丝青铜同心几何环包裹三维晶格顶点，蓝宝石校验波扫过并吸收外层扰动涟漪，诠释 1-bit 篡改拒绝。',
      en: 'Sculptural 3D Module-LWE quartz lattice inside interlocking crystal and brushed-bronze rings as sapphire verification waves sweep vertices and absorb outer tamper ripples.',
    },
    aspectRatio: '16/9',
    recommendedDurationSec: '6-8s',
    objectPosition: '66% 50%',
    defaultPoster: './media/stills/quantum-pqc-shield.jpg',
    playbackMode: 'viewport-auto',
    accentTone: 'dual',
    safeZone: {
      zh: '四周边框干净石英白昼光留白',
      en: 'Clean photonic alabaster perimeter frame',
    },
    flowPromptBrief: {
      zh: '12 度慢速轴向循环，三维 Module-LWE 石英晶格悬浮于同心透明玻璃与拉丝青铜环内，蓝宝石验签波律动扫描，外层晶体瞬间消散琥珀色扰动波纹。',
      en: 'Slow 12-degree axial cycle around a sculptural 3D Module-LWE quartz lattice inside concentric crystal and brushed-bronze rings in bright gallery daylight; sapphire verification waves sweep cleanly.',
    },
    flowPromptEn:
      'Sculptural sunlit gallery macro on #F4F7FC Photonic Alabaster daylight backdrop: geometric 3D Module-LWE crystal lattice suspended inside interlocking clear optical quartz and brushed-bronze #9E5800 rings over #FFFFFF white stone, rhythmic #0066B8 sapphire verification waves sweeping crystal vertices while a subtle amber perturbation ripple dissipates cleanly at the outer quartz shell, slow 12-degree axial rotation, seamless 6-8s loop, zero text, zero symbols.',
  },
  'agent-lagrange-field': {
    id: 'agent-lagrange-field',
    expectedBasename: 'agent-lagrange-field',
    placement: {
      zh: '智能体拓扑背景 · #agents',
      en: 'Agent Topology Backdrop · #agents',
    },
    title: {
      zh: '认知拉格朗日引力场',
      en: 'Cognitive Lagrange Orbital Gravity Field',
    },
    caption: {
      zh: '极简昼光石英轨道势能场，双青铜吸引弧与柔和蓝宝石群智焦散围绕中央鞍点缓慢流转，确保前景 Canvas 拓扑线绝对清晰。',
      en: 'Ultra-minimal photonic alabaster orbital gravity field where twin bronze attractors and a soft sapphire swarm caustic bend contour lines around a tranquil central saddle point.',
    },
    aspectRatio: '16/9',
    recommendedDurationSec: '8s',
    objectPosition: '50% 50%',
    defaultPoster: './media/agent-cluster-lattice.jpg',
    playbackMode: 'ambient-loop',
    accentTone: 'cyan',
    safeZone: {
      zh: '中央 20-80% 高明度柔光背景场',
      en: 'Center 20-80% high-key alabaster field',
    },
    flowPromptBrief: {
      zh: '完全静止镜头，极简石英白昼光轨道光学等势线，双青铜吸引子弧光与柔和蓝宝石折射焦散环绕中央鞍点慢速漂移，保持高明度纯净背景不抢前景交互图。',
      en: 'Locked static camera on ultra-minimal high-key photonic alabaster orbital optics: twin warm-bronze attractor arcs and a soft sapphire caustic halo bending fine contour lines around a central saddle point.',
    },
    flowPromptEn:
      'Ultra-minimal high-key architectural optics on pure #F4F7FC Photonic Alabaster daylight background: twin delicate #C8740A optical bronze orbital attractor arcs and a restrained #0284C7 sapphire caustic halo bending fine silver-slate gravity contour lines around a tranquil central saddle point, locked camera with slow orbital light drift only, >90% bright alabaster negative space, seamless 8s loop, zero text, zero UI.',
  },
  'method-studio-reel': {
    id: 'method-studio-reel',
    expectedBasename: 'method-studio-reel',
    placement: {
      zh: '工程方法工作室 · #method',
      en: 'Engineering Method Studio · #method',
    },
    title: {
      zh: '精工棱镜焦散工作台',
      en: 'Precision Prism Caustic Studio Bench',
    },
    caption: {
      zh: '北欧画廊级哑光白石工作台上，拉丝青铜校准块与精密石英棱镜折射出呼吸般律动的蓝宝石与琥珀光谱焦散线。',
      en: 'Nordic gallery honed white stone studio bench where brushed-bronze calibration blocks and a precision quartz prism cast a breathing sapphire-amber spectral caustic line.',
    },
    aspectRatio: '16/10',
    recommendedDurationSec: '8s',
    objectPosition: '62% 48%',
    defaultPoster: './media/stills/method-studio-craft.jpg',
    playbackMode: 'viewport-auto',
    accentTone: 'gold',
    safeZone: {
      zh: '底部 22% 石英白画廊说明留白',
      en: 'Bottom 22% photonic quartz caption zone',
    },
    flowPromptBrief: {
      zh: '固定建筑静物机位，北欧画廊级哑光白石英工作台上放置拉丝青铜校准块与透明精密三棱镜，蓝宝石与琥珀光谱焦散光束在石面缓慢呼吸明暗。',
      en: 'Locked sunlit architectural still-life shot on a Nordic honed white quartz desk: brushed-bronze calibration blocks beside a single precision crystal prism casting a crisp sapphire-amber spectral caustic ribbon.',
    },
    flowPromptEn:
      'Nordic gallery editorial architectural still-life on #EBF0F8 and #F4F7FC honed white quartz studio desk in natural daylight: precision brushed-bronze calibration blocks and a single clear optical quartz prism casting a crisp #0066B8 sapphire and #C8740A warm amber spectral caustic light ribbon that breathes gently across pale architectural stone, clean luminous bottom 22% margin, locked tripod shot, seamless 8s loop, zero text, zero logos.',
  },
};

export const FLOW_MEDIA_SLOT_LIST: readonly FlowSlotMetadata[] = FLOW_SLOT_IDS.map(
  (id) => FLOW_MEDIA_SLOTS[id],
);

export function formatFlowDropInPath(
  slotId: FlowSlotId,
  ext: 'mp4' | 'webm' | 'jpg' = 'mp4',
): string {
  const folder = ['public', 'media', 'flow'].join('/');
  return `${folder}/${slotId}.${ext}`;
}

function withDevVersion(url: string | undefined, updatedAt: number | undefined): string | undefined {
  if (!url) {
    return undefined;
  }
  if (import.meta.env.DEV && updatedAt && updatedAt > 0) {
    return `${url}?v=${updatedAt}`;
  }
  return url;
}

export function resolveFlowMedia(
  slotId: FlowSlotId,
  runtimeOverrides?: FlowRuntimeOverrideMap,
  inventory: FlowMediaInventoryMap = FLOW_MEDIA_INVENTORY_DEFAULT,
): ResolvedFlowMedia {
  const slot = FLOW_MEDIA_SLOTS[slotId];
  const override = runtimeOverrides?.[slotId];
  const diskEntry: FlowInventoryEntry | undefined = inventory?.[slotId];

  const diskStill = withDevVersion(diskEntry?.still, diskEntry?.updatedAt);
  const diskMp4 = withDevVersion(diskEntry?.mp4, diskEntry?.updatedAt);
  const diskWebm = withDevVersion(diskEntry?.webm, diskEntry?.updatedAt);

  if (override) {
    if (override.kind === 'video') {
      return {
        slot,
        sourceKind: 'audition-video',
        posterUrl: diskStill ?? slot.defaultPoster,
        auditionVideoUrl: override.objectUrl,
        auditionVideoMime: override.mimeType || undefined,
        hasVideo: true,
        hasFlowOverride: Boolean(diskEntry),
        hasAuditionOverride: true,
        activeFileLabel: override.fileName,
        bytes: override.bytes,
        updatedAt: override.updatedAt,
        mediaKey: `${slotId}:audition-video:${override.updatedAt}`,
      };
    }

    return {
      slot,
      sourceKind: 'audition-still',
      posterUrl: override.objectUrl,
      hasVideo: false,
      hasFlowOverride: Boolean(diskEntry),
      hasAuditionOverride: true,
      activeFileLabel: override.fileName,
      bytes: override.bytes,
      updatedAt: override.updatedAt,
      mediaKey: `${slotId}:audition-still:${override.updatedAt}`,
    };
  }

  if (diskMp4 || diskWebm) {
    const fileLabel =
      diskEntry?.files.find((f) => f.endsWith('.mp4') || f.endsWith('.webm')) ??
      `${slot.expectedBasename}.mp4`;
    return {
      slot,
      sourceKind: 'live-flow-video',
      posterUrl: diskStill ?? slot.defaultPoster,
      videoMp4Url: diskMp4,
      videoWebmUrl: diskWebm,
      hasVideo: true,
      hasFlowOverride: true,
      hasAuditionOverride: false,
      activeFileLabel: fileLabel,
      bytes: diskEntry?.bytes,
      updatedAt: diskEntry?.updatedAt,
      mediaKey: `${slotId}:live-video:${diskEntry?.updatedAt ?? 0}`,
    };
  }

  if (diskStill) {
    const fileLabel = diskEntry?.files[0] ?? `${slot.expectedBasename}.jpg`;
    return {
      slot,
      sourceKind: 'live-flow-still',
      posterUrl: diskStill,
      hasVideo: false,
      hasFlowOverride: true,
      hasAuditionOverride: false,
      activeFileLabel: fileLabel,
      bytes: diskEntry?.bytes,
      updatedAt: diskEntry?.updatedAt,
      mediaKey: `${slotId}:live-still:${diskEntry?.updatedAt ?? 0}`,
    };
  }

  return {
    slot,
    sourceKind: 'default-still',
    posterUrl: slot.defaultPoster,
    hasVideo: false,
    hasFlowOverride: false,
    hasAuditionOverride: false,
    activeFileLabel: slot.defaultPoster.split('/').pop() ?? slot.expectedBasename,
    mediaKey: `${slotId}:default-still`,
  };
}

export function getFlowMediaStatusLabel(
  sourceKind: FlowMediaSourceKind,
  locale: Locale,
): string {
  switch (sourceKind) {
    case 'live-flow-video':
      return locale === 'zh' ? 'Flow 实装视频' : 'Live Flow Video';
    case 'live-flow-still':
      return locale === 'zh' ? 'Flow 实装静帧' : 'Live Flow Still';
    case 'audition-video':
    case 'audition-still':
      return locale === 'zh' ? '本地试映覆盖' : 'Local Audition';
    case 'default-still':
      return locale === 'zh' ? '默认工作室静帧' : 'Default Studio Still';
  }
}

export function formatMediaBytes(bytes: number | undefined): string {
  if (!bytes || bytes <= 0) {
    return '0 KB';
  }
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
