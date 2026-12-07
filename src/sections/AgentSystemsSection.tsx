import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { AtelierBackdrop } from '../components/AtelierBackdrop';
import { FlowMediaStage } from '../components/FlowMediaStage';
import { SegmentedTabs } from '../components/SegmentedTabs';
import type { SegmentedTabOption } from '../components/SegmentedTabs';
import { SEED_PROJECTS } from '../data/siteData';
import { clamp, frameBus } from '../engine/frameBus';
import { useReducedMotion } from '../engine/useReducedMotion';
import type { Locale, LocalizedText } from '../types/site';

export interface AgentSystemsSectionProps {
  locale: Locale;
}

type AgentPresetId =
  | 'companion-space'
  | 'apex-cluster'
  | 'cognitive-lagrange-point'
  | 'meta-dev-agent'
  | 'tuiyanju-viralforge';

type NodeRole = 'intent' | 'planner' | 'specialist' | 'guard' | 'verifier';

interface TopologyNodeSpec {
  id: string;
  role: NodeRole;
  x: number;
  y: number;
  label: LocalizedText;
  shortLabel: LocalizedText;
}

interface DagEdgeSpec {
  from: string;
  to: string;
  tone: 'cyan' | 'gold';
  curvature: number;
  speed: number;
  packetCount: number;
}

interface AgentArchitecturePreset {
  id: AgentPresetId;
  tabLabel: LocalizedText;
  title: LocalizedText;
  telemetryLine: LocalizedText;
  summary: LocalizedText;
  mechanisms: readonly LocalizedText[];
  techStack: readonly string[];
  primaryAction: {
    href: string;
    label: LocalizedText;
  };
  defaultCoupling: number;
  intentRest: { x: number; y: number };
  nodes: readonly TopologyNodeSpec[];
  edges: readonly DagEdgeSpec[];
}

function pick(text: LocalizedText, locale: Locale): string {
  return text[locale];
}

const COMPANION_META = SEED_PROJECTS.find((item) => item.id === 'companion-space');
const APEX_META = SEED_PROJECTS.find((item) => item.id === 'apex-cluster');
const LAGRANGE_META = SEED_PROJECTS.find((item) => item.id === 'cognitive-lagrange-point');
const METADEV_META = SEED_PROJECTS.find((item) => item.id === 'meta-dev-agent');
const TUIYANJU_META = SEED_PROJECTS.find((item) => item.id === 'tuiyanju');

const COMPANION_STARS = (COMPANION_META?.stars ?? 0).toLocaleString('en-US');
const COMPANION_FORKS = (COMPANION_META?.forks ?? 0).toLocaleString('en-US');
const APEX_STARS = (APEX_META?.stars ?? 0).toLocaleString('en-US');
const APEX_FORKS = (APEX_META?.forks ?? 0).toLocaleString('en-US');

const AGENT_PRESETS: readonly AgentArchitecturePreset[] = [
  {
    id: 'companion-space',
    tabLabel: {
      zh: `Companion-Space (${COMPANION_STARS} ★)`,
      en: `Companion-Space (${COMPANION_STARS} ★)`,
    },
    title: {
      zh: 'Companion Space · 本地优先 1v1 动态导师与双循环验算架构',
      en: 'Companion Space · Local-first 1v1 tutor and dual-loop verified solver',
    },
    telemetryLine: {
      zh: `${COMPANION_STARS} ★ · ${COMPANION_FORKS} Forks · ${COMPANION_META?.license ?? 'Apache-2.0'} · 16 位动态导师 · 40 分钟零后端课堂`,
      en: `${COMPANION_STARS} ★ · ${COMPANION_FORKS} Forks · ${COMPANION_META?.license ?? 'Apache-2.0'} · 16 dynamic tutors · 40-min live classroom`,
    },
    summary: {
      zh: '将本地教材与真题转化为 127.0.0.1 隐私优先的 1v1 视频通话课堂，支持复用本机订阅（Antigravity / Codex / Ollama）或单密钥启动，并在核显设备上流畅驱动实时口型与同步白板。',
      en: 'Turns local textbooks and past exams into a privacy-first (127.0.0.1) 1v1 video-call classroom powered by zero-key local subscriptions or a single API key, running smoothly on integrated graphics.',
    },
    mechanisms: [
      {
        zh: '章节树隔离检索（space_id）联动 ItemVerifier 双循环独立验算，先核验数理逻辑再输出分步启发提示。',
        en: 'Tree-routed chapter retrieval feeds a dual-loop ItemVerifier that validates math and logic independently before step-by-step hinting.',
      },
      {
        zh: '语音同步白板通过 mathjs/number AST 白名单解析 <board_param> 关键帧（严格零 eval），支持行级打断追问。',
        en: 'Speech-synced whiteboard evaluates <board_param> keyframes via a zero-eval mathjs AST whitelist with line-level interrupt handling.',
      },
      {
        zh: '双 video 180ms 动作交叉切换配合 Canvas 实时音素口型驱动，衔接可溯源三层学习记忆与 FSRS 间隔复习。',
        en: 'Zero-GPU 180ms dual-video crossfading and real-time Canvas viseme lip-sync connect auditable 3-tier memory to FSRS spaced repetition.',
      },
    ],
    techStack: [
      'Python & FastAPI',
      'React 19 & TypeScript',
      'mathjs AST Whiteboard',
      'Qwen3-TTS & Sherpa-ONNX',
      'FSRS Spaced Repetition',
    ],
    primaryAction: {
      href: COMPANION_META?.liveUrl ?? COMPANION_META?.repoUrl ?? 'https://johnson-durui.github.io/Companion-Space/',
      label: {
        zh: '打开在线交互课堂',
        en: 'Open Live Demo',
      },
    },
    defaultCoupling: 0.56,
    intentRest: { x: 0.16, y: 0.50 },
    nodes: [
      {
        id: 'intent',
        role: 'intent',
        x: 0.16,
        y: 0.50,
        label: { zh: '学习意图吸引子', en: 'Learner Intent' },
        shortLabel: { zh: '学习意图', en: 'Intent' },
      },
      {
        id: 'planner',
        role: 'planner',
        x: 0.36,
        y: 0.24,
        label: { zh: '章节树路由', en: 'Chapter Router' },
        shortLabel: { zh: '章节路由', en: 'Router' },
      },
      {
        id: 'specA',
        role: 'specialist',
        x: 0.58,
        y: 0.20,
        label: { zh: '实时音素导师', en: 'Viseme Tutor' },
        shortLabel: { zh: '音素导师', en: 'Tutor' },
      },
      {
        id: 'specB',
        role: 'specialist',
        x: 0.58,
        y: 0.80,
        label: { zh: '同步函数白板', en: 'Sync Whiteboard' },
        shortLabel: { zh: '同步白板', en: 'Board' },
      },
      {
        id: 'guard',
        role: 'guard',
        x: 0.72,
        y: 0.52,
        label: { zh: 'mathjs AST 白名单', en: 'Zero-eval AST Guard' },
        shortLabel: { zh: 'AST 护栏', en: 'AST Guard' },
      },
      {
        id: 'verifier',
        role: 'verifier',
        x: 0.88,
        y: 0.48,
        label: { zh: '双循环验算 & FSRS', en: 'ItemVerifier & FSRS' },
        shortLabel: { zh: '独立验算', en: 'Verifier' },
      },
    ],
    edges: [
      { from: 'intent', to: 'planner', tone: 'gold', curvature: -0.14, speed: 0.34, packetCount: 2 },
      { from: 'intent', to: 'lagrange', tone: 'gold', curvature: 0.08, speed: 0.42, packetCount: 3 },
      { from: 'planner', to: 'lagrange', tone: 'cyan', curvature: 0.12, speed: 0.38, packetCount: 2 },
      { from: 'lagrange', to: 'specA', tone: 'cyan', curvature: -0.15, speed: 0.45, packetCount: 2 },
      { from: 'lagrange', to: 'specB', tone: 'cyan', curvature: 0.16, speed: 0.41, packetCount: 2 },
      { from: 'specA', to: 'guard', tone: 'cyan', curvature: 0.12, speed: 0.36, packetCount: 2 },
      { from: 'specB', to: 'guard', tone: 'gold', curvature: -0.12, speed: 0.39, packetCount: 2 },
      { from: 'guard', to: 'verifier', tone: 'gold', curvature: -0.06, speed: 0.48, packetCount: 3 },
      { from: 'verifier', to: 'lagrange', tone: 'cyan', curvature: 0.28, speed: 0.29, packetCount: 2 },
    ],
  },
  {
    id: 'apex-cluster',
    tabLabel: {
      zh: `ApexCluster (${APEX_STARS} ★)`,
      en: `ApexCluster (${APEX_STARS} ★)`,
    },
    title: {
      zh: 'ApexCluster · 跨六大厂商三权分立多智能体工程集群',
      en: 'ApexCluster · 6-lab separation-of-powers multi-agent cluster',
    },
    telemetryLine: {
      zh: `${APEX_STARS} ★ · ${APEX_FORKS} Forks · ${APEX_META?.license ?? 'MIT'} · 六大模型生态 · 最高 4x64 并发算力池`,
      en: `${APEX_STARS} ★ · ${APEX_FORKS} Forks · ${APEX_META?.license ?? 'MIT'} · 6 model ecosystems · Up to 4x64 worker fanout`,
    },
    summary: {
      zh: '遵循程序掌权原则编排 Anthropic、OpenAI、Google、xAI、DeepSeek 与 Meta 六大生态：模型文本本身无权推进流水线，必须经异厂交叉评审与不可变沙箱实证回执放行。',
      en: 'Enforces programmatic separation of powers across Anthropic, OpenAI, Google, xAI, DeepSeek, and Meta so model text never advances delivery without cross-vendor review and sandbox test receipts.',
    },
    mechanisms: [
      {
        zh: '子进程自动剥离 *_API_KEY 环境变量以纯净复用本机 Claude Code 与 Codex CLI 订阅，残缺席位透明标注零静默降级。',
        en: 'Strips *_API_KEY variables in child processes to reuse local Claude Code and Codex subscriptions cleanly with zero silent degradation.',
      },
      {
        zh: '执行 W4 至 W1 加权委派与场景路由，在关卡 A 冻结规格契约、架构文档与可交互原型支持编码前独立核验。',
        en: 'Executes W4-to-W1 weighted delegation and scenario routing, freezing contract schemas and an interactive prototype at Gate A.',
      },
      {
        zh: '关卡 B 在 sha256 锁定的非 root Docker 沙箱内完成异厂编码、互审与独立测试验收，输出完整 TRACE 溯源链。',
        en: 'Gate B runs cross-family implementation, peer review, and test verification inside sha256-pinned non-root Docker sandboxes with TRACE provenance.',
      },
    ],
    techStack: [
      'TypeScript 6 & Node.js 22',
      'React 19 & Vite',
      'Immutable Docker Sandbox',
      '6-Provider LLM SDKs',
      'Zod & Ajv Contracts',
    ],
    primaryAction: {
      href: APEX_META?.liveUrl ?? APEX_META?.repoUrl ?? 'https://johnson-durui.github.io/ApexCluster/',
      label: {
        zh: '打开指挥台在线演示',
        en: 'Open Live Demo',
      },
    },
    defaultCoupling: 0.66,
    intentRest: { x: 0.15, y: 0.44 },
    nodes: [
      {
        id: 'intent',
        role: 'intent',
        x: 0.15,
        y: 0.44,
        label: { zh: '产品契约意图', en: 'Contract Intent' },
        shortLabel: { zh: '契约意图', en: 'Intent' },
      },
      {
        id: 'planner',
        role: 'planner',
        x: 0.35,
        y: 0.22,
        label: { zh: 'W4 主控加权路由', en: 'W4 Weighted Router' },
        shortLabel: { zh: 'W4 主控', en: 'W4 Lead' },
      },
      {
        id: 'specA',
        role: 'specialist',
        x: 0.56,
        y: 0.19,
        label: { zh: '关卡 A 原型冻结', en: 'Gate A Prototype' },
        shortLabel: { zh: '关卡 A', en: 'Gate A' },
      },
      {
        id: 'specB',
        role: 'specialist',
        x: 0.57,
        y: 0.81,
        label: { zh: '六厂异构编码池', en: '6-Lab Worker Pool' },
        shortLabel: { zh: '异厂池', en: '6-Lab Pool' },
      },
      {
        id: 'guard',
        role: 'guard',
        x: 0.73,
        y: 0.46,
        label: { zh: '订阅隔离与互审墙', en: 'Env & Cross-Review' },
        shortLabel: { zh: '异厂互审', en: 'Cross-Audit' },
      },
      {
        id: 'verifier',
        role: 'verifier',
        x: 0.89,
        y: 0.52,
        label: { zh: 'Docker 关卡 B 签收', en: 'Docker Gate B TRACE' },
        shortLabel: { zh: '关卡 B', en: 'Gate B' },
      },
    ],
    edges: [
      { from: 'intent', to: 'planner', tone: 'gold', curvature: -0.12, speed: 0.40, packetCount: 3 },
      { from: 'intent', to: 'lagrange', tone: 'gold', curvature: 0.10, speed: 0.44, packetCount: 2 },
      { from: 'planner', to: 'lagrange', tone: 'cyan', curvature: 0.14, speed: 0.46, packetCount: 3 },
      { from: 'lagrange', to: 'specA', tone: 'gold', curvature: -0.18, speed: 0.39, packetCount: 2 },
      { from: 'lagrange', to: 'specB', tone: 'cyan', curvature: 0.18, speed: 0.50, packetCount: 3 },
      { from: 'specA', to: 'guard', tone: 'gold', curvature: 0.10, speed: 0.37, packetCount: 2 },
      { from: 'specB', to: 'guard', tone: 'cyan', curvature: -0.14, speed: 0.47, packetCount: 3 },
      { from: 'guard', to: 'verifier', tone: 'cyan', curvature: 0.08, speed: 0.52, packetCount: 3 },
      { from: 'verifier', to: 'lagrange', tone: 'gold', curvature: 0.30, speed: 0.31, packetCount: 2 },
    ],
  },
  {
    id: 'cognitive-lagrange-point',
    tabLabel: {
      zh: 'Cognitive-Lagrange-Point',
      en: 'Cognitive-Lagrange-Point',
    },
    title: {
      zh: '认知拉格朗日点 · 双引擎两难筛查与未来时间线模拟器',
      en: 'Cognitive Lagrange Point · Dual-engine dilemma sieve and timeline simulator',
    },
    telemetryLine: {
      zh: '公开开源仓库 · MIT · 三幕式突破协议 · 四档思考深度原地无损升档',
      en: 'Public Repo · MIT · 3-act protocol · 4 lossless reasoning upgrade tiers',
    },
    summary: {
      zh: '面向高转换成本战略与人生两难决策：先区分公理锁死的真拉格朗日平衡与信息缺失的伪 50:50 僵局，再挖掘低成本可逆第三路径并模拟带止损信号灯的未来分支。',
      en: 'Separates genuine axiomatic Lagrange equilibria from information-starved pseudo-50:50 deadlocks, synthesizes low-cost reversible Third Paths, and simulates stop-loss-guarded timelines.',
    },
    mechanisms: [
      {
        zh: 'Engine A 运行三层结构筛子：多量级事实注入、最多 7 种哲学立场力矩对抗与跨语境重述稳定性检验。',
        en: 'Engine A runs three structural sieves across multi-magnitude info injection, up to 7 philosophical stance torques, and cross-context reframing.',
      },
      {
        zh: 'Engine B 识别认知盲区并生成可逆第三条路，支持 quick / deep / pro / ultra 四档预算原地无损升档。',
        en: 'Engine B uncovers reversible Third Paths with lossless in-place upgrades across quick, deep, pro, and ultra reasoning tiers.',
      },
      {
        zh: '第三幕经 Monte Carlo 多代理碰撞模拟顺风、平稳、逆风时间线，联动 fpdf2 输出完整故事板与一页决策版 PDF。',
        en: 'Act 3 simulates Tailwind, Steady, and Headwind forks via Monte Carlo agent collisions and publishes dual-track fpdf2 reports.',
      },
    ],
    techStack: [
      'Python 3.11 & FastAPI SSE',
      'Canvas 2D / PixiJS / Three.js',
      'Monte Carlo Multi-Agent',
      'SQLite State Store',
      'fpdf2 Dual Publisher',
    ],
    primaryAction: {
      href: LAGRANGE_META?.repoUrl ?? 'https://github.com/Johnson-Durui/Cognitive-Lagrange-Point',
      label: {
        zh: '访问 GitHub 仓库',
        en: 'View on GitHub',
      },
    },
    defaultCoupling: 0.50,
    intentRest: { x: 0.17, y: 0.54 },
    nodes: [
      {
        id: 'intent',
        role: 'intent',
        x: 0.17,
        y: 0.54,
        label: { zh: '价值权重吸引子', en: 'Value Attractor' },
        shortLabel: { zh: '价值吸引', en: 'Values' },
      },
      {
        id: 'planner',
        role: 'planner',
        x: 0.37,
        y: 0.23,
        label: { zh: 'Engine A 三道筛', en: 'Engine A 3-Sieve' },
        shortLabel: { zh: '三道筛', en: 'Engine A' },
      },
      {
        id: 'specA',
        role: 'specialist',
        x: 0.59,
        y: 0.21,
        label: { zh: '7 立场力矩对抗', en: '7-Stance Torque' },
        shortLabel: { zh: '立场对抗', en: '7-Stance' },
      },
      {
        id: 'specB',
        role: 'specialist',
        x: 0.59,
        y: 0.79,
        label: { zh: 'Engine B 第三路径', en: 'Third-Path Synth' },
        shortLabel: { zh: '第三路径', en: 'Engine B' },
      },
      {
        id: 'guard',
        role: 'guard',
        x: 0.74,
        y: 0.50,
        label: { zh: '无损升档单调锁', en: 'Monotonic Tier Lock' },
        shortLabel: { zh: '升档锁', en: 'Tier Lock' },
      },
      {
        id: 'verifier',
        role: 'verifier',
        x: 0.89,
        y: 0.49,
        label: { zh: 'Monte Carlo 止损核验', en: 'Monte Carlo Stop-Loss' },
        shortLabel: { zh: '止损核验', en: 'Stop-Loss' },
      },
    ],
    edges: [
      { from: 'intent', to: 'planner', tone: 'gold', curvature: -0.16, speed: 0.33, packetCount: 2 },
      { from: 'intent', to: 'lagrange', tone: 'gold', curvature: 0.06, speed: 0.39, packetCount: 3 },
      { from: 'planner', to: 'lagrange', tone: 'cyan', curvature: 0.12, speed: 0.36, packetCount: 2 },
      { from: 'lagrange', to: 'specA', tone: 'cyan', curvature: -0.16, speed: 0.42, packetCount: 2 },
      { from: 'lagrange', to: 'specB', tone: 'gold', curvature: 0.16, speed: 0.40, packetCount: 3 },
      { from: 'specA', to: 'guard', tone: 'cyan', curvature: 0.11, speed: 0.35, packetCount: 2 },
      { from: 'specB', to: 'guard', tone: 'gold', curvature: -0.11, speed: 0.38, packetCount: 2 },
      { from: 'guard', to: 'verifier', tone: 'cyan', curvature: -0.05, speed: 0.45, packetCount: 3 },
      { from: 'verifier', to: 'lagrange', tone: 'gold', curvature: 0.26, speed: 0.28, packetCount: 2 },
    ],
  },
  {
    id: 'meta-dev-agent',
    tabLabel: {
      zh: 'Meta-Dev-Agent',
      en: 'Meta-Dev-Agent',
    },
    title: {
      zh: 'Meta-Dev-Agent · LEGB AST 护栏与死锁仲裁自愈工场',
      en: 'Meta-Dev-Agent · LEGB AST-guarded and self-healing software factory',
    },
    telemetryLine: {
      zh: '公开开源仓库 · MIT · 五角色闭环 · deadlock_index >= 0.70 量化仲裁',
      en: 'Public Repo · MIT · 5-role loop · Quantitative arbiter at deadlock >= 0.70',
    },
    summary: {
      zh: '使用结构化 TurnEnvelope 串联 PM、DEV、QA、Arbiter 与 Judge 五类角色，闭环执行澄清、架构矩阵、代码生成、词法作用域 AST 防护、沙盒单测自愈与 Git 归档。',
      en: 'Coordinates PM, DEV, QA, Arbiter, and Judge agents via structured TurnEnvelope contracts across clarification, design, LEGB AST static analysis, pytest self-healing, and Git release.',
    },
    mechanisms: [
      {
        zh: '当 DEV 与 QA 争论触发 deadlock_index >= 0.70 时启动 10 维论点评分与 Brier 校准仲裁，将败方有效警告转为强制护栏。',
        en: 'Activates a 10-dimensional Brier-calibrated Arbiter when deadlock_index >= 0.70, converting valid losing warnings into mandatory guardrails.',
      },
      {
        zh: '内置遵循 Python LEGB 作用域的静态 AST 拦截器，精准阻断内置阻塞 input() 与 ../ 路径穿越且不误伤对象方法。',
        en: 'Enforces a Python LEGB scope-aware AST static guard that blocks builtin input() hangs and ../ path traversal without false positives on methods.',
      },
      {
        zh: '子进程沙盒（stdin=DEVNULL）自动路由 pytest 自愈循环，残留 Blocker 或测试非零退出一律阻断 NO-GO。',
        en: 'Isolated subprocess runner drives multi-round pytest error-reflection self-healing and enforces a strict NO-GO commit gate.',
      },
    ],
    techStack: [
      'Python 3.10+',
      'LEGB AST Static Guard',
      'Quantitative Brier Arbiter',
      'Subprocess Sandbox',
      'Pytest Self-Healing & Git',
    ],
    primaryAction: {
      href: METADEV_META?.repoUrl ?? 'https://github.com/Johnson-Durui/Meta-Dev-Agent',
      label: {
        zh: '访问 GitHub 仓库',
        en: 'View on GitHub',
      },
    },
    defaultCoupling: 0.72,
    intentRest: { x: 0.15, y: 0.48 },
    nodes: [
      {
        id: 'intent',
        role: 'intent',
        x: 0.15,
        y: 0.48,
        label: { zh: 'TurnEnvelope 需求', en: 'TurnEnvelope Spec' },
        shortLabel: { zh: '需求契约', en: 'Envelope' },
      },
      {
        id: 'planner',
        role: 'planner',
        x: 0.35,
        y: 0.25,
        label: { zh: 'PM 架构矩阵', en: 'PM Matrix Planner' },
        shortLabel: { zh: 'PM 矩阵', en: 'PM Plan' },
      },
      {
        id: 'specA',
        role: 'specialist',
        x: 0.56,
        y: 0.22,
        label: { zh: 'DEV ⇄ QA 自愈环', en: 'DEV & QA Loop' },
        shortLabel: { zh: 'DEV/QA', en: 'DEV/QA' },
      },
      {
        id: 'specB',
        role: 'specialist',
        x: 0.57,
        y: 0.78,
        label: { zh: 'Arbiter 死锁裁决', en: 'Deadlock Arbiter' },
        shortLabel: { zh: '死锁仲裁', en: 'Arbiter' },
      },
      {
        id: 'guard',
        role: 'guard',
        x: 0.74,
        y: 0.47,
        label: { zh: 'LEGB AST 静态护栏', en: 'LEGB AST Guard' },
        shortLabel: { zh: 'LEGB 护栏', en: 'LEGB AST' },
      },
      {
        id: 'verifier',
        role: 'verifier',
        x: 0.89,
        y: 0.51,
        label: { zh: 'Judge 单测门禁', en: 'Judge Pytest Gate' },
        shortLabel: { zh: '单测门禁', en: 'Pytest Gate' },
      },
    ],
    edges: [
      { from: 'intent', to: 'planner', tone: 'gold', curvature: -0.14, speed: 0.38, packetCount: 2 },
      { from: 'intent', to: 'lagrange', tone: 'gold', curvature: 0.08, speed: 0.42, packetCount: 2 },
      { from: 'planner', to: 'lagrange', tone: 'cyan', curvature: 0.12, speed: 0.44, packetCount: 2 },
      { from: 'lagrange', to: 'specA', tone: 'cyan', curvature: -0.16, speed: 0.49, packetCount: 3 },
      { from: 'lagrange', to: 'specB', tone: 'gold', curvature: 0.16, speed: 0.43, packetCount: 2 },
      { from: 'specA', to: 'guard', tone: 'cyan', curvature: 0.13, speed: 0.46, packetCount: 3 },
      { from: 'specB', to: 'guard', tone: 'gold', curvature: -0.13, speed: 0.41, packetCount: 2 },
      { from: 'guard', to: 'verifier', tone: 'gold', curvature: -0.07, speed: 0.51, packetCount: 3 },
      { from: 'verifier', to: 'lagrange', tone: 'cyan', curvature: 0.29, speed: 0.34, packetCount: 2 },
    ],
  },
  {
    id: 'tuiyanju-viralforge',
    tabLabel: {
      zh: 'tuiyanju & ViralForge',
      en: 'tuiyanju & ViralForge',
    },
    title: {
      zh: '推演局 2.0 与 ViralForge AI · 物理上下文隔离与实时 SSE 编排',
      en: 'Tuiyanju 2.0 & ViralForge AI · Context isolation and 7-agent SSE pipelines',
    },
    telemetryLine: {
      zh: '双公开开源仓库 · MIT · asyncio 隔离暗房 · 100 分契约评测与精确预算守恒',
      en: 'Dual Public Repos · MIT · Isolated dark-rooms · 100-pt evals & exact budget math',
    },
    summary: {
      zh: '分别针对多方利益认知推演（tuiyanju）与多渠道增长战役（viralforge-ai），根除单条提示词角色串味与预算切分浮点舍入漂移。',
      en: 'Pairs two domain-specialized SSE multi-agent engines designed to eliminate single-prompt roleplay bleed (tuiyanju) and budget rounding drift (viralforge-ai).',
    },
    mechanisms: [
      {
        zh: 'tuiyanju 在物理隔离的独立上下文窗口内并发执行暗房独白，各角色仅见议题与自身筹码画像，再进入圆桌反驳。',
        en: 'tuiyanju runs concurrent asyncio dark-room monologues in isolated context windows before cross-examination and 2x2 power synthesis.',
      },
      {
        zh: '80ms 流式 DOM 渲染节流保留折叠面板状态，AbortController 断连即时取消上游异步协程，并附 100 分制自动评测集。',
        en: '80ms throttled streaming UI preserves open disclosures, cancels upstream coroutines on abort, and validates against a 100-point rubric.',
      },
      {
        zh: 'ViralForge AI 以 Next.js 15 + FastAPI Turborepo 串联 7 位专职智能体，采用最大余额法保障多渠道整数预算严格守恒。',
        en: 'ViralForge AI chains 7 specialized agents in a Next.js 15 and FastAPI Turborepo using largest-remainder integer budget conservation.',
      },
    ],
    techStack: [
      'Python & FastAPI SSE',
      'Asyncio Context Isolation',
      'Next.js 15 & React 19',
      'Pydantic v2 Rubric Evals',
      'Turborepo Monorepo',
    ],
    primaryAction: {
      href: TUIYANJU_META?.repoUrl ?? 'https://github.com/Johnson-Durui/tuiyanju',
      label: {
        zh: '访问 tuiyanju 仓库',
        en: 'View on GitHub',
      },
    },
    defaultCoupling: 0.60,
    intentRest: { x: 0.16, y: 0.51 },
    nodes: [
      {
        id: 'intent',
        role: 'intent',
        x: 0.16,
        y: 0.51,
        label: { zh: '议题与战役简报', en: 'Topic & Brief' },
        shortLabel: { zh: '议题简报', en: 'Brief' },
      },
      {
        id: 'planner',
        role: 'planner',
        x: 0.36,
        y: 0.23,
        label: { zh: '动态利益方选角', en: 'Stakeholder Casting' },
        shortLabel: { zh: '动态选角', en: 'Casting' },
      },
      {
        id: 'specA',
        role: 'specialist',
        x: 0.57,
        y: 0.20,
        label: { zh: '并发隔离暗房', en: 'Isolated Dark-Rooms' },
        shortLabel: { zh: '隔离暗房', en: 'Dark-Rooms' },
      },
      {
        id: 'specB',
        role: 'specialist',
        x: 0.58,
        y: 0.80,
        label: { zh: '7 角色 SSE 接力', en: '7-Agent SSE Relay' },
        shortLabel: { zh: 'SSE 接力', en: '7-Agent SSE' },
      },
      {
        id: 'guard',
        role: 'guard',
        x: 0.74,
        y: 0.49,
        label: { zh: '无串味上下文墙', en: 'Context Firewall' },
        shortLabel: { zh: '上下文墙', en: 'Firewall' },
      },
      {
        id: 'verifier',
        role: 'verifier',
        x: 0.89,
        y: 0.49,
        label: { zh: '100 分评测 & 守恒', en: 'Rubric & Budget Gate' },
        shortLabel: { zh: '契约评测', en: 'Eval Gate' },
      },
    ],
    edges: [
      { from: 'intent', to: 'planner', tone: 'gold', curvature: -0.14, speed: 0.36, packetCount: 2 },
      { from: 'intent', to: 'lagrange', tone: 'gold', curvature: 0.09, speed: 0.41, packetCount: 2 },
      { from: 'planner', to: 'lagrange', tone: 'cyan', curvature: 0.13, speed: 0.40, packetCount: 2 },
      { from: 'lagrange', to: 'specA', tone: 'cyan', curvature: -0.17, speed: 0.47, packetCount: 3 },
      { from: 'lagrange', to: 'specB', tone: 'gold', curvature: 0.17, speed: 0.44, packetCount: 3 },
      { from: 'specA', to: 'guard', tone: 'cyan', curvature: 0.12, speed: 0.40, packetCount: 2 },
      { from: 'specB', to: 'guard', tone: 'gold', curvature: -0.12, speed: 0.42, packetCount: 2 },
      { from: 'guard', to: 'verifier', tone: 'cyan', curvature: -0.06, speed: 0.48, packetCount: 3 },
      { from: 'verifier', to: 'lagrange', tone: 'gold', curvature: 0.27, speed: 0.30, packetCount: 2 },
    ],
  },
];

interface Point2D {
  x: number;
  y: number;
}

function evalCubicBezier(
  p0: Point2D,
  p1: Point2D,
  p2: Point2D,
  p3: Point2D,
  u: number,
): Point2D {
  const inv = 1 - u;
  const inv2 = inv * inv;
  const inv3 = inv2 * inv;
  const u2 = u * u;
  const u3 = u2 * u;
  return {
    x: inv3 * p0.x + 3 * inv2 * u * p1.x + 3 * inv * u2 * p2.x + u3 * p3.x,
    y: inv3 * p0.y + 3 * inv2 * u * p1.y + 3 * inv * u2 * p2.y + u3 * p3.y,
  };
}

function computeControlPoints(
  from: Point2D,
  to: Point2D,
  curvature: number,
): { p1: Point2D; p2: Point2D } {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  const offset = len * curvature;

  return {
    p1: {
      x: from.x + dx * 0.34 + nx * offset,
      y: from.y + dy * 0.34 + ny * offset,
    },
    p2: {
      x: from.x + dx * 0.68 + nx * offset,
      y: from.y + dy * 0.68 + ny * offset,
    },
  };
}

function solveEquilibriumMetrics(
  preset: AgentArchitecturePreset,
  intentPos: Point2D,
  coupling: number,
  orbitalPhaseSec: number,
  reducedMotion: boolean,
): {
  lagrange: Point2D;
  coherence: number;
  swarmCentroid: Point2D;
  verifierPos: Point2D;
  guardPos: Point2D;
} {
  const planner = preset.nodes.find((n) => n.id === 'planner') ?? preset.nodes[1];
  const specA = preset.nodes.find((n) => n.id === 'specA') ?? preset.nodes[2];
  const specB = preset.nodes.find((n) => n.id === 'specB') ?? preset.nodes[3];
  const guard = preset.nodes.find((n) => n.id === 'guard') ?? preset.nodes[4];
  const verifier = preset.nodes.find((n) => n.id === 'verifier') ?? preset.nodes[5];

  const swarmCentroid: Point2D = {
    x: (planner.x + specA.x + specB.x) / 3,
    y: (planner.y + specA.y + specB.y) / 3,
  };
  const guardPos: Point2D = { x: guard.x, y: guard.y };
  const verifierPos: Point2D = { x: verifier.x, y: verifier.y };

  // M10 weighted gravitational attractors (M1 Human Intent, M2 Swarm, M3 Verifier + Guard)
  const w1 = 1.18 - 0.72 * coupling;
  const w2 = 0.46 + 0.88 * coupling;
  const w3 = 0.58 + 0.32 * coupling;
  const wg = 0.34 + 0.24 * coupling;
  const wSum = w1 + w2 + w3 + wg;

  const orbitalX = reducedMotion ? 0 : Math.cos(orbitalPhaseSec * 1.15) * 0.006;
  const orbitalY = reducedMotion ? 0 : Math.sin(orbitalPhaseSec * 1.42) * 0.006;

  const lx = clamp(
    (w1 * intentPos.x + w2 * swarmCentroid.x + w3 * verifierPos.x + wg * guardPos.x) / wSum +
      orbitalX,
    0.28,
    0.70,
  );
  const ly = clamp(
    (w1 * intentPos.y + w2 * swarmCentroid.y + w3 * verifierPos.y + wg * guardPos.y) / wSum +
      orbitalY,
    0.26,
    0.74,
  );

  const d1 = w1 * Math.hypot(lx - intentPos.x, ly - intentPos.y);
  const d2 = w2 * Math.hypot(lx - swarmCentroid.x, ly - swarmCentroid.y);
  const d3 = w3 * Math.hypot(lx - verifierPos.x, ly - verifierPos.y);
  const mean = (d1 + d2 + d3) / 3;
  const variance = ((d1 - mean) ** 2 + (d2 - mean) ** 2 + (d3 - mean) ** 2) / 3;
  const sigma = Math.sqrt(variance);
  const coherence = clamp(1 - sigma / 0.38, 0.72, 0.996);

  return {
    lagrange: { x: lx, y: ly },
    coherence,
    swarmCentroid,
    verifierPos,
    guardPos,
  };
}

export function AgentSystemsSection({ locale }: AgentSystemsSectionProps) {
  const reducedMotion = useReducedMotion();
  const sliderId = useId();

  const [activePresetId, setActivePresetId] = useState<AgentPresetId>('companion-space');
  const activePreset = useMemo(
    () => AGENT_PRESETS.find((item) => item.id === activePresetId) ?? AGENT_PRESETS[0],
    [activePresetId],
  );

  const [coupling, setCoupling] = useState<number>(AGENT_PRESETS[0].defaultCoupling);
  const [intentPos, setIntentPos] = useState<Point2D>(AGENT_PRESETS[0].intentRest);
  const [isDraggingIntent, setIsDraggingIntent] = useState<boolean>(false);
  const [isHoveringIntent, setIsHoveringIntent] = useState<boolean>(false);
  const [readout, setReadout] = useState<{ lx: number; ly: number; coherence: number }>(() => {
    const initial = solveEquilibriumMetrics(
      AGENT_PRESETS[0],
      AGENT_PRESETS[0].intentRest,
      AGENT_PRESETS[0].defaultCoupling,
      0,
      true,
    );
    return {
      lx: initial.lagrange.x,
      ly: initial.lagrange.y,
      coherence: initial.coherence,
    };
  });

  const sectionRef = useRef<HTMLElement | null>(null);
  const stageBoxRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const inViewRef = useRef<boolean>(false);
  const sizeRef = useRef<{ width: number; height: number; dpr: number }>({
    width: 820,
    height: 460,
    dpr: 1,
  });
  const simRef = useRef<{
    preset: AgentArchitecturePreset;
    locale: Locale;
    coupling: number;
    intent: Point2D;
    currentLagrange: Point2D;
    dragging: boolean;
    hovering: boolean;
    activePointerId: number | null;
    dragBounds: DOMRect | null;
    simTime: number;
    lastReadoutPush: number;
  }>({
    preset: activePreset,
    locale,
    coupling,
    intent: intentPos,
    currentLagrange: { x: readout.lx, y: readout.ly },
    dragging: false,
    hovering: false,
    activePointerId: null,
    dragBounds: null,
    simTime: 1.25,
    lastReadoutPush: 0,
  });

  const tabOptions: readonly SegmentedTabOption<AgentPresetId>[] = useMemo(
    () =>
      AGENT_PRESETS.map((preset) => ({
        value: preset.id,
        label: pick(preset.tabLabel, locale),
      })),
    [locale],
  );

  const renderCanvasFrame = useCallback(
    (dt: number, isReduced: boolean) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const { width, height, dpr } = sizeRef.current;
      if (width <= 2 || height <= 2) return;

      const state = simRef.current;
      if (!isReduced) {
        state.simTime += dt;
      }

      const solved = solveEquilibriumMetrics(
        state.preset,
        state.intent,
        state.coupling,
        state.simTime,
        isReduced,
      );

      if (isReduced) {
        state.currentLagrange = solved.lagrange;
      } else {
        const alpha = 1 - Math.exp(-10.5 * Math.max(dt, 1 / 120));
        const nx = state.currentLagrange.x + (solved.lagrange.x - state.currentLagrange.x) * alpha;
        const ny = state.currentLagrange.y + (solved.lagrange.y - state.currentLagrange.y) * alpha;
        state.currentLagrange = {
          x: Math.abs(solved.lagrange.x - nx) < 0.00025 ? solved.lagrange.x : nx,
          y: Math.abs(solved.lagrange.y - ny) < 0.00025 ? solved.lagrange.y : ny,
        };
      }

      const compact = width < 560;
      const padX = compact ? 26 : 44;
      const padY = compact ? 30 : 38;
      const innerW = Math.max(120, width - padX * 2);
      const innerH = Math.max(120, height - padY * 2);

      const toPx = (pt: Point2D): Point2D => ({
        x: padX + pt.x * innerW,
        y: padY + pt.y * innerH,
      });

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Crisp Photonic Daylight vector topology plate
      const sheetGrad = ctx.createLinearGradient(0, 0, 0, height);
      sheetGrad.addColorStop(0, '#FFFFFF');
      sheetGrad.addColorStop(1, '#F6F9FE');
      ctx.fillStyle = sheetGrad;
      ctx.fillRect(0, 0, width, height);

      // Subtle architectural coordinate lattice
      ctx.strokeStyle = 'rgba(11, 19, 36, 0.06)';
      ctx.lineWidth = 1;
      const gridStep = compact ? 56 : 72;
      ctx.beginPath();
      for (let gx = padX; gx <= width - padX + 1; gx += gridStep) {
        ctx.moveTo(Math.round(gx) + 0.5, padY * 0.5);
        ctx.lineTo(Math.round(gx) + 0.5, height - padY * 0.5);
      }
      for (let gy = padY; gy <= height - padY + 1; gy += gridStep) {
        ctx.moveTo(padX * 0.5, Math.round(gy) + 0.5);
        ctx.lineTo(width - padX * 0.5, Math.round(gy) + 0.5);
      }
      ctx.stroke();

      const nodePositions = new Map<string, Point2D>();
      for (const node of state.preset.nodes) {
        if (node.id === 'intent') {
          nodePositions.set(node.id, toPx(state.intent));
        } else {
          nodePositions.set(node.id, toPx({ x: node.x, y: node.y }));
        }
      }
      const lagrangePx = toPx(state.currentLagrange);
      nodePositions.set('lagrange', lagrangePx);

      // Equipotential Lagrange saddle contours around L*
      const baseRing = compact ? 22 : 30;
      for (let ring = 1; ring <= 3; ring += 1) {
        const rx = baseRing * ring * (1.06 + state.coupling * 0.14);
        const ry = baseRing * ring * 0.76;
        ctx.beginPath();
        ctx.ellipse(lagrangePx.x, lagrangePx.y, rx, ry, -0.18, 0, Math.PI * 2);
        ctx.strokeStyle =
          ring === 1
            ? 'rgba(0, 102, 184, 0.24)'
            : ring === 2
              ? 'rgba(158, 88, 0, 0.22)'
              : 'rgba(11, 19, 36, 0.10)';
        ctx.setLineDash(ring === 2 ? [4, 5] : []);
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Soft daylight prism aura at L*
      const lGlow = ctx.createRadialGradient(
        lagrangePx.x,
        lagrangePx.y,
        2,
        lagrangePx.x,
        lagrangePx.y,
        compact ? 48 : 68,
      );
      lGlow.addColorStop(0, 'rgba(2, 132, 199, 0.15)');
      lGlow.addColorStop(0.48, 'rgba(200, 116, 10, 0.08)');
      lGlow.addColorStop(1, 'rgba(246, 249, 254, 0)');
      ctx.fillStyle = lGlow;
      ctx.beginPath();
      ctx.arc(lagrangePx.x, lagrangePx.y, compact ? 48 : 68, 0, Math.PI * 2);
      ctx.fill();

      // Gravitational tension hairlines connecting M1, Swarm Centroid, Verifier -> L*
      const swarmPx = toPx(solved.swarmCentroid);
      const verifierPx = nodePositions.get('verifier') ?? toPx(solved.verifierPos);
      const intentPx = nodePositions.get('intent') ?? toPx(state.intent);

      ctx.save();
      ctx.setLineDash([3, 5]);
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(200, 116, 10, 0.36)';
      ctx.beginPath();
      ctx.moveTo(intentPx.x, intentPx.y);
      ctx.lineTo(lagrangePx.x, lagrangePx.y);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(0, 102, 184, 0.26)';
      ctx.beginPath();
      ctx.moveTo(swarmPx.x, swarmPx.y);
      ctx.lineTo(lagrangePx.x, lagrangePx.y);
      ctx.moveTo(verifierPx.x, verifierPx.y);
      ctx.lineTo(lagrangePx.x, lagrangePx.y);
      ctx.stroke();
      ctx.restore();

      // Directed Cubic-Bezier DAG splines & streaming telemetry packets
      for (let eIdx = 0; eIdx < state.preset.edges.length; eIdx += 1) {
        const edge = state.preset.edges[eIdx];
        const p0 = nodePositions.get(edge.from);
        const p3 = nodePositions.get(edge.to);
        if (!p0 || !p3) continue;

        const { p1, p2 } = computeControlPoints(p0, p3, edge.curvature);
        const isGold = edge.tone === 'gold';

        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
        ctx.strokeStyle = isGold
          ? 'rgba(200, 116, 10, 0.34)'
          : 'rgba(2, 132, 199, 0.30)';
        ctx.lineWidth = 1.45;
        ctx.stroke();

        const speedScale = 0.72 + state.coupling * 0.56;
        for (let m = 0; m < edge.packetCount; m += 1) {
          const phaseOffset = m / edge.packetCount + eIdx * 0.13;
          const u = ((state.simTime * edge.speed * speedScale) + phaseOffset) % 1;
          const head = evalCubicBezier(p0, p1, p2, p3, u);
          const tailU = Math.max(0, u - 0.045);
          const tail = evalCubicBezier(p0, p1, p2, p3, tailU);

          // Short coherent wake segment
          ctx.beginPath();
          ctx.moveTo(tail.x, tail.y);
          ctx.lineTo(head.x, head.y);
          ctx.strokeStyle = isGold
            ? 'rgba(200, 116, 10, 0.86)'
            : 'rgba(0, 102, 184, 0.86)';
          ctx.lineWidth = 2.3;
          ctx.lineCap = 'round';
          ctx.stroke();

          // Packet halo + high-contrast photonic core
          ctx.beginPath();
          ctx.arc(head.x, head.y, 5.2, 0, Math.PI * 2);
          ctx.fillStyle = isGold
            ? 'rgba(200, 116, 10, 0.18)'
            : 'rgba(2, 132, 199, 0.18)';
          ctx.fill();

          ctx.beginPath();
          ctx.arc(head.x, head.y, 2.4, 0, Math.PI * 2);
          ctx.fillStyle = isGold ? '#C8740A' : '#0066B8';
          ctx.fill();
        }
      }

      // Draw L* saddle-point crosshair & crystal node
      const crossArm = compact ? 15 : 19;
      ctx.save();
      ctx.strokeStyle = 'rgba(158, 88, 0, 0.45)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(lagrangePx.x - crossArm, lagrangePx.y);
      ctx.lineTo(lagrangePx.x + crossArm, lagrangePx.y);
      ctx.moveTo(lagrangePx.x, lagrangePx.y - crossArm);
      ctx.lineTo(lagrangePx.x, lagrangePx.y + crossArm);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.shadowColor = 'rgba(15, 28, 58, 0.14)';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(lagrangePx.x, lagrangePx.y, compact ? 9 : 11, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#0066B8';
      ctx.stroke();
      ctx.restore();

      ctx.beginPath();
      ctx.arc(lagrangePx.x, lagrangePx.y, 3.8, 0, Math.PI * 2);
      ctx.fillStyle = '#C8740A';
      ctx.fill();

      const lagrangeLabel = state.locale === 'zh' ? 'L* 平衡鞍点' : 'L* Equilibrium';
      ctx.save();
      ctx.font = '600 14px "Space Grotesk", "Noto Sans SC", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
      ctx.strokeText(lagrangeLabel, lagrangePx.x, lagrangePx.y - (compact ? 14 : 16));
      ctx.fillStyle = '#0B1324';
      ctx.fillText(lagrangeLabel, lagrangePx.x, lagrangePx.y - (compact ? 14 : 16));
      ctx.restore();

      // Draw architectural nodes
      for (const node of state.preset.nodes) {
        const pt = nodePositions.get(node.id);
        if (!pt) continue;

        const isIntent = node.role === 'intent';
        const isGuard = node.role === 'guard';
        const isVerifier = node.role === 'verifier';

        const strokeColor = isIntent
          ? '#C8740A'
          : isGuard
            ? '#9E5800'
            : isVerifier
              ? '#0066B8'
              : '#0284C7';

        const baseRadius = isIntent ? (compact ? 11 : 13) : compact ? 7.5 : 9;

        if (isIntent) {
          // Tactile drag target halo around Human Intent Attractor
          const outerR = state.dragging
            ? baseRadius + 10
            : state.hovering
              ? baseRadius + 8
              : baseRadius + 5;
          ctx.save();
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, outerR, 0, Math.PI * 2);
          if (state.dragging || state.hovering) {
            ctx.fillStyle = 'rgba(200, 116, 10, 0.09)';
            ctx.fill();
          }
          ctx.strokeStyle = state.dragging
            ? 'rgba(158, 88, 0, 0.85)'
            : 'rgba(200, 116, 10, 0.48)';
          ctx.lineWidth = 1.25;
          ctx.setLineDash([3, 3]);
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.shadowColor = 'rgba(15, 28, 58, 0.12)';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, baseRadius, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = isIntent ? 2.3 : 1.8;
        ctx.strokeStyle = strokeColor;
        ctx.stroke();
        ctx.restore();

        ctx.beginPath();
        ctx.arc(pt.x, pt.y, isIntent ? 4.3 : 3.1, 0, Math.PI * 2);
        ctx.fillStyle = strokeColor;
        ctx.fill();

        ctx.save();
        const labelText = compact
          ? pick(node.shortLabel, state.locale)
          : pick(node.label, state.locale);
        const placeAbove = node.role === 'guard' ? false : node.y < 0.50;
        ctx.font = `${isIntent ? 600 : 500} 14px "Space Grotesk", "Noto Sans SC", system-ui, sans-serif`;
        ctx.textAlign =
          node.x < 0.22 ? 'left' : node.x > 0.80 ? 'right' : 'center';
        ctx.textBaseline = placeAbove ? 'bottom' : 'top';

        const labelX =
          node.x < 0.22
            ? pt.x - 6
            : node.x > 0.80
              ? pt.x + 6
              : pt.x;
        const labelY = placeAbove
          ? pt.y - (baseRadius + 7)
          : pt.y + (baseRadius + 7);
        ctx.lineJoin = 'round';
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
        ctx.strokeText(labelText, labelX, labelY);
        ctx.fillStyle = isIntent || isVerifier ? '#0B1324' : '#334155';
        ctx.fillText(labelText, labelX, labelY);
        ctx.restore();
      }

      ctx.restore();

      const nowMs = typeof performance !== 'undefined' ? performance.now() : 0;
      if (nowMs - state.lastReadoutPush > 90) {
        state.lastReadoutPush = nowMs;
        setReadout((prev) => {
          if (
            Math.abs(prev.lx - state.currentLagrange.x) < 0.002 &&
            Math.abs(prev.ly - state.currentLagrange.y) < 0.002 &&
            Math.abs(prev.coherence - solved.coherence) < 0.002
          ) {
            return prev;
          }
          return {
            lx: state.currentLagrange.x,
            ly: state.currentLagrange.y,
            coherence: solved.coherence,
          };
        });
      }
    },
    [],
  );

  // Sync React state into mutable simulation ref & render immediately on state change
  useEffect(() => {
    simRef.current.preset = activePreset;
    simRef.current.locale = locale;
    simRef.current.coupling = coupling;
    simRef.current.intent = intentPos;
    simRef.current.dragging = isDraggingIntent;
    simRef.current.hovering = isHoveringIntent;

    renderCanvasFrame(0, reducedMotion);
    if (!reducedMotion && inViewRef.current) {
      frameBus.wake();
    }
  }, [
    activePreset,
    coupling,
    intentPos,
    isDraggingIntent,
    isHoveringIntent,
    locale,
    reducedMotion,
    renderCanvasFrame,
  ]);

  // ResizeObserver for DPR-capped Canvas (zero layout thrash inside rAF)
  useEffect(() => {
    const stageBox = stageBoxRef.current;
    const canvas = canvasRef.current;
    if (!stageBox || !canvas) return undefined;

    const updateSize = () => {
      const rect = stageBox.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(260, Math.round(rect.width));
      const height = Math.max(280, Math.round(rect.height));

      sizeRef.current = { width, height, dpr };
      const targetW = Math.round(width * dpr);
      const targetH = Math.round(height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      renderCanvasFrame(0, reducedMotion);
    };

    updateSize();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateSize, { passive: true });
      return () => window.removeEventListener('resize', updateSize);
    }

    const observer = new ResizeObserver(() => {
      updateSize();
    });
    observer.observe(stageBox);
    return () => observer.disconnect();
  }, [reducedMotion, renderCanvasFrame]);

  // Pause simulation cleanly when scrolled offscreen
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver === 'undefined') {
      inViewRef.current = true;
      return undefined;
    }

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        inViewRef.current = visible;
        if (visible && !reducedMotion) {
          frameBus.wake();
        }
      },
      { rootMargin: '120px 0px' },
    );
    io.observe(section);
    return () => io.disconnect();
  }, [reducedMotion]);

  // Subscribe to global M01 FrameBus; returns false when offscreen or reduced-motion
  useEffect(() => {
    return frameBus.subscribe((frame) => {
      if (!inViewRef.current || frame.reducedMotion) {
        return false;
      }
      renderCanvasFrame(frame.dt, false);
      return true;
    });
  }, [renderCanvasFrame]);

  const handlePresetChange = useCallback((nextId: AgentPresetId) => {
    const nextPreset = AGENT_PRESETS.find((item) => item.id === nextId) ?? AGENT_PRESETS[0];
    setActivePresetId(nextId);
    setCoupling(nextPreset.defaultCoupling);
    setIntentPos(nextPreset.intentRest);
  }, []);

  const mapPointerToNormalized = useCallback(
    (clientX: number, clientY: number, rect: DOMRect): Point2D => {
      const compact = rect.width < 560;
      const padX = compact ? 26 : 44;
      const padY = compact ? 30 : 38;
      const innerW = Math.max(120, rect.width - padX * 2);
      const innerH = Math.max(120, rect.height - padY * 2);

      return {
        x: clamp((clientX - rect.left - padX) / innerW, 0.08, 0.42),
        y: clamp((clientY - rect.top - padY) / innerH, 0.16, 0.84),
      };
    },
    [],
  );

  const isNearIntentNode = useCallback(
    (clientX: number, clientY: number, rect: DOMRect, hitRadiusPx: number): boolean => {
      const compact = rect.width < 560;
      const padX = compact ? 26 : 44;
      const padY = compact ? 30 : 38;
      const innerW = Math.max(120, rect.width - padX * 2);
      const innerH = Math.max(120, rect.height - padY * 2);

      const ix = padX + simRef.current.intent.x * innerW;
      const iy = padY + simRef.current.intent.y * innerH;
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      return Math.hypot(px - ix, py - iy) <= hitRadiusPx;
    },
    [],
  );

  const handleCanvasPointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    // Preserve native vertical touch scrolling unless tapping directly on the Intent Attractor on desktop/fine pointer
    if (event.pointerType === 'touch') {
      const rect = event.currentTarget.getBoundingClientRect();
      if (!isNearIntentNode(event.clientX, event.clientY, rect, 34)) {
        return;
      }
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const hitRadius = event.pointerType === 'mouse' ? 48 : 34;
    const near = isNearIntentNode(event.clientX, event.clientY, rect, hitRadius);

    if (!near && event.pointerType !== 'mouse') {
      return;
    }

    simRef.current.dragBounds = rect;
    simRef.current.activePointerId = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);

    const nextPos = mapPointerToNormalized(event.clientX, event.clientY, rect);
    const derivedCoupling = clamp(
      0.22 + ((nextPos.x - 0.08) / 0.34) * 0.62,
      0.10,
      0.90,
    );

    setIsDraggingIntent(true);
    setIntentPos(nextPos);
    setCoupling(Number(derivedCoupling.toFixed(2)));
  };

  const handleCanvasPointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (
      simRef.current.dragging &&
      simRef.current.activePointerId === event.pointerId &&
      simRef.current.dragBounds
    ) {
      const nextPos = mapPointerToNormalized(
        event.clientX,
        event.clientY,
        simRef.current.dragBounds,
      );
      const derivedCoupling = clamp(
        0.22 + ((nextPos.x - 0.08) / 0.34) * 0.62,
        0.10,
        0.90,
      );
      setIntentPos(nextPos);
      setCoupling(Number(derivedCoupling.toFixed(2)));
      return;
    }

    if (event.pointerType === 'mouse') {
      const rect = event.currentTarget.getBoundingClientRect();
      const near = isNearIntentNode(event.clientX, event.clientY, rect, 36);
      if (near !== simRef.current.hovering) {
        setIsHoveringIntent(near);
      }
    }
  };

  const releasePointer = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (simRef.current.activePointerId === event.pointerId) {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      simRef.current.activePointerId = null;
      simRef.current.dragBounds = null;
      setIsDraggingIntent(false);
    }
    if (event.type === 'pointerleave') {
      setIsHoveringIntent(false);
    }
  };

  const handleCouplingSliderChange = (nextPercent: number) => {
    const normalized = clamp(nextPercent / 100, 0.10, 0.90);
    setCoupling(normalized);
    setIntentPos((prev) => ({
      x: clamp(0.11 + (normalized - 0.10) * 0.28, 0.09, 0.40),
      y: prev.y,
    }));
  };

  return (
    <section
      ref={sectionRef}
      id="agents"
      className="relative isolate overflow-hidden py-24 lg:py-32"
      style={{
        backgroundColor: 'var(--bg-chamber)',
        borderTop: '1px solid var(--line-subtle)',
      }}
    >
      {/* Flow Media ambient orbital gravity-field backdrop with airy Optical Quartz daylight wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div
          className="h-full w-full"
          style={{
            WebkitMaskImage:
              'linear-gradient(180deg, transparent 0%, #000 14%, #000 86%, transparent 100%)',
            maskImage:
              'linear-gradient(180deg, transparent 0%, #000 14%, #000 86%, transparent 100%)',
          }}
        >
          <FlowMediaStage
            slotId="agent-lagrange-field"
            variant="hero-backdrop"
            locale={locale}
            className="opacity-[0.28]"
          />
        </div>
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 26% 28%, rgba(235, 240, 248, 0.94) 0%, rgba(244, 247, 252, 0.88) 54%, rgba(235, 240, 248, 0.95) 100%)',
          }}
        />
      </div>

      <AtelierBackdrop chapter="agents" zIndexClass="z-0" />

      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-6 lg:px-10">
        <div className="max-w-3xl">
          <h2 className="type-heading" style={{ color: 'var(--text-primary)' }}>
            {locale === 'zh'
              ? '多智能体协同拓扑与认知拉格朗日平衡'
              : 'Multi-agent orchestration and cognitive Lagrange equilibrium'}
          </h2>
          <p className="type-body mt-4" style={{ color: 'var(--text-muted)' }}>
            {locale === 'zh'
              ? '拖拽琥珀铜意图吸引子或调节自治耦合滑块，实时求解规划器、专职智能体、AST/上下文护栏与确定性验收节点之间的拉格朗日平衡鞍点 L*，检视真实开源仓库的脉冲路由机制。'
              : 'Drag the bronze-amber human-intent attractor or adjust autonomy coupling to solve the live Lagrange equilibrium saddle point L* across planner, specialist, AST/context guard, and deterministic verifier nodes.'}
          </p>
        </div>

        <div className="mt-8">
          <SegmentedTabs
            ariaLabel={
              locale === 'zh'
                ? '选择多智能体仓库架构预设'
                : 'Select multi-agent repository architecture'
            }
            options={tabOptions}
            value={activePresetId}
            onChange={handlePresetChange}
            role="tablist"
          />
        </div>

        {/* M10 Wide Architectural Crystal Stage (8-col simulator + 1px hairline + 4-col inspector) */}
        <div
          className="mt-8 grid overflow-hidden rounded-2xl border lg:grid-cols-12"
          style={{
            backgroundColor: '#FFFFFF',
            borderColor: 'var(--line-subtle)',
            boxShadow: '0 18px 44px rgba(15, 28, 58, 0.07)',
          }}
        >
          {/* Left 8 Columns: Interactive Canvas 2D Lagrange & Cubic-Bezier DAG Stage */}
          <div className="flex flex-col lg:col-span-8">
            <div
              ref={stageBoxRef}
              className="relative h-[320px] w-full sm:h-[400px] lg:h-[480px]"
            >
              <canvas
                ref={canvasRef}
                role="img"
                aria-label={
                  locale === 'zh'
                    ? `${pick(activePreset.title, 'zh')} 多智能体拉格朗日平衡与三次贝塞尔路由模拟画布`
                    : `${pick(activePreset.title, 'en')} Lagrange equilibrium and cubic Bezier routing canvas`
                }
                onPointerDown={handleCanvasPointerDown}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={releasePointer}
                onPointerCancel={releasePointer}
                onPointerLeave={releasePointer}
                className="block h-full w-full select-none"
                style={{
                  touchAction: 'pan-y',
                  cursor: isDraggingIntent
                    ? 'grabbing'
                    : isHoveringIntent
                      ? 'grab'
                      : 'crosshair',
                }}
              />
            </div>

            {/* Tactile Autonomy Coupling Slider & Tabular Physics Readout */}
            <div
              className="grid gap-4 px-4 py-4 sm:grid-cols-12 sm:items-center sm:px-6"
              style={{ borderTop: '1px solid var(--line-subtle)' }}
            >
              <div className="sm:col-span-7">
                <div className="flex items-center justify-between gap-3">
                  <label
                    htmlFor={sliderId}
                    className="type-sm"
                    style={{ color: 'var(--text-primary)', fontWeight: 500 }}
                  >
                    {locale === 'zh'
                      ? '自治耦合权重比（人类意图 ⇄ 集群自主推演）'
                      : 'Autonomy coupling ratio (human intent vs. swarm autonomy)'}
                  </label>
                  <span
                    className="type-sm tabular-nums"
                    style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}
                  >
                    {Math.round(coupling * 100)}%
                  </span>
                </div>
                <input
                  id={sliderId}
                  type="range"
                  min={10}
                  max={90}
                  step={1}
                  value={Math.round(coupling * 100)}
                  onChange={(e) => handleCouplingSliderChange(Number(e.target.value))}
                  className="cryo-range mt-1"
                />
              </div>

              <div className="sm:col-span-5 sm:text-right">
                <p
                  className="type-sm tabular-nums"
                  style={{ color: 'var(--text-muted)' }}
                >
                  L* ({readout.lx.toFixed(2)}, {readout.ly.toFixed(2)}) ·{' '}
                  {locale === 'zh' ? '相位一致性' : 'Coherence'}{' '}
                  <span style={{ color: 'var(--accent-gold)', fontWeight: 600 }}>
                    {readout.coherence.toFixed(3)}
                  </span>
                </p>
                <p className="type-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {locale === 'zh'
                    ? '基于真实仓库拓扑的确定性架构仿真'
                    : 'Deterministic topology simulation grounded in repo design'}
                </p>
              </div>
            </div>
          </div>

          {/* Right 4 Columns: 1px Hairline Architectural Inspector */}
          <div
            role="tabpanel"
            aria-label={pick(activePreset.title, locale)}
            className="flex flex-col justify-between border-t px-5 py-7 sm:px-7 lg:col-span-4 lg:border-t-0 lg:border-l lg:py-8"
            style={{ borderColor: 'var(--line-subtle)' }}
          >
            <div>
              <h3 className="type-subhead">{pick(activePreset.title, locale)}</h3>
              <p
                className="type-sm tabular-nums mt-2"
                style={{ color: 'var(--accent-gold)' }}
              >
                {pick(activePreset.telemetryLine, locale)}
              </p>

              <p className="type-body mt-4" style={{ color: 'var(--text-primary)' }}>
                {pick(activePreset.summary, locale)}
              </p>

              <ul
                className="mt-5 space-y-3 pl-4"
                style={{ color: 'var(--text-muted)' }}
              >
                {activePreset.mechanisms.map((item, idx) => (
                  <li key={idx} className="type-body list-disc">
                    {pick(item, locale)}
                  </li>
                ))}
              </ul>
            </div>

            <div
              className="mt-7 pt-5"
              style={{ borderTop: '1px solid var(--line-subtle)' }}
            >
              <p className="type-sm" style={{ color: 'var(--text-muted)' }}>
                {activePreset.techStack.join(' · ')}
              </p>

              <div className="mt-5">
                <a
                  href={activePreset.primaryAction.href}
                  target="_blank"
                  rel="noreferrer"
                  className="interactive-transition inline-flex min-h-[44px] items-center gap-2 rounded-lg px-5 py-2.5 type-sm no-underline"
                  style={{
                    backgroundColor: 'var(--accent-cyan)',
                    color: '#FFFFFF',
                    fontWeight: 600,
                  }}
                >
                  <span>{pick(activePreset.primaryAction.label, locale)}</span>
                  <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
