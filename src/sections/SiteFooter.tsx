import { useId, useState, type KeyboardEvent } from 'react';
import { Film } from 'lucide-react';
import { AtelierBackdrop, AtelierHorizonFooter } from '../components/AtelierBackdrop';
import { FlowMediaStage } from '../components/FlowMediaStage';
import { useFlowPreview } from '../context/FlowPreviewContext';
import {
  GITHUB_PROFILE_STATS,
  PROFILE_METADATA,
  SEED_PROJECTS,
  pickText,
} from '../data/siteData';
import type { Locale, LocalizedText } from '../types/site';

export interface SiteFooterProps {
  locale: Locale;
}

type MethodPhaseId = 'contract' | 'architecture' | 'orchestration' | 'verification';

interface MethodPhaseSpec {
  id: MethodPhaseId;
  tabLabel: LocalizedText;
  headline: LocalizedText;
  description: LocalizedText;
  inputSpec: LocalizedText;
  outputArtifact: LocalizedText;
  evidenceMetric: LocalizedText;
}

interface VerifiedRepoLink {
  name: string;
  href: string;
  liveHref?: string;
  meta: LocalizedText;
}

const TOTAL_STARS_STR = GITHUB_PROFILE_STATS.totalStars.toLocaleString('en-US');
const PROMPT_ARCHIVE_COUNT = GITHUB_PROFILE_STATS.curatedPromptArchiveCount;
const PUBLIC_REPO_COUNT = GITHUB_PROFILE_STATS.totalPublicOriginalRepos;

const METHOD_PHASES: readonly MethodPhaseSpec[] = [
  {
    id: 'contract',
    tabLabel: { zh: '定义完成契约', en: 'Define contract' },
    headline: {
      zh: '在写下第一行代码前锁定输入边界与验收条件',
      en: 'Lock input boundaries and observable acceptance criteria before coding',
    },
    description: {
      zh: '把模糊需求转化为可机器核验的契约文档：明确受众动作、状态不变量、性能预算与事实红线，这一机制同样驱动了 ApexCluster 的双门禁交付协议。',
      en: 'Translate ambiguous goals into checkable contracts covering user intent, state invariants, frame budgets, and factual boundaries, directly informing the Gate-A contract protocol in ApexCluster.',
    },
    inputSpec: {
      zh: '原始业务目标 · 真实数据边界 · 设备视口约束',
      en: 'Problem context · Factual data bounds · Viewport constraints',
    },
    outputArtifact: {
      zh: '结构化规格契约 · 状态转换表 · 验收核查清单',
      en: 'Structured specification · State table · Verification checklist',
    },
    evidenceMetric: {
      zh: 'ApexCluster Gate-A/Gate-B 契约冻结协议',
      en: 'ApexCluster Gate-A/Gate-B contract freeze protocol',
    },
  },
  {
    id: 'architecture',
    tabLabel: { zh: '建立机制图谱', en: 'Ground architecture' },
    headline: {
      zh: `从 ${PROMPT_ARCHIVE_COUNT} 条归档提示词与真实代码库中提炼正交机制`,
      en: `Distill orthogonal mechanisms from ${PROMPT_ARCHIVE_COUNT} indexed specs and real codebases`,
    },
    description: {
      zh: `建立包含 ${PROMPT_ARCHIVE_COUNT} 条有效交互与视觉规格（去重后 615 份正文）的可检索技术学习地图，严格区分浏览器原生能力、WebGL 着色器管线与多智能体后端状态机，拒绝盲目堆砌依赖。`,
      en: `Built an indexed ${PROMPT_ARCHIVE_COUNT}-specification technical map (615 deduplicated corpora) separating native browser primitives, GLSL shader pipelines, and multi-agent state machines without dependency bloat.`,
    },
    inputSpec: {
      zh: `${PROMPT_ARCHIVE_COUNT} 条提示词归档 · SHA-256 校验 · 独立机制实验室`,
      en: `${PROMPT_ARCHIVE_COUNT} indexed specs · SHA-256 checksums · Isolated mechanism lab`,
    },
    outputArtifact: {
      zh: '单 rAF 帧总线 · 无后处理粒子着色器 · 模块所有权解耦',
      en: 'Single-rAF bus · Procedural GLSL shaders · Zero-collision modules',
    },
    evidenceMetric: {
      zh: `${PROMPT_ARCHIVE_COUNT} 条有效条目核验 · 615 份去重正文映射`,
      en: `${PROMPT_ARCHIVE_COUNT} verified entries · 615 deduplicated source mappings`,
    },
  },
  {
    id: 'orchestration',
    tabLabel: { zh: '协同多智能体与沙箱', en: 'Orchestrate tools' },
    headline: {
      zh: '以分权路由、AST 白名单与隔离沙箱调度智能体执行',
      en: 'Coordinate specialized agents under AST guards and isolated sandboxes',
    },
    description: {
      zh: '不把生成模型当作黑盒许愿池：在 Meta-Dev-Agent 中通过 LEGB AST 静态守卫拦截越权调用，在 Companion-Space 中以无 eval 数学白名单同步交互白板，在本地量子套件中以 C++20 核心承接数值计算。',
      en: 'Treat AI models as bounded collaborators rather than black boxes: enforcing LEGB AST static guards in Meta-Dev-Agent, zero-eval whiteboard keyframes in Companion-Space, and C++20 kernels for numerical simulation.',
    },
    inputSpec: {
      zh: '多模型角色分工 · 工具权限白名单 · 确定性数值内核',
      en: 'Multi-model role split · AST tool whitelists · Native compute kernels',
    },
    outputArtifact: {
      zh: '可追溯执行轨迹 · 零越权沙箱产物 · 实时流式反馈',
      en: 'Auditable execution trace · Sandboxed artifacts · Streaming telemetry',
    },
    evidenceMetric: {
      zh: `${PUBLIC_REPO_COUNT} 个原创开源仓库 · ${TOTAL_STARS_STR} GitHub Stars 社区验证`,
      en: `${PUBLIC_REPO_COUNT} original public repositories · ${TOTAL_STARS_STR} GitHub Stars`,
    },
  },
  {
    id: 'verification',
    tabLabel: { zh: '确定性回归与边界核验', en: 'Verify boundaries' },
    headline: {
      zh: '用自动化测试、双端视口实测与诚实边界收尾每一次交付',
      en: 'Close every loop with automated tests, viewport QA, and honest scope labels',
    },
    description: {
      zh: '交付前逐项核验 TypeScript 类型安全、停止输入后的零抖动稳态、减弱动态回退以及桌面与手机窄屏构图；明确区分已公开开源仓库与正在本地推进的纯软件量子双栈套件。',
      en: 'Verify TypeScript safety, zero stationary jitter, reduced-motion determinism, and 1440px plus 390px viewports while maintaining transparent labels across public open-source repos and active pure-software Quantum R&D.',
    },
    inputSpec: {
      zh: '类型与单元测试 · 1440×900 与 390×844 视口 · 减弱动态偏好',
      en: 'Type & unit suites · 1440×900 & 390×844 viewports · Reduced motion',
    },
    outputArtifact: {
      zh: '零横向溢出成品 · 确定性降级路径 · 可复查证据链',
      en: 'Zero-overflow build · Deterministic fallbacks · Verifiable provenance',
    },
    evidenceMetric: {
      zh: '全链路可复跑验证 · 100% 个人开源仓库与研发边界对齐',
      en: 'Reproducible build checks · 100% personal open-source alignment',
    },
  },
];

const REPO_SHORT_META: Readonly<Record<string, { displayName: string; desc: LocalizedText }>> = {
  'companion-space': {
    displayName: 'Companion-Space',
    desc: {
      zh: '1v1 伴学空间与无 eval 同步白板',
      en: 'Privacy-first 1v1 AI classroom & AST whiteboard',
    },
  },
  'apex-cluster': {
    displayName: 'ApexCluster',
    desc: {
      zh: '六大模型实验室分权协同集群',
      en: 'Cross-vendor multi-agent engineering cluster',
    },
  },
  'cognitive-lagrange-point': {
    displayName: 'Cognitive-Lagrange-Point',
    desc: {
      zh: '双引擎决策推演与认知拉格朗日平衡求解',
      en: 'Dual-engine strategic dilemma & equilibrium simulator',
    },
  },
  'law-exam-atlas': {
    displayName: 'law-exam-atlas',
    desc: {
      zh: '零依赖离线法硕知识图谱（1,579 真题 · 6,025 边）',
      en: 'Offline-first legal knowledge graph (1,579 items · 6,025 edges)',
    },
  },
  'meta-dev-agent': {
    displayName: 'Meta-Dev-Agent',
    desc: {
      zh: 'LEGB AST 静态守卫与沙箱自演化开发智能体',
      en: 'Autonomous software agent with LEGB AST safety guard',
    },
  },
  tuiyanju: {
    displayName: 'tuiyanju',
    desc: {
      zh: '异步 SSE 多智能体推演局与结构化评估',
      en: 'Async SSE multi-agent simulation & schema evaluation',
    },
  },
  'viralforge-ai': {
    displayName: 'viralforge-ai',
    desc: {
      zh: 'Next.js 15 与 FastAPI 双引擎内容工作流',
      en: 'Next.js 15 & FastAPI dual-engine multi-agent studio',
    },
  },
  'heartfinding-2': {
    displayName: 'heartfinding-2',
    desc: {
      zh: '零第三方依赖 Python 标准库三模态叙事引擎',
      en: 'Zero-dependency Python stdlib multi-mode narrative engine',
    },
  },
};

const VERIFIED_REPO_INDEX: readonly VerifiedRepoLink[] = SEED_PROJECTS.filter(
  (project) => project.status === 'verified-public' && Boolean(project.repoUrl),
).map((project) => {
  const custom = REPO_SHORT_META[project.id];
  const starPrefix =
    typeof project.stars === 'number' && project.stars > 0
      ? `${project.stars.toLocaleString('en-US')} ★ · `
      : '';
  return {
    name: custom?.displayName ?? project.slug,
    href: project.repoUrl as string,
    liveHref: project.liveUrl,
    meta: {
      zh: `${starPrefix}${custom ? custom.desc.zh : project.subtitle.zh}`,
      en: `${starPrefix}${custom ? custom.desc.en : project.subtitle.en}`,
    },
  };
});

export function SiteFooter({ locale }: SiteFooterProps) {
  const [activePhase, setActivePhase] = useState<MethodPhaseId>('contract');
  const methodTabIdPrefix = useId();
  const { openDrawer, activeVideoCount, activeOverrideCount } = useFlowPreview();
  const activeFlowMediaCount = activeVideoCount + activeOverrideCount;

  const currentPhase =
    METHOD_PHASES.find((phase) => phase.id === activePhase) ?? METHOD_PHASES[0];

  const handlePhaseKeyDown = (
    event: KeyboardEvent<HTMLDivElement>,
    index: number,
  ) => {
    const count = METHOD_PHASES.length;
    let next = -1;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      next = (index + 1) % count;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      next = (index - 1 + count) % count;
    } else if (event.key === 'Home') {
      next = 0;
    } else if (event.key === 'End') {
      next = count - 1;
    }

    if (next >= 0) {
      event.preventDefault();
      const target = METHOD_PHASES[next];
      setActivePhase(target.id);
      const tabNode = document.getElementById(`${methodTabIdPrefix}-tab-${target.id}`);
      tabNode?.focus();
    }
  };

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-chamber)',
        borderTop: '1px solid var(--border-hairline)',
      }}
    >
      {/* Section 6: Verifiable AI-Collaborative Engineering Methodology */}
      <section
        id="method"
        aria-labelledby="method-heading"
        className="relative overflow-hidden py-20 sm:py-28"
      >
        <AtelierBackdrop chapter="method" zIndexClass="z-0" />

        <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-12">
            {/* Left 7 Columns: Heading + Connected Non-Button Tablist + Active Panel */}
            <div className="lg:col-span-7">
              <h2 id="method-heading" className="type-heading">
                {locale === 'zh'
                  ? '以可验证的标准驱动人机协作交付'
                  : 'Verifiable engineering from specification to delivery'}
              </h2>
              <p className="type-body mt-4" style={{ color: 'var(--text-muted)' }}>
                {locale === 'zh'
                  ? '我将严谨的规格契约定义与系统工程的确定性验证结合在同一纯软件工作流中：先锁定边界条件，再用可审计代码、隔离沙箱与自动化测试完成闭环。'
                  : 'Combining rigorous specification framing with deterministic systems verification: lock the contract first, then close the loop with auditable code, sandboxed execution, and automated checks.'}
              </p>

              {/* Non-Button Segmented Methodology Selector */}
              <div
                role="tablist"
                aria-label={
                  locale === 'zh'
                    ? '人机协作工程四阶段方法'
                    : 'Four-stage engineering methodology'
                }
                className="mt-8 grid grid-cols-2 gap-1.5 rounded-xl p-1.5 sm:inline-flex sm:flex-wrap"
                style={{
                  backgroundColor: 'var(--bg-vacuum)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                {METHOD_PHASES.map((phase, idx) => {
                  const selected = phase.id === activePhase;
                  return (
                    <div
                      key={phase.id}
                      id={`${methodTabIdPrefix}-tab-${phase.id}`}
                      role="tab"
                      tabIndex={selected ? 0 : -1}
                      aria-selected={selected}
                      aria-controls={`${methodTabIdPrefix}-panel`}
                      onClick={() => setActivePhase(phase.id)}
                      onKeyDown={(event) => handlePhaseKeyDown(event, idx)}
                      className="interactive-transition flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg px-3.5 py-2 text-center type-sm select-none"
                      style={{
                        backgroundColor: selected ? '#FFFFFF' : 'transparent',
                        border: selected
                          ? '1px solid rgba(0, 102, 184, 0.24)'
                          : '1px solid transparent',
                        boxShadow: selected
                          ? '0 2px 8px rgba(15, 28, 58, 0.06)'
                          : 'none',
                        color: selected ? 'var(--accent-cyan)' : 'var(--text-muted)',
                        fontWeight: selected ? 600 : 500,
                      }}
                    >
                      {phase.tabLabel[locale]}
                    </div>
                  );
                })}
              </div>

              {/* Active Methodology Tabpanel (1px hairlines, zero nested card cages) */}
              <div
                id={`${methodTabIdPrefix}-panel`}
                role="tabpanel"
                aria-labelledby={`${methodTabIdPrefix}-tab-${currentPhase.id}`}
                className="mt-8 border-t pt-7"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <h3 className="type-subhead">{currentPhase.headline[locale]}</h3>
                <p className="type-body mt-3" style={{ color: 'var(--text-muted)' }}>
                  {currentPhase.description[locale]}
                </p>

                <dl
                  className="mt-7 grid grid-cols-1 gap-5 border-t pt-6 sm:grid-cols-3"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <div>
                    <dt className="type-sm" style={{ color: 'var(--text-muted)' }}>
                      {locale === 'zh' ? '输入基准' : 'Input baseline'}
                    </dt>
                    <dd className="type-sm mt-1.5" style={{ color: 'var(--text-primary)' }}>
                      {currentPhase.inputSpec[locale]}
                    </dd>
                  </div>
                  <div>
                    <dt className="type-sm" style={{ color: 'var(--text-muted)' }}>
                      {locale === 'zh' ? '交付产物' : 'Delivered artifact'}
                    </dt>
                    <dd className="type-sm mt-1.5" style={{ color: 'var(--text-primary)' }}>
                      {currentPhase.outputArtifact[locale]}
                    </dd>
                  </div>
                  <div>
                    <dt className="type-sm" style={{ color: 'var(--text-muted)' }}>
                      {locale === 'zh' ? '可核验证据' : 'Verified evidence'}
                    </dt>
                    <dd
                      className="type-sm tabular-nums mt-1.5"
                      style={{ color: 'var(--accent-gold)' }}
                    >
                      {currentPhase.evidenceMetric[locale]}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* Right 5 Columns: Method Studio Flow Media Plate */}
            <div className="lg:col-span-5">
              <figure
                className="relative m-0 overflow-hidden rounded-2xl border"
                style={{
                  backgroundColor: '#FFFFFF',
                  borderColor: 'var(--border-hairline)',
                  boxShadow: '0 18px 44px rgba(15, 28, 58, 0.07)',
                }}
              >
                <FlowMediaStage
                  slotId="method-studio-reel"
                  variant="dossier-plate"
                  locale={locale}
                  className="!rounded-none"
                />
                <figcaption
                  className="border-t px-5 py-4 type-sm tabular-nums"
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-muted)',
                  }}
                >
                  {locale === 'zh'
                    ? `研究与验证沉淀：${PROMPT_ARCHIVE_COUNT} 条提示词机制索引 · ${GITHUB_PROFILE_STATS.activeQuantumPlatforms} 套本地量子双栈（正在研发） · ${PUBLIC_REPO_COUNT} 个原创开源仓库（${TOTAL_STARS_STR} ★）`
                    : `Research & engineering index: ${PROMPT_ARCHIVE_COUNT} analyzed UI/motion specs · ${GITHUB_PROFILE_STATS.activeQuantumPlatforms} active local Quantum/PQC suites · ${PUBLIC_REPO_COUNT} original public repos (${TOTAL_STARS_STR} ★)`}
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>

      {/* Monumental GitHub Collaboration Terminal Footer (Photonic Alabaster -> Serene Horizon Dissolve) */}
      <footer
        id="github-connect"
        className="relative overflow-hidden border-t"
        style={{
          background: 'linear-gradient(180deg, #F4F7FC 0%, #EBF0F8 58%, #EEF6FD 100%)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <AtelierBackdrop chapter="footer" zIndexClass="z-0" />

        <div className="relative z-10 mx-auto max-w-7xl px-5 pt-16 pb-8 sm:px-8 sm:pt-20 sm:pb-10 lg:px-10">
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <h2 className="type-heading" style={{ color: 'var(--text-primary)' }}>
                {locale === 'zh'
                  ? '在 GitHub 探索完整源码、实时演示与后续量子开源发布'
                  : 'Explore source repositories, live classrooms, and upcoming quantum releases on GitHub'}
              </h2>
              <p className="type-body mt-4" style={{ color: 'var(--text-muted)' }}>
                {locale === 'zh'
                  ? '欢迎检视多智能体协同集群、零依赖离线知识图谱与本地优先伴学空间的完整实现，或围绕多智能体架构、本地优先 AI 与纯软件量子及抗量子密码研发建立联系。'
                  : 'Inspect full source trees across multi-agent orchestration, offline knowledge graphs, and local-first AI classrooms, or connect regarding Agent engineering and pure-software quantum & PQC R&D.'}
              </p>
            </div>

            {/* Single Primary CTA Button per Section */}
            <div className="shrink-0">
              <a
                href={PROFILE_METADATA.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="interactive-transition inline-flex min-h-[48px] items-center gap-2.5 rounded-lg px-6 py-3 type-sm no-underline"
                style={{
                  backgroundColor: 'var(--accent-cyan)',
                  color: '#FFFFFF',
                  boxShadow: '0 10px 24px rgba(0, 102, 184, 0.16)',
                  fontWeight: 600,
                }}
              >
                <span>
                  {locale === 'zh'
                    ? '访问 @Johnson-Durui GitHub 主页'
                    : 'Visit @Johnson-Durui on GitHub'}
                </span>
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>

          {/* Direct Verified Original Public Repository Index (#FFFFFF Optical Crystal Cards) */}
          <nav
            aria-label={
              locale === 'zh' ? '原创开源仓库直达索引' : 'Original public repositories'
            }
            className="mt-12 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4"
          >
            {VERIFIED_REPO_INDEX.map((repo) => (
              <div
                key={repo.name}
                className="interactive-transition flex flex-col justify-between gap-2 rounded-xl border px-4 py-3.5 hover:border-[var(--border-coherent)]"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.88)',
                  backdropFilter: 'blur(12px) saturate(1.1)',
                  WebkitBackdropFilter: 'blur(12px) saturate(1.1)',
                  borderColor: 'rgba(76, 119, 149, 0.17)',
                  boxShadow: '0 8px 22px rgba(15, 28, 58, 0.04)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <a
                    href={repo.href}
                    target="_blank"
                    rel="noreferrer"
                    className="interactive-transition flex min-h-[44px] items-center type-subhead no-underline hover:opacity-80"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <span>{repo.name}</span>
                    <span
                      aria-hidden="true"
                      className="ml-1.5 type-sm"
                      style={{ color: 'var(--accent-cyan)' }}
                    >
                      ↗
                    </span>
                  </a>
                  {repo.liveHref && (
                    <a
                      href={repo.liveHref}
                      target="_blank"
                      rel="noreferrer"
                      className="interactive-transition flex min-h-[44px] items-center px-2 type-sm no-underline hover:opacity-80"
                      style={{ color: 'var(--accent-gold)', fontWeight: 500 }}
                    >
                      {locale === 'zh' ? '在线演示' : 'Live'}
                    </a>
                  )}
                </div>
                <p
                  className="type-sm tabular-nums"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {repo.meta[locale]}
                </p>
              </div>
            ))}
          </nav>

          {/* Transparent Colophon + Restrained Flow Media Studio Utility */}
          <div
            className="mt-10 flex flex-col justify-between gap-4 border-t pt-8 lg:flex-row lg:items-center"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <div className="flex flex-col gap-1">
              <p className="type-sm" style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
                {PROFILE_METADATA.handle} · {pickText(PROFILE_METADATA.roleTitle, locale)}
              </p>
              <p className="type-sm tabular-nums" style={{ color: 'var(--text-muted)' }}>
                {locale === 'zh'
                  ? `React 19 · TypeScript · Tailwind CSS v4 · Three.js · ${TOTAL_STARS_STR} ★ · ${GITHUB_PROFILE_STATS.totalForks} Forks（截至 ${GITHUB_PROFILE_STATS.verifiedDate} 公开核验）`
                  : `React 19 · TypeScript · Tailwind CSS v4 · Three.js · ${TOTAL_STARS_STR} ★ · ${GITHUB_PROFILE_STATS.totalForks} Forks (Verified ${GITHUB_PROFILE_STATS.verifiedDate})`}
              </p>
            </div>

            <div className="shrink-0">
              <button
                type="button"
                onClick={() => openDrawer()}
                className="interactive-transition inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border px-4 py-2 type-sm hover:border-[var(--border-coherent)]"
                style={{
                  backgroundColor: '#FFFFFF',
                  borderColor: 'var(--border-hairline)',
                  boxShadow: '0 6px 18px rgba(15, 28, 58, 0.05)',
                  color: 'var(--text-primary)',
                  fontWeight: 500,
                }}
              >
                <Film size={16} strokeWidth={1.9} aria-hidden="true" style={{ color: 'var(--accent-cyan)' }} />
                <span>{locale === 'zh' ? 'Flow 媒体工作室' : 'Flow Media Studio'}</span>
                {activeFlowMediaCount > 0 ? (
                  <span
                    className="inline-flex min-w-[22px] items-center justify-center rounded-full px-1.5 py-0.5 type-sm tabular-nums"
                    style={{
                      backgroundColor: 'rgba(0, 102, 184, 0.10)',
                      border: '1px solid rgba(0, 102, 184, 0.28)',
                      color: 'var(--accent-cyan)',
                      fontWeight: 600,
                    }}
                  >
                    {activeFlowMediaCount}
                  </span>
                ) : null}
              </button>
            </div>
          </div>
        </div>

        {/* Full-Width Serene Water & Lotus Dawn Horizon Dissolve */}
        <AtelierHorizonFooter />
      </footer>
    </div>
  );
}

export default SiteFooter;
