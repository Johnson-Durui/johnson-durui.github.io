import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { AtelierBackdrop } from '../components/AtelierBackdrop';
import { GITHUB_PROFILE_STATS, SEED_PROJECTS } from '../data/siteData';
import { useReducedMotion } from '../engine/useReducedMotion';
import type { Locale, LocalizedText, VerificationStatus } from '../types/site';

export interface RoboticsChamberSectionProps {
  locale: Locale;
  xrayStage?: ReactNode;
}

type FallbackLayerId =
  | 'quantum-simd'
  | 'pqc-envelope'
  | 'sandbox-bus'
  | 'ast-whiteboard'
  | 'offline-atlas';

interface FallbackLayerSpec {
  id: FallbackLayerId;
  status: VerificationStatus;
  anchorX: number;
  anchorY: number;
  label: LocalizedText;
  detail: LocalizedText;
  telemetry: LocalizedText;
  repoUrl?: string;
  liveUrl?: string;
}

interface EngineeringPillar {
  id: string;
  title: LocalizedText;
  scopeMeta: LocalizedText;
  body: LocalizedText;
}

const APEX_META = SEED_PROJECTS.find((item) => item.id === 'apex-cluster');
const COMPANION_META = SEED_PROJECTS.find((item) => item.id === 'companion-space');
const LAW_ATLAS_META = SEED_PROJECTS.find((item) => item.id === 'law-exam-atlas');

const APEX_STARS = (APEX_META?.stars ?? 0).toLocaleString('en-US');
const COMPANION_STARS = (COMPANION_META?.stars ?? 0).toLocaleString('en-US');
const LAW_STARS = (LAW_ATLAS_META?.stars ?? 0).toLocaleString('en-US');
const TOTAL_STARS = GITHUB_PROFILE_STATS.totalStars.toLocaleString('en-US');

const FALLBACK_LAYERS: readonly FallbackLayerSpec[] = [
  {
    id: 'quantum-simd',
    status: 'in-rd',
    anchorX: 58,
    anchorY: 80,
    label: { zh: 'AVX2 / FMA 量子态矢核', en: 'AVX2 / FMA Statevector Core' },
    detail: {
      zh: '分离实虚部 SoA AVX2+FMA 与 OpenMP 并行算子织物，支撑理想态矢、Kraus 含噪演化与零噪声外推毫秒级同屏对比。',
      en: 'Structure-of-Arrays AVX2+FMA and OpenMP kernel fabric powering millisecond Ideal, Kraus, and ZNE state evolution.',
    },
    telemetry: {
      zh: 'QuantumVista · 25 C++20 Kernels',
      en: 'QuantumVista · 25 C++20 Kernels',
    },
  },
  {
    id: 'pqc-envelope',
    status: 'in-rd',
    anchorX: 40,
    anchorY: 66,
    label: { zh: 'FIPS 203/204 抗量子信封', en: 'FIPS 203/204 PQC Envelope' },
    detail: {
      zh: '零外部 OpenSSL 依赖实现 ML-KEM、ML-DSA、SLH-DSA 与混合加密信封网关，常量时间 FO 变换阻断选择密文侧信道。',
      en: 'Zero-OpenSSL C++20 ML-KEM, ML-DSA, and SLH-DSA kernels enforcing constant-time FO implicit rejection across hybrid envelopes.',
    },
    telemetry: {
      zh: 'QShield PQC · Zero-OpenSSL',
      en: 'QShield PQC · Zero-OpenSSL',
    },
  },
  {
    id: 'sandbox-bus',
    status: 'verified-public',
    anchorX: 51,
    anchorY: 50,
    label: { zh: '跨六厂三权分立沙箱总线', en: '6-Lab Sandbox Governance Bus' },
    detail: {
      zh: '剥离继承密钥复用本机订阅，编排六大模型家族异厂编码、交叉互审与 sha256 非 root Docker 测试回执放行。',
      en: 'Isolates child-process env keys for local CLI reuse while enforcing cross-vendor coding, review, and sha256 Docker test receipts.',
    },
    telemetry: {
      zh: `ApexCluster · ${APEX_STARS} ★`,
      en: `ApexCluster · ${APEX_STARS} ★`,
    },
    repoUrl: APEX_META?.repoUrl,
    liveUrl: APEX_META?.liveUrl,
  },
  {
    id: 'ast-whiteboard',
    status: 'verified-public',
    anchorX: 39,
    anchorY: 34,
    label: { zh: '零 eval AST 白板与双轮验算', en: 'Zero-eval AST & Dual Verifier' },
    detail: {
      zh: '以 mathjs 抽象语法树白名单驱动语音同步参数化函数白板，联动 ItemVerifier 双循环独立验算与 FSRS 溯源记忆。',
      en: 'Evaluates speech-synced parametric whiteboard keyframes via a zero-eval AST whitelist paired with dual-loop ItemVerifier checking.',
    },
    telemetry: {
      zh: `Companion-Space · ${COMPANION_STARS} ★`,
      en: `Companion-Space · ${COMPANION_STARS} ★`,
    },
    repoUrl: COMPANION_META?.repoUrl,
    liveUrl: COMPANION_META?.liveUrl,
  },
  {
    id: 'offline-atlas',
    status: 'verified-public',
    anchorX: 63,
    anchorY: 23,
    label: { zh: '1,579 题离线知识图谱引擎', en: '1,579-Item Offline Graph Engine' },
    detail: {
      zh: 'Python 语料校验管线输出 JSON/JS 双静态载荷，自研 Canvas 密集图与矢量 SVG 引擎流畅承载 6,025 条可追溯关系边。',
      en: 'Python integrity pipeline emitting dual JSON/JS static payloads for a custom HTML5 Canvas and vector SVG engine across 6,025 edges.',
    },
    telemetry: {
      zh: `law-exam-atlas · ${LAW_STARS} ★ · 6,025 Edges`,
      en: `law-exam-atlas · ${LAW_STARS} ★ · 6,025 Edges`,
    },
    repoUrl: LAW_ATLAS_META?.repoUrl,
    liveUrl: LAW_ATLAS_META?.liveUrl,
  },
];

const ENGINEERING_PILLARS: readonly EngineeringPillar[] = [
  {
    id: 'native-kernels',
    title: {
      zh: '零外部依赖原生 C++20 计算与密码内核',
      en: 'Zero-Dependency Native Kernels',
    },
    scopeMeta: {
      zh: 'QuantumVista Studio & QShield PQC · 31 个原生 C++20 引擎（正在研发）',
      en: 'QuantumVista Studio & QShield PQC · 31 native C++20 engines (In R&D)',
    },
    body: {
      zh: '在不引入重型外部密码与仿真运行时的前提下，以 C++20 AVX2/FMA/OpenMP 实现 25 个量子仿真与容错纠错算子，并以零 OpenSSL 依赖完成 NIST FIPS 202 至 205 抗量子密码原语与 48/48 标准向量核验。',
      en: 'Engineered 25 C++20 AVX2/FMA/OpenMP quantum simulation and FTQC kernels alongside 6 zero-OpenSSL NIST FIPS 202-205 post-quantum cryptographic engines verified across 48/48 KAT vectors.',
    },
  },
  {
    id: 'ast-sandbox',
    title: {
      zh: '确定性 AST 静态护栏与三权分立沙箱隔离',
      en: 'Deterministic AST & Sandbox Isolation',
    },
    scopeMeta: {
      zh: 'ApexCluster · Companion-Space · Meta-Dev-Agent',
      en: 'ApexCluster · Companion-Space · Meta-Dev-Agent',
    },
    body: {
      zh: '坚持“程序掌权、模型文本无权越界”：通过 mathjs AST 白名单彻底消除动态 eval，以 Python LEGB 词法作用域静态分析阻断阻塞调用与路径穿越，并在 sha256 锁定非 root Docker 沙箱中执行异厂验收。',
      en: 'Enforces programmatic governance over LLM outputs via zero-eval mathjs AST whitelists, Python LEGB lexical-scope static analyzers, and cross-vendor verification inside sha256-pinned non-root Docker sandboxes.',
    },
  },
  {
    id: 'local-first-privacy',
    title: {
      zh: '127.0.0.1 本地优先隐私与离线零服务器架构',
      en: 'Local-First Privacy Architecture',
    },
    scopeMeta: {
      zh: 'Companion-Space · law-exam-atlas · heartfinding-2',
      en: 'Companion-Space · law-exam-atlas · heartfinding-2',
    },
    body: {
      zh: '所有个人 AI 与知识工程均优先保障本地数据主权：支持本机 CLI 订阅隔离复用、可溯源且可一键永久遗忘的三层学习记忆、os.replace 原子防断电持久化，以及双击 file:// 直开的双载荷图谱。',
      en: 'Prioritizes local data sovereignty across personal tools: supporting isolated local CLI subscription reuse, click-to-source forgettable memory, crash-safe os.replace persistence, and zero-server file:// graph payloads.',
    },
  },
  {
    id: 'reproducible-delivery',
    title: {
      zh: '契约先行与零密钥可复跑开源交付标准',
      en: 'Reproducible Open-Source Delivery',
    },
    scopeMeta: {
      zh: `${GITHUB_PROFILE_STATS.totalPublicOriginalRepos} 个个人公开原创仓库 · ${TOTAL_STARS} ★ · ${GITHUB_PROFILE_STATS.liveInteractiveDemos} 个在线实时交互工作台`,
      en: `${GITHUB_PROFILE_STATS.totalPublicOriginalRepos} Public Original Repos · ${TOTAL_STARS} ★ · ${GITHUB_PROFILE_STATS.liveInteractiveDemos} Live Interactive Demos`,
    },
    body: {
      zh: '每个公开仓库均提供无需付费 API Key 的确定性验证管线（如 --demo、--dry-run、100 分契约评测集与 GitHub Pages 在线交互工作台），让审阅者无需繁琐配置即可复现完整架构闭环。',
      en: 'Every public repository ships deterministic zero-key verification paths (--demo, --dry-run, automated rubric suites, and live GitHub Pages workbenches) so reviewers can reproduce full architectural loops immediately.',
    },
  },
];

function clamp01(value: number): number {
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function FallbackKernelStage({ locale }: { locale: Locale }) {
  const [activeLayer, setActiveLayer] = useState<FallbackLayerId>('quantum-simd');
  const tabGroupId = useId();

  const currentSpec =
    FALLBACK_LAYERS.find((item) => item.id === activeLayer) ?? FALLBACK_LAYERS[0];

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLDivElement>,
    index: number,
  ) => {
    const total = FALLBACK_LAYERS.length;
    let nextIndex = -1;
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % total;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + total) % total;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = total - 1;
    }

    if (nextIndex >= 0) {
      event.preventDefault();
      const target = FALLBACK_LAYERS[nextIndex];
      setActiveLayer(target.id);
      const node = document.getElementById(`${tabGroupId}-tab-${target.id}`);
      node?.focus();
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="relative mx-auto flex min-h-[260px] w-full max-w-3xl items-center justify-center py-4 sm:min-h-[340px]">
        <img
          src="./media/knowledge-holo-stage.jpg"
          alt={
            locale === 'zh'
              ? '纯软件五层内核架构全息工作台'
              : 'Pure-software five-layer kernel architecture optical stage'
          }
          width={1376}
          height={768}
          loading="lazy"
          decoding="async"
          className="h-auto max-h-[320px] w-full max-w-[640px] rounded-xl object-contain select-none opacity-85"
          style={{
            filter:
              'invert(1) hue-rotate(180deg) saturate(0.78) brightness(1.04) contrast(0.90) drop-shadow(0 18px 36px rgba(15, 28, 58, 0.10))',
          }}
        />

        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          {FALLBACK_LAYERS.map((layer) => {
            const isSelected = layer.id === activeLayer;
            return (
              <g key={layer.id}>
                {isSelected && (
                  <line
                    x1={layer.anchorX}
                    y1={layer.anchorY}
                    x2={layer.anchorX > 50 ? 84 : 16}
                    y2={14}
                    stroke="rgba(0, 102, 184, 0.55)"
                    strokeWidth="0.35"
                  />
                )}
                <circle
                  cx={layer.anchorX}
                  cy={layer.anchorY}
                  r={isSelected ? '1.6' : '1.05'}
                  fill={isSelected ? '#0066B8' : '#9E5800'}
                  opacity={isSelected ? 1 : 0.72}
                />
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-col gap-4 border-t pt-5" style={{ borderColor: 'var(--border-hairline)' }}>
        <div
          role="tablist"
          aria-label={
            locale === 'zh' ? '纯软件五层内核检视' : 'Pure-software kernel layer selector'
          }
          className="flex flex-wrap items-center gap-1.5 rounded-lg p-1"
          style={{
            backgroundColor: 'var(--bg-vacuum)',
            border: '1px solid var(--border-hairline)',
          }}
        >
          {FALLBACK_LAYERS.map((layer, idx) => {
            const selected = layer.id === activeLayer;
            return (
              <div
                key={layer.id}
                id={`${tabGroupId}-tab-${layer.id}`}
                role="tab"
                tabIndex={selected ? 0 : -1}
                aria-selected={selected}
                aria-controls={`${tabGroupId}-panel`}
                onClick={() => setActiveLayer(layer.id)}
                onKeyDown={(event) => handleTabKeyDown(event, idx)}
                className="interactive-transition flex min-h-[44px] cursor-pointer items-center rounded-md px-3.5 py-2 type-sm select-none"
                style={{
                  backgroundColor: selected ? 'var(--bg-elevated)' : 'transparent',
                  color: selected ? 'var(--accent-cyan)' : 'var(--text-muted)',
                  fontWeight: selected ? 600 : 500,
                }}
              >
                {layer.label[locale]}
              </div>
            );
          })}
        </div>

        <div
          id={`${tabGroupId}-panel`}
          role="tabpanel"
          aria-labelledby={`${tabGroupId}-tab-${currentSpec.id}`}
          className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
        >
          <div className="max-w-2xl">
            <h3 className="type-subhead">{currentSpec.label[locale]}</h3>
            <p className="type-body mt-1.5" style={{ color: 'var(--text-muted)' }}>
              {currentSpec.detail[locale]}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
            <p
              className="type-sm tabular-nums"
              style={{ color: 'var(--accent-gold)' }}
            >
              {currentSpec.telemetry[locale]}
            </p>
            {currentSpec.status === 'verified-public' ? (
              <div className="flex flex-wrap items-center gap-2">
                {currentSpec.liveUrl ? (
                  <a
                    href={currentSpec.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="interactive-transition inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3.5 py-2 type-sm no-underline"
                    style={{
                      backgroundColor: 'var(--accent-cyan)',
                      color: '#FFFFFF',
                      fontWeight: 600,
                    }}
                  >
                    <span>{locale === 'zh' ? '在线演示' : 'Live Demo'}</span>
                    <ArrowUpRight size={15} strokeWidth={2} aria-hidden="true" />
                  </a>
                ) : null}
                {currentSpec.repoUrl ? (
                  <a
                    href={currentSpec.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="interactive-transition inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3.5 py-2 type-sm no-underline hover:border-[var(--border-coherent)]"
                    style={{
                      backgroundColor: '#FFFFFF',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                      fontWeight: 500,
                    }}
                  >
                    <span>GitHub</span>
                    <ArrowUpRight size={15} strokeWidth={2} aria-hidden="true" />
                  </a>
                ) : null}
              </div>
            ) : (
              <span
                className="inline-flex min-h-[36px] items-center rounded-md border px-3 py-1 type-sm"
                style={{
                  backgroundColor: 'rgba(158, 88, 0, 0.08)',
                  borderColor: 'rgba(158, 88, 0, 0.28)',
                  color: 'var(--accent-gold)',
                }}
              >
                {locale === 'zh' ? 'In R&D · 正在本地研发' : 'In R&D · Local Suite'}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function RoboticsChamberSection({
  locale,
  xrayStage,
}: RoboticsChamberSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const portalRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  // M08: Reversible Optical Portal clip-path expansion driven by scroll window
  useEffect(() => {
    const sectionEl = sectionRef.current;
    const portalEl = portalRef.current;
    if (!sectionEl || !portalEl) {
      return undefined;
    }

    if (prefersReducedMotion) {
      portalEl.style.clipPath = 'none';
      return undefined;
    }

    let rafId = 0;
    const updatePortalClip = () => {
      rafId = 0;
      const rect = sectionEl.getBoundingClientRect();
      const vh = Math.max(1, window.innerHeight);
      // Enters portal window as section top moves from 95% vh to 28% vh; reverses cleanly on scroll up
      const raw = (vh * 0.95 - rect.top) / (vh * 0.67);
      const q = clamp01(raw);
      if (q >= 0.998) {
        portalEl.style.clipPath = 'inset(0% 0% round 20px)';
        return;
      }
      const eased = easeInOutCubic(q);
      const isNarrow = window.innerWidth < 768;
      const maxVert = isNarrow ? 7 : 14;
      const maxHoriz = isNarrow ? 4 : 11;
      const vInset = ((1 - eased) * maxVert).toFixed(2);
      const hInset = ((1 - eased) * maxHoriz).toFixed(2);
      const radius = (20 + (1 - eased) * 16).toFixed(1);
      portalEl.style.clipPath = `inset(${vInset}% ${hInset}% round ${radius}px)`;
    };

    const requestTick = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(updatePortalClip);
      }
    };

    updatePortalClip();
    window.addEventListener('scroll', requestTick, { passive: true });
    window.addEventListener('resize', requestTick, { passive: true });

    return () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('scroll', requestTick);
      window.removeEventListener('resize', requestTick);
    };
  }, [prefersReducedMotion]);

  return (
    <section
      id="architecture"
      ref={sectionRef}
      aria-labelledby="architecture-heading"
      className="relative overflow-x-clip py-20 sm:py-28"
      style={{ backgroundColor: 'var(--bg-vacuum)' }}
    >
      <AtelierBackdrop chapter="architecture" zIndexClass="z-0" />

      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="max-w-3xl">
          <h2 id="architecture-heading" className="type-heading">
            {locale === 'zh'
              ? '从底层 SIMD 算子到零信任沙箱的纯软件内核透视'
              : 'Pure-software kernel X-ray from SIMD operators to zero-trust sandboxes'}
          </h2>
          <p className="type-body mt-4" style={{ color: 'var(--text-muted)' }}>
            {locale === 'zh'
              ? '移动 24 点谐波光学透镜或拖动扫描滑杆，透视磨砂石英工作台表层，检视个人软件栈从 C++20 AVX2 量子算子、零依赖抗量子密码信封到多智能体沙箱与离线知识图谱的五层架构蓝图。'
              : 'Sweep the 24-point harmonic X-ray lens or scrub the optical scanline across the frosted quartz bench, revealing a five-layer personal software stack blueprint from C++20 AVX2 quantum kernels and zero-OpenSSL PQC envelopes to sandboxed agents and offline knowledge graphs.'}
          </p>
        </div>

        {/* M08 Sunlit Optical Quartz Inspection Chamber */}
        <div
          ref={portalRef}
          className="relative mt-10 overflow-hidden rounded-[20px] border sm:mt-14"
          style={{
            backgroundColor: '#EEF3FA',
            borderColor: 'var(--border-hairline)',
            boxShadow: '0 20px 48px rgba(15, 28, 58, 0.06)',
          }}
        >
          {/* Ambient Photonic Quartz Prism Backdrop */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <img
              src="./media/agent-cluster-lattice.jpg"
              alt=""
              width={1376}
              height={768}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover opacity-20"
              style={{
                objectPosition: '76% center',
                filter: 'invert(1) hue-rotate(180deg) saturate(0.75) brightness(1.06)',
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(105deg, rgba(255, 255, 255, 0.92) 0%, rgba(238, 243, 250, 0.88) 48%, rgba(235, 240, 248, 0.93) 100%)',
              }}
            />
          </div>

          <div className="relative z-10 p-5 sm:p-8 lg:p-10">
            {xrayStage ?? <FallbackKernelStage locale={locale} />}
          </div>
        </div>

        {/* 4 Pure-Software Personal Engineering Pillars (1px architectural hairlines, zero nested card cages) */}
        <div
          className="mt-12 grid grid-cols-1 border-t md:grid-cols-2"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          {ENGINEERING_PILLARS.map((pillar, index) => {
            const isRightColumn = index % 2 === 1;
            return (
              <article
                key={pillar.id}
                className={`border-b py-7 sm:py-8 ${
                  isRightColumn ? 'md:border-l md:pl-8 lg:pl-10' : 'md:pr-8 lg:pr-10'
                }`}
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <h3 className="type-subhead">{pillar.title[locale]}</h3>
                <p
                  className="type-sm tabular-nums mt-1.5"
                  style={{ color: 'var(--accent-cyan)' }}
                >
                  {pillar.scopeMeta[locale]}
                </p>
                <p className="type-body mt-3" style={{ color: 'var(--text-muted)' }}>
                  {pillar.body[locale]}
                </p>
              </article>
            );
          })}
        </div>

        <p
          className="type-sm tabular-nums mt-6"
          style={{ color: 'var(--text-muted)' }}
        >
          {locale === 'zh'
            ? '纯软件事实边界说明：以上五层架构完整对应个人公开开源仓库（Companion-Space、ApexCluster、law-exam-atlas 等）与正在本地推进的纯软件量子及抗量子套件（QuantumVista Studio、QShield PQC），100% 属于个人独立软件研发成果。'
            : 'Pure-software scope note: All five blueprint layers correspond directly to personal public open-source repositories (Companion-Space, ApexCluster, law-exam-atlas) and active local pure-software quantum/PQC R&D suites (QuantumVista Studio, QShield PQC).'}
        </p>
      </div>
    </section>
  );
}

export default RoboticsChamberSection;
