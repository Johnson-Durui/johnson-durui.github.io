import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, GitFork, Star } from 'lucide-react';
import { AtelierBackdrop } from '../components/AtelierBackdrop';
import { FlowMediaStage } from '../components/FlowMediaStage';
import { SegmentedTabs } from '../components/SegmentedTabs';
import type { SegmentedTabOption } from '../components/SegmentedTabs';
import {
  GITHUB_PROFILE_STATS,
  RESEARCH_RADAR_FORKS,
  SEED_PROJECTS,
  pickText,
} from '../data/siteData';
import type { CatalogProjectItem } from '../data/siteData';
import { useReducedMotion } from '../engine/useReducedMotion';
import type { Locale, LocalizedText, VerificationStatus } from '../types/site';

export interface ProjectsPreviewSectionProps {
  locale: Locale;
}

type FilterGroup = 'all' | 'quantum' | 'agent-ai' | 'knowledge-systems';

interface EnrichedCatalogItem extends CatalogProjectItem {
  filterGroup: Exclude<FilterGroup, 'all'>;
  engineeringBullets: readonly LocalizedText[];
}

const EXTRA_BULLETS_BY_ID: Readonly<Record<string, readonly LocalizedText[]>> = {
  'companion-space': [
    {
      zh: '内置 16 位动态导师（含 4 位 720p Flow HD 实时音素口型导师）与可一键永久遗忘的三层溯源学习记忆。',
      en: 'Ships 16 animated tutors (including 4 Flow HD 720p viseme lip-sync tutors) and click-to-source 3-tier memory with 1-click Forget control.',
    },
    {
      zh: 'GitHub Pages 部署完整 40 分钟零后端编程与逻辑启蒙交互课堂（15 个互动关卡与 98 段神经语音）。',
      en: 'Hosts a complete 40-minute zero-backend interactive AI & logic classroom on GitHub Pages with 15 stations and 98 voice clips.',
    },
  ],
  'apex-cluster': [
    {
      zh: '关卡 A 独立冻结规格文档、架构契约与交互原型，支持编码前先行核验。',
      en: 'Gate A freezes specification docs, CONTRACT.json, and an interactive prototype for pre-implementation verification.',
    },
    {
      zh: '关卡 B 强制异厂交叉互审并在 sha256 锁定非 root Docker 沙箱中凭测试回执与 TRACE 放行。',
      en: 'Gate B enforces cross-vendor review and requires non-root sha256 Docker test receipts with cryptographic TRACE logs.',
    },
  ],
  'quantumvista-studio': [
    {
      zh: '本地 20 线程工作站纯软件基准：20Q 态矢 10.34 ms，2,048Q x 512 稳定子采样 78.66 ms，三路 ZNE 对比小于 2 ms。',
      en: 'Local 20-thread pure-software lab timings: 20Q statevector in 10.34 ms, 2,048Q x 512 stabilizer in 78.66 ms, 3-way ZNE under 2 ms.',
    },
    {
      zh: '实现 OpenQASM 3.0 / Qiskit / Cirq / PennyLane 无损互转（态矢等价度 F = 1.0000）与旋转表面码解码。',
      en: 'Delivers lossless QASM3, Qiskit, Cirq, and PennyLane transpilation (statevector fidelity F = 1.0000) plus surface-code decoding.',
    },
  ],
  'qshield-pqc': [
    {
      zh: '零外部 OpenSSL 依赖实现 FIPS 202 / 203 ML-KEM / 204 ML-DSA / 205 SLH-DSA，通过全部 48/48 项标准向量测试。',
      en: 'Zero-OpenSSL C++20 kernels for FIPS 202, ML-KEM, ML-DSA, and SLH-DSA passing 48/48 NIST and RFC known-answer tests.',
    },
    {
      zh: 'X25519 + ML-KEM-768 混合信封具备常量时间 1-bit 篡改隐式拒绝，配套哈希链 KMS 与 CycloneDX 1.6 CBOM 扫描。',
      en: 'X25519 + ML-KEM-768 hybrid envelope enforces constant-time 1-bit tamper rejection alongside hash-chained KMS and CBOM scanning.',
    },
  ],
  'cognitive-lagrange-point': [
    {
      zh: '三幕式架构串联 Engine A 三道筛子、Engine B 可逆第三路径生成与 Monte Carlo 顺逆风时间线模拟。',
      en: 'Three-act pipeline chains Engine A structural sieves, Engine B reversible Third-Path synthesis, and Monte Carlo timeline simulation.',
    },
    {
      zh: '内置零密钥离线演示引擎（--demo）及完整版故事板 + 一页汇报版 fpdf2 双轨 PDF 导出。',
      en: 'Includes an offline zero-key --demo mode and a dual-track fpdf2 publisher producing full storyboard and 1-page executive PDFs.',
    },
  ],
  'law-exam-atlas': [
    {
      zh: '串联 1,579 道历年真题、80 个核心考点、6,025 条可追溯图谱边与五科 27 阶审题逻辑路径。',
      en: 'Connects 1,579 past exam questions, 80 core legal concepts, 6,025 traceable edges, and 5 subject reasoning flowcharts.',
    },
    {
      zh: '同时输出 JSON 与脚本直载 JS 双载荷，兼顾 GitHub Pages 在线浏览与本地 file:// 零服务器双击即开。',
      en: 'Generates dual JSON and script-loadable JS payloads so the workbench runs both on GitHub Pages and offline via file://.',
    },
  ],
  'meta-dev-agent': [
    {
      zh: '遵循 Python LEGB 作用域规则精准拦截阻塞内置 input()，避免误伤自定义对象方法调用。',
      en: 'Applies Python LEGB lexical scope analysis to block builtin input() hangs without false positives on object methods.',
    },
    {
      zh: '内置确定性 --dry-run 管线完整复现缺陷注入、pytest 失败归因、自动修复与门禁放行闭环。',
      en: 'Ships a deterministic zero-key --dry-run pipeline verifying defect injection, QA attribution, self-healing, and gate pass.',
    },
  ],
  tuiyanju: [
    {
      zh: '暗房独白阶段为每位角色分配独立 asyncio 上下文窗口，彻底隔离前序发言迎合偏差。',
      en: 'Isolates each stakeholder inside an independent asyncio context window during dark-room monologues to prevent groupthink bleed.',
    },
    {
      zh: '配备 10 组基准案例（evals/cases.jsonl）与 JSON Schema + 100 分制量化张力评测运行器。',
      en: 'Validated by a 10-case benchmark suite and automated 100-point rubric runner scoring structural rigor and multi-view tension.',
    },
  ],
  'viralforge-ai': [
    {
      zh: 'Nova 至 Pulse 七角色经细粒度 SSE 事件流实时推送定位楔子、多平台成稿与就绪度评分。',
      en: 'Streams per-agent artifacts from Nova through Pulse into a Next.js 15 Command Center with a 0-to-100 readiness score.',
    },
    {
      zh: '采用最大余额法（Largest Remainder Method）切分多渠道整数预算，从冷启动起保持总额零误差守恒。',
      en: 'Allocates integer channel budgets via the Largest Remainder Method so total spend sums exactly with zero rounding drift.',
    },
  ],
  'heartfinding-2': [
    {
      zh: '零第三方运行时依赖启动 CLI 与 WSGI Web 工坊，支持 30 位原型与 7 阶人格水晶凝练。',
      en: 'Launches both CLI and local WSGI Web Studio on pure Python 3.10+ stdlib across 30 archetypes and 7-stage crystal synthesis.',
    },
    {
      zh: '状态写入经同目录临时文件校验后执行 os.replace 原子替换，支持直出标准 SillyTavern V2 角色卡。',
      en: 'Protects state via temp-file verification plus atomic os.replace swaps and exports compliant SillyTavern chara_card_v2 JSON.',
    },
  ],
};

function resolveFilterGroup(project: CatalogProjectItem): Exclude<FilterGroup, 'all'> {
  if (project.category === 'quantum') {
    return 'quantum';
  }
  if (project.category === 'knowledge-systems') {
    return 'knowledge-systems';
  }
  return 'agent-ai';
}

function formatRowTelemetry(project: CatalogProjectItem, locale: Locale): string {
  if (project.status === 'in-rd') {
    return locale === 'zh'
      ? '正在研发 · In R&D（个人本地纯软件双栈）'
      : 'In R&D · Personal Local Pure-Software Suite';
  }

  const parts: string[] = [locale === 'zh' ? '公开已核验' : 'Verified Public'];
  if (typeof project.stars === 'number' && project.stars > 0) {
    parts.push(`${project.stars.toLocaleString('en-US')} ★`);
  }
  if (typeof project.forks === 'number' && project.forks > 0) {
    parts.push(`${project.forks} Forks`);
  }
  if (project.liveUrl) {
    parts.push(locale === 'zh' ? '在线交互演示' : 'Live Demo');
  } else {
    parts.push(locale === 'zh' ? '公开开源仓库' : 'Public Repo');
  }
  if (project.license) {
    parts.push(project.license);
  }
  return parts.join(' · ');
}

function statusDotColor(status: VerificationStatus): string {
  switch (status) {
    case 'in-rd':
      return '#D97706';
    case 'verified-public':
      return '#0284C7';
  }
}

function statusAccentColor(status: VerificationStatus): string {
  switch (status) {
    case 'in-rd':
      return 'var(--accent-gold)';
    case 'verified-public':
      return 'var(--accent-cyan)';
  }
}

interface PrimaryActionSpec {
  href: string;
  label: string;
  external: boolean;
}

function resolvePrimaryAction(
  project: CatalogProjectItem,
  locale: Locale,
): PrimaryActionSpec | null {
  if (project.liveUrl) {
    return {
      href: project.liveUrl,
      label: locale === 'zh' ? '打开在线交互演示' : 'Open Live Demo',
      external: true,
    };
  }
  if (project.repoUrl) {
    return {
      href: project.repoUrl,
      label: locale === 'zh' ? '访问 GitHub 仓库' : 'View on GitHub',
      external: true,
    };
  }
  if (project.category === 'quantum') {
    return {
      href: '#quantum',
      label: locale === 'zh' ? '前往量子交互实验台' : 'Inspect Quantum Lab',
      external: false,
    };
  }
  return null;
}

function isTwinFlagshipProject(project: CatalogProjectItem): boolean {
  return project.id === 'companion-space' || project.id === 'apex-cluster';
}

function ProjectVisualPlate({
  project,
  locale,
  active,
  compactDesktop = false,
}: {
  project: EnrichedCatalogItem;
  locale: Locale;
  active: boolean;
  compactDesktop?: boolean;
}) {
  return (
    <div
      className="relative w-full overflow-hidden"
      style={{
        backgroundColor: '#F8FAFE',
        borderBottom: '1px solid var(--line-subtle)',
      }}
    >
      <FlowMediaStage
        slotId={project.flowSlotId ?? 'flagship-law-atlas'}
        variant="cinema-card"
        locale={locale}
        active={active}
        showControls={active}
        aspectClassName={compactDesktop ? 'aspect-[21/9] w-full' : undefined}
        className="!rounded-none"
      />
    </div>
  );
}

export function ProjectsPreviewSection({ locale }: ProjectsPreviewSectionProps) {
  const reducedMotion = useReducedMotion();
  const finePointerRef = useRef<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      finePointerRef.current = false;
      return;
    }
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const sync = () => {
      finePointerRef.current = mq.matches;
    };
    sync();
    mq.addEventListener('change', sync);
    return () => {
      mq.removeEventListener('change', sync);
    };
  }, []);

  const handleCardPointerMove = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (reducedMotion || !finePointerRef.current) {
        return;
      }
      const el = event.currentTarget;
      const rect = el.getBoundingClientRect();
      const x = Math.max(0, Math.min(rect.width, event.clientX - rect.left));
      const y = Math.max(0, Math.min(rect.height, event.clientY - rect.top));
      el.style.setProperty('--spot-x', `${x.toFixed(1)}px`);
      el.style.setProperty('--spot-y', `${y.toFixed(1)}px`);
      el.style.setProperty('--spot-opacity', '1');
    },
    [reducedMotion],
  );

  const handleCardPointerLeave = useCallback((event: PointerEvent<HTMLElement>) => {
    event.currentTarget.style.setProperty('--spot-opacity', '0');
  }, []);

  const catalogItems: readonly EnrichedCatalogItem[] = useMemo(
    () =>
      SEED_PROJECTS.map((item) => ({
        ...item,
        filterGroup: resolveFilterGroup(item),
        engineeringBullets: EXTRA_BULLETS_BY_ID[item.id] ?? [],
      })),
    [],
  );

  const [filter, setFilter] = useState<FilterGroup>('all');
  const [activeId, setActiveId] = useState<string>(
    () => catalogItems[0]?.id ?? 'companion-space',
  );
  const [mobileOpenId, setMobileOpenId] = useState<string>(
    () => catalogItems[0]?.id ?? 'companion-space',
  );

  // M11 Async Transition Token Guard (prevents stale hover/scrub race conditions)
  const switchTokenRef = useRef<number>(0);
  const hoverTimerRef = useRef<number | null>(null);
  const pointerLockUntilRef = useRef<number>(0);
  const rowButtonRefs = useRef<Array<HTMLDivElement | null>>([]);

  const lockManualPriority = useCallback((durationMs = 2200) => {
    pointerLockUntilRef.current = Date.now() + durationMs;
  }, []);

  const filteredProjects = useMemo(() => {
    if (filter === 'all') {
      return catalogItems;
    }
    return catalogItems.filter((project) => project.filterGroup === filter);
  }, [catalogItems, filter]);

  const activeIndex = useMemo(() => {
    const idx = filteredProjects.findIndex((item) => item.id === activeId);
    return idx >= 0 ? idx : 0;
  }, [activeId, filteredProjects]);

  useEffect(() => {
    rowButtonRefs.current.length = filteredProjects.length;
  }, [filteredProjects.length]);

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(hoverTimerRef.current);
      }
    };
  }, []);

  // Desktop (>=768px) scroll-linked active project tracking across the upper-middle reading band (~33% vh)
  useEffect(() => {
    if (typeof window === 'undefined' || filteredProjects.length <= 1) {
      return undefined;
    }

    let rafId: number | null = null;

    const evaluateScrollActiveRow = () => {
      rafId = null;
      if (window.innerWidth < 768 || Date.now() < pointerLockUntilRef.current) {
        return;
      }

      const vh = window.innerHeight;
      if (vh <= 0) {
        return;
      }

      const firstNode = rowButtonRefs.current[0];
      const lastNode = rowButtonRefs.current[filteredProjects.length - 1];
      if (!firstNode || !lastNode) {
        return;
      }

      const firstRect = firstNode.getBoundingClientRect();
      const lastRect = lastNode.getBoundingClientRect();
      if (firstRect.top > vh * 0.76 || lastRect.bottom < vh * 0.14) {
        return;
      }

      const readingBandY = vh * 0.33;
      let bestIndex = -1;
      let bestSpanDist = Number.POSITIVE_INFINITY;
      let bestCenterDist = Number.POSITIVE_INFINITY;

      for (let i = 0; i < filteredProjects.length; i += 1) {
        const node = rowButtonRefs.current[i];
        if (!node) continue;
        const rect = node.getBoundingClientRect();
        const spanDist =
          readingBandY >= rect.top && readingBandY <= rect.bottom
            ? 0
            : Math.min(
                Math.abs(rect.top - readingBandY),
                Math.abs(rect.bottom - readingBandY),
              );
        const centerDist = Math.abs((rect.top + rect.bottom) * 0.5 - readingBandY);

        if (
          spanDist < bestSpanDist ||
          (spanDist === bestSpanDist && centerDist < bestCenterDist)
        ) {
          bestSpanDist = spanDist;
          bestCenterDist = centerDist;
          bestIndex = i;
        }
      }

      const candidate = bestIndex >= 0 ? filteredProjects[bestIndex] : undefined;
      if (candidate) {
        setActiveId((prev) => (prev === candidate.id ? prev : candidate.id));
      }
    };

    const handleScroll = () => {
      if (rafId !== null) {
        return;
      }
      rafId = window.requestAnimationFrame(evaluateScrollActiveRow);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [filteredProjects]);

  const commitActiveSelection = useCallback((nextId: string, immediate = false) => {
    switchTokenRef.current += 1;
    const token = switchTokenRef.current;

    if (hoverTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }

    if (immediate || typeof window === 'undefined') {
      setActiveId((prev) => (prev === nextId ? prev : nextId));
      return;
    }

    hoverTimerRef.current = window.setTimeout(() => {
      if (token !== switchTokenRef.current) {
        return;
      }
      setActiveId((prev) => (prev === nextId ? prev : nextId));
    }, 28);
  }, []);

  const handleFilterChange = useCallback(
    (nextFilter: FilterGroup) => {
      switchTokenRef.current += 1;
      if (hoverTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = null;
      }

      setFilter(nextFilter);
      const nextList =
        nextFilter === 'all'
          ? catalogItems
          : catalogItems.filter((item) => item.filterGroup === nextFilter);

      if (nextList.length > 0 && !nextList.some((item) => item.id === activeId)) {
        setActiveId(nextList[0].id);
        setMobileOpenId(nextList[0].id);
      }
    },
    [activeId, catalogItems],
  );

  const filterOptions: readonly SegmentedTabOption<FilterGroup>[] = useMemo(
    () => [
      {
        value: 'all',
        label: locale === 'zh' ? '全部项目' : 'All',
      },
      {
        value: 'quantum',
        label: locale === 'zh' ? '量子预研' : 'Quantum R&D',
      },
      {
        value: 'agent-ai',
        label: locale === 'zh' ? '多智能体集群' : 'Multi-Agent',
      },
      {
        value: 'knowledge-systems',
        label: locale === 'zh' ? '知识图谱与应用' : 'Knowledge & Apps',
      },
    ],
    [locale],
  );

  const handleRowClick = (projectId: string) => {
    lockManualPriority();
    commitActiveSelection(projectId, true);
    setMobileOpenId((prev) => (prev === projectId ? '' : projectId));
  };

  const handleStepPreview = useCallback(
    (delta: -1 | 1) => {
      const total = filteredProjects.length;
      if (total <= 1) return;
      lockManualPriority();
      const nextIdx = (activeIndex + delta + total) % total;
      const nextProj = filteredProjects[nextIdx];
      if (nextProj) {
        commitActiveSelection(nextProj.id, true);
      }
    },
    [activeIndex, commitActiveSelection, filteredProjects, lockManualPriority],
  );

  const handleRowKeyDown = (
    event: KeyboardEvent<HTMLDivElement>,
    index: number,
    projectId: string,
  ) => {
    const total = filteredProjects.length;
    if (total === 0) return;

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleRowClick(projectId);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      lockManualPriority();
      const nextIdx = (index + 1) % total;
      const nextProj = filteredProjects[nextIdx];
      if (nextProj) {
        rowButtonRefs.current[nextIdx]?.focus();
        commitActiveSelection(nextProj.id, true);
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      lockManualPriority();
      const prevIdx = (index - 1 + total) % total;
      const prevProj = filteredProjects[prevIdx];
      if (prevProj) {
        rowButtonRefs.current[prevIdx]?.focus();
        commitActiveSelection(prevProj.id, true);
      }
    }
  };

  const totalCount = filteredProjects.length;

  return (
    <section
      id="projects"
      className="relative overflow-x-clip py-24 lg:py-32"
      style={{
        overflowX: 'clip',
        backgroundColor: 'var(--bg-chamber)',
        borderTop: '1px solid var(--line-subtle)',
      }}
    >
      {/* Luminous optical quartz ambient top reflection */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[360px]"
        style={{
          background:
            'radial-gradient(60% 44% at 22% 0%, rgba(255, 255, 255, 0.72) 0%, rgba(235, 240, 248, 0) 72%), radial-gradient(48% 38% at 84% 6%, rgba(2, 132, 199, 0.07) 0%, rgba(235, 240, 248, 0) 70%)',
        }}
      />

      {/* Atelier Sky-Paper & Fine-Art Botanical/Ripple Margin Vignettes */}
      <AtelierBackdrop chapter="projects" zIndexClass="z-0" />

      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-6 lg:px-10">
        <div className="max-w-3xl">
          <h2 className="type-heading" style={{ color: 'var(--text-primary)' }}>
            {locale === 'zh'
              ? '个人开源仓库与纯软件量子研发矩阵'
              : 'Personal open-source repositories and pure-software quantum R&D'}
          </h2>
          <p className="type-body mt-4" style={{ color: 'var(--text-muted)' }}>
            {locale === 'zh'
              ? `完整收录个人独立构建的 ${GITHUB_PROFILE_STATS.totalPublicOriginalRepos} 个公开开源仓库（累计 ${GITHUB_PROFILE_STATS.totalStars.toLocaleString('en-US')} ★ 与 ${GITHUB_PROFILE_STATS.totalForks} Forks）与 ${GITHUB_PROFILE_STATS.activeQuantumPlatforms} 套正在本地推进的纯软件量子仿真及抗量子密码研发套件（共 ${GITHUB_PROFILE_STATS.totalPersonalWorks} 项个人原创工程）。`
              : `Catalogs ${GITHUB_PROFILE_STATS.totalPublicOriginalRepos} personal public open-source repositories (${GITHUB_PROFILE_STATS.totalStars.toLocaleString('en-US')} ★ and ${GITHUB_PROFILE_STATS.totalForks} forks) alongside ${GITHUB_PROFILE_STATS.activeQuantumPlatforms} active local pure-software quantum simulation and post-quantum cryptography R&D suites (${GITHUB_PROFILE_STATS.totalPersonalWorks} personal works).`}
          </p>
        </div>

        {/* Filter Bar + Tabular Portfolio Telemetry */}
        <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <SegmentedTabs
            ariaLabel={
              locale === 'zh' ? '按工程领域筛选项目' : 'Filter projects by domain'
            }
            options={filterOptions}
            value={filter}
            onChange={handleFilterChange}
            role="tablist"
            className="w-full sm:w-fit"
          />

          <p
            className="type-sm tabular-nums"
            style={{ color: 'var(--text-muted)' }}
          >
            {locale === 'zh'
              ? `当前展示 ${totalCount} 项个人工程 · 公开仓库累计 ${GITHUB_PROFILE_STATS.totalStars.toLocaleString('en-US')} ★ · ${GITHUB_PROFILE_STATS.totalForks} Forks`
              : `Showing ${totalCount} personal works · ${GITHUB_PROFILE_STATS.totalStars.toLocaleString('en-US')} ★ · ${GITHUB_PROFILE_STATS.totalForks} forks`}
          </p>
        </div>

        {/* M11 Split: 7-Col Optical Crystal Spotlight Cards + 5-Col Sticky 4-Layer Depth Stack */}
        <div className="mt-10 grid gap-8 md:grid-cols-12 md:items-start lg:gap-11">
          {/* Left 7 Columns: 10 Optical Crystal Project Spotlight Cards */}
          <div className="flex flex-col gap-3.5 md:col-span-7">
            {filteredProjects.map((project, index) => {
              const isSelected = index === activeIndex;
              const isMobileExpanded = mobileOpenId === project.id;
              const mobilePanelId = `project-preview-${project.id}`;
              const primaryAction = resolvePrimaryAction(project, locale);
              const isTwinFlagship = isTwinFlagshipProject(project);
              const isWarmAccent = project.status === 'in-rd' || isTwinFlagship;

              return (
                <article
                  key={project.id}
                  onPointerMove={handleCardPointerMove}
                  onPointerLeave={handleCardPointerLeave}
                  className="relative overflow-hidden rounded-2xl"
                  style={{
                    backgroundColor: isSelected ? '#FFFFFF' : 'rgba(255, 255, 255, 0.84)',
                    border: isSelected
                      ? isWarmAccent
                        ? '1px solid rgba(158, 88, 0, 0.34)'
                        : '1px solid rgba(0, 102, 184, 0.32)'
                      : '1px solid rgba(11, 19, 36, 0.10)',
                    boxShadow: isSelected
                      ? '0 18px 44px rgba(15, 28, 58, 0.08), inset 0 1px 0 #FFFFFF'
                      : '0 6px 18px rgba(15, 28, 58, 0.04), inset 0 1px 0 rgba(255, 255, 255, 0.92)',
                    transitionProperty: 'background-color, border-color, box-shadow',
                    transitionDuration: '180ms',
                    transitionTimingFunction: 'var(--ease-out-quart)',
                  }}
                >
                  {/* Daylight hover refraction spotlight */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-[inherit]"
                    style={{
                      opacity: 'var(--spot-opacity, 0)',
                      background: isWarmAccent
                        ? 'radial-gradient(360px circle at var(--spot-x, 50%) var(--spot-y, 24%), rgba(217, 119, 6, 0.09) 0%, rgba(2, 132, 199, 0.04) 42%, rgba(255, 255, 255, 0) 72%)'
                        : 'radial-gradient(360px circle at var(--spot-x, 50%) var(--spot-y, 24%), rgba(2, 132, 199, 0.09) 0%, rgba(217, 119, 6, 0.04) 42%, rgba(255, 255, 255, 0) 72%)',
                      transitionProperty: 'opacity',
                      transitionDuration: '180ms',
                      transitionTimingFunction: 'var(--ease-out-quart)',
                    }}
                  />

                  <div
                    ref={(node) => {
                      rowButtonRefs.current[index] = node;
                    }}
                    role="button"
                    tabIndex={0}
                    aria-expanded={isMobileExpanded}
                    aria-controls={mobilePanelId}
                    onMouseEnter={() => {
                      if (
                        typeof window !== 'undefined' &&
                        window.matchMedia('(hover: hover) and (pointer: fine)').matches
                      ) {
                        lockManualPriority();
                        commitActiveSelection(project.id, false);
                      }
                    }}
                    onFocus={() => {
                      lockManualPriority();
                      commitActiveSelection(project.id, true);
                    }}
                    onClick={() => handleRowClick(project.id)}
                    onKeyDown={(event) => handleRowKeyDown(event, index, project.id)}
                    className="group relative z-10 cursor-pointer px-4 py-5 sm:px-6 sm:py-6"
                    style={{
                      minHeight: '48px',
                    }}
                  >
                    {/* Left 3px coherent optical selection indicator */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-3 left-0 w-[3px] origin-center rounded-r-full"
                      style={{
                        backgroundColor: isWarmAccent
                          ? 'var(--accent-gold)'
                          : 'var(--accent-cyan)',
                        transform: isSelected ? 'scaleY(1)' : 'scaleY(0)',
                        opacity: isSelected ? 1 : 0,
                        transitionProperty: 'transform, opacity',
                        transitionDuration: '200ms',
                        transitionTimingFunction: 'var(--ease-out-quart)',
                      }}
                    />

                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                          <h3
                            className="type-subhead"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {pickText(project.title, locale)}
                          </h3>
                          {isTwinFlagship && typeof project.stars === 'number' ? (
                            <span
                              className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 type-sm tabular-nums"
                              style={{
                                backgroundColor: 'rgba(200, 116, 10, 0.10)',
                                border: '1px solid rgba(158, 88, 0, 0.28)',
                                color: 'var(--accent-gold)',
                                fontWeight: 600,
                              }}
                            >
                              <Star className="h-3.5 w-3.5 shrink-0 fill-current" aria-hidden="true" />
                              <span>{project.stars.toLocaleString('en-US')}</span>
                            </span>
                          ) : null}
                        </div>

                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                          <p
                            className="inline-flex items-center gap-2 type-sm tabular-nums"
                            style={{
                              color: statusAccentColor(project.status),
                              fontWeight: 600,
                            }}
                          >
                            <span
                              aria-hidden="true"
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{ backgroundColor: statusDotColor(project.status) }}
                            />
                            <span>{formatRowTelemetry(project, locale)}</span>
                          </p>
                          {isTwinFlagship ? (
                            <a
                              href="#flagships"
                              onClick={(event) => event.stopPropagation()}
                              className="interactive-transition inline-flex items-center gap-1 type-sm no-underline hover:!text-[var(--text-primary)]"
                              style={{ color: 'var(--accent-gold)', fontWeight: 600 }}
                            >
                              <span>
                                {locale === 'zh' ? '返回旗舰交互展厅 ↑' : 'Flagship Theater ↑'}
                              </span>
                            </a>
                          ) : null}
                        </div>
                      </div>

                      {/* Mobile (<768px) inline expand indicator */}
                      <span
                        aria-hidden="true"
                        className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center md:hidden"
                        style={{
                          color: isMobileExpanded
                            ? 'var(--accent-cyan)'
                            : 'var(--text-muted)',
                          transform: isMobileExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                          transitionProperty: 'transform, color',
                          transitionDuration: '180ms',
                          transitionTimingFunction: 'var(--ease-out-quart)',
                        }}
                      >
                        <ChevronDown className="h-4 w-4" />
                      </span>
                    </div>

                    <p
                      className="type-body mt-3"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {pickText(project.summary, locale)}
                    </p>

                    <p
                      className="type-sm mt-3"
                      style={{ color: 'var(--text-muted)', fontWeight: 500 }}
                    >
                      {project.techStack.join(' · ')}
                    </p>
                  </div>

                  {/* Mobile (<768px) Accessible Inline Architectural Preview (zero nested card borders) */}
                  {isMobileExpanded ? (
                    <div
                      id={mobilePanelId}
                      className="relative z-10 md:hidden"
                      style={{ borderTop: '1px solid var(--line-subtle)' }}
                    >
                      <ProjectVisualPlate
                        project={project}
                        locale={locale}
                        active={isMobileExpanded}
                      />
                      <div className="p-4 sm:p-6">
                        <p
                          className="type-body"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {pickText(project.architectureHighlight, locale)}
                        </p>

                        {project.engineeringBullets.length > 0 ? (
                          <ul
                            className="mt-3 space-y-2 pl-4"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {project.engineeringBullets.map((bullet, bIdx) => (
                              <li key={bIdx} className="type-body list-disc">
                                {pickText(bullet, locale)}
                              </li>
                            ))}
                          </ul>
                        ) : null}

                        <p
                          className="type-sm mt-4"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {pickText(project.factualBoundary, locale)}
                        </p>

                        {project.liveUrl && project.repoUrl ? (
                          <p
                            className="type-sm mt-2 break-all"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {locale === 'zh' ? '源码仓库：' : 'Source repo: '}
                            <a
                              href={project.repoUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="underline decoration-[rgba(71,88,114,0.42)] underline-offset-4 hover:text-[var(--text-primary)]"
                              style={{ color: 'var(--accent-cyan)', fontWeight: 500 }}
                            >
                              {project.repoUrl.replace('https://', '')}
                            </a>
                          </p>
                        ) : null}

                        {primaryAction ? (
                          <div className="mt-5 flex flex-wrap items-center gap-3">
                            <a
                              href={primaryAction.href}
                              target={primaryAction.external ? '_blank' : undefined}
                              rel={primaryAction.external ? 'noreferrer' : undefined}
                              className="interactive-transition inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2.5 type-sm no-underline hover:opacity-92"
                              style={{
                                backgroundColor:
                                  project.status === 'in-rd' ? '#0B1324' : '#005299',
                                color: '#FFFFFF',
                                fontWeight: 600,
                              }}
                            >
                              <span>{primaryAction.label}</span>
                              <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                            </a>
                            {isTwinFlagship ? (
                              <a
                                href="#flagships"
                                className="interactive-transition inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-4 py-2.5 type-sm no-underline hover:bg-[rgba(158,88,0,0.10)]"
                                style={{
                                  borderColor: 'rgba(158, 88, 0, 0.30)',
                                  backgroundColor: 'rgba(200, 116, 10, 0.07)',
                                  color: 'var(--accent-gold)',
                                  fontWeight: 600,
                                }}
                              >
                                <span>
                                  {locale === 'zh' ? '交互旗舰展厅 ↑' : 'Flagship Theater ↑'}
                                </span>
                              </a>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>

          {/* Right 5 Columns (>=768px): Sticky 4-Layer Synchronized Depth Preview Stack */}
          <div className="hidden md:col-span-5 md:block md:self-start md:sticky md:top-20">
            {/* Compact Active Index & Quick-Stepper Header Bar */}
            <div
              className="mb-2.5 mr-5 flex items-center justify-between gap-3 rounded-xl border px-3.5 py-1.5"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.90)',
                borderColor: 'rgba(11, 19, 36, 0.10)',
                boxShadow: '0 6px 18px rgba(15, 28, 58, 0.04), inset 0 1px 0 #FFFFFF',
              }}
            >
              <div className="flex items-center gap-2.5 type-sm tabular-nums">
                <span
                  style={{
                    color: 'var(--accent-cyan)',
                    fontWeight: 700,
                  }}
                >
                  {`${String(activeIndex + 1).padStart(2, '0')} / ${String(totalCount).padStart(2, '0')}`}
                </span>
                <span aria-hidden="true" style={{ color: 'var(--line-subtle)' }}>
                  |
                </span>
                <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>
                  {locale === 'zh' ? '滚动 / 悬停同步预览' : 'Scroll & Hover Preview'}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleStepPreview(-1)}
                  disabled={totalCount <= 1}
                  aria-label={locale === 'zh' ? '预览上一个项目' : 'Previous project preview'}
                  className="interactive-transition inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border hover:bg-[#F4F7FC] disabled:cursor-not-allowed disabled:opacity-45"
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderColor: 'rgba(11, 19, 36, 0.10)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => handleStepPreview(1)}
                  disabled={totalCount <= 1}
                  aria-label={locale === 'zh' ? '预览下一个项目' : 'Next project preview'}
                  className="interactive-transition inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border hover:bg-[#F4F7FC] disabled:cursor-not-allowed disabled:opacity-45"
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderColor: 'rgba(11, 19, 36, 0.10)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="relative pr-5 pb-3">
              {filteredProjects.map((project, k) => {
                const n = filteredProjects.length;
                const offset = n > 0 ? (k - activeIndex + n) % n : 0;

                // M11 exact depth-role derivation: center (0), next (1), prev (n - 1), back (others)
                let transformValue = 'translate3d(0, 24px, 0) scale(0.88)';
                let opacityValue = 0;
                let zIndexValue = 1;
                const isCenter = offset === 0;

                if (offset === 0) {
                  transformValue = 'translate3d(0, 0, 0) scale(1)';
                  opacityValue = 1;
                  zIndexValue = 4;
                } else if (offset === 1) {
                  transformValue = 'translate3d(16px, 12px, 0) scale(0.95)';
                  opacityValue = 0.72;
                  zIndexValue = 3;
                } else if (n > 2 && offset === n - 1) {
                  transformValue = 'translate3d(-12px, 18px, 0) scale(0.91)';
                  opacityValue = 0.42;
                  zIndexValue = 2;
                }

                const primaryAction = resolvePrimaryAction(project, locale);
                const isTwinFlagship = isTwinFlagshipProject(project);
                const isWarmAccent = project.status === 'in-rd' || isTwinFlagship;

                return (
                  <div
                    key={project.id}
                    aria-hidden={!isCenter}
                    className="overflow-hidden rounded-2xl"
                    style={{
                      display: opacityValue === 0 ? 'none' : 'block',
                      position: isCenter ? 'relative' : 'absolute',
                      top: isCenter ? undefined : 0,
                      left: isCenter ? undefined : 0,
                      right: isCenter ? undefined : '20px',
                      bottom: isCenter ? undefined : '12px',
                      zIndex: zIndexValue,
                      opacity: opacityValue,
                      transform: transformValue,
                      pointerEvents: isCenter ? 'auto' : 'none',
                      visibility: opacityValue === 0 ? 'hidden' : 'visible',
                      background: isCenter
                        ? 'linear-gradient(165deg, #FFFFFF 0%, #F9FBFF 100%)'
                        : '#F8FAFE',
                      border: isCenter
                        ? isWarmAccent
                          ? '1px solid rgba(158, 88, 0, 0.32)'
                          : '1px solid rgba(0, 102, 184, 0.28)'
                        : '1px solid rgba(11, 19, 36, 0.11)',
                      boxShadow: isCenter
                        ? '0 20px 46px rgba(15, 28, 58, 0.10), 0 2px 6px rgba(15, 28, 58, 0.04), inset 0 1px 0 #FFFFFF'
                        : '0 10px 24px rgba(15, 28, 58, 0.05)',
                      transitionProperty: reducedMotion
                        ? 'none'
                        : 'transform, opacity, border-color, box-shadow, visibility',
                      transitionDuration: reducedMotion ? '0ms' : '220ms',
                      transitionTimingFunction: 'var(--ease-out-quart)',
                    }}
                  >
                    <ProjectVisualPlate
                      project={project}
                      locale={locale}
                      active={isCenter}
                      compactDesktop
                    />

                    <div className="p-4 lg:px-5 lg:py-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3
                          className="type-subhead"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {pickText(project.title, locale)}
                        </h3>
                        {isTwinFlagship && typeof project.stars === 'number' ? (
                          <span
                            className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 type-sm tabular-nums"
                            style={{
                              backgroundColor: 'rgba(200, 116, 10, 0.10)',
                              border: '1px solid rgba(158, 88, 0, 0.28)',
                              color: 'var(--accent-gold)',
                              fontWeight: 600,
                            }}
                          >
                            <Star className="h-3.5 w-3.5 shrink-0 fill-current" aria-hidden="true" />
                            <span>{project.stars.toLocaleString('en-US')}</span>
                          </span>
                        ) : null}
                      </div>
                      <p
                        className="type-sm tabular-nums mt-1"
                        style={{
                          color: statusAccentColor(project.status),
                          fontWeight: 600,
                        }}
                      >
                        {pickText(project.subtitle, locale)}
                      </p>

                      {project.languages && project.languages.length > 0 ? (
                        <div className="mt-2.5 flex flex-col gap-1">
                          <div
                            className="flex h-1.5 w-full overflow-hidden rounded-full"
                            style={{
                              backgroundColor: '#EBF0F8',
                              border: '1px solid rgba(11, 19, 36, 0.08)',
                            }}
                            aria-hidden="true"
                          >
                            {project.languages.map((lang) => (
                              <span
                                key={lang.name}
                                style={{
                                  width: `${lang.sharePct}%`,
                                  backgroundColor: lang.color,
                                }}
                              />
                            ))}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 type-sm tabular-nums">
                            {project.languages.map((lang) => (
                              <span
                                key={lang.name}
                                className="inline-flex items-center gap-1.5"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                <span
                                  className="h-2 w-2 shrink-0 rounded-full"
                                  style={{ backgroundColor: lang.color }}
                                  aria-hidden="true"
                                />
                                <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
                                  {lang.name}
                                </span>
                                <span>{lang.sharePct.toFixed(1)}%</span>
                              </span>
                            ))}
                          </div>
                        </div>
                      ) : null}

                      {project.liveUrl && project.repoUrl ? (
                        <p
                          className="type-sm mt-1.5 break-all"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {locale === 'zh' ? '源码仓库：' : 'Source repo: '}
                          <a
                            href={project.repoUrl}
                            target="_blank"
                            rel="noreferrer"
                            tabIndex={isCenter ? 0 : -1}
                            className="underline decoration-[rgba(71,88,114,0.42)] underline-offset-4 hover:text-[var(--text-primary)]"
                            style={{ color: 'var(--accent-cyan)', fontWeight: 500 }}
                          >
                            {project.repoUrl.replace('https://', '')}
                          </a>
                        </p>
                      ) : null}

                      <p
                        className="type-sm mt-2.5"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {pickText(project.architectureHighlight, locale)}
                      </p>

                      {project.engineeringBullets.length > 0 ? (
                        <ul
                          className="mt-2 space-y-1 pl-4"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {project.engineeringBullets.map((bullet, bIdx) => (
                            <li key={bIdx} className="type-sm list-disc">
                              {pickText(bullet, locale)}
                            </li>
                          ))}
                        </ul>
                      ) : null}

                      <div
                        className="mt-3 pt-2.5"
                        style={{ borderTop: '1px solid var(--line-subtle)' }}
                      >
                        <p
                          className="type-sm"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {pickText(project.factualBoundary, locale)}
                        </p>

                        {primaryAction ? (
                          <div className="mt-3 flex flex-wrap items-center gap-2.5">
                            <a
                              href={primaryAction.href}
                              target={primaryAction.external ? '_blank' : undefined}
                              rel={primaryAction.external ? 'noreferrer' : undefined}
                              tabIndex={isCenter ? 0 : -1}
                              className="interactive-transition inline-flex min-h-[40px] items-center gap-2 rounded-lg px-4 py-2 type-sm no-underline hover:opacity-92"
                              style={{
                                backgroundColor:
                                  project.status === 'in-rd' ? '#0B1324' : '#005299',
                                color: '#FFFFFF',
                                fontWeight: 600,
                              }}
                            >
                              <span>{primaryAction.label}</span>
                              <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                            </a>
                            {isTwinFlagship ? (
                              <a
                                href="#flagships"
                                tabIndex={isCenter ? 0 : -1}
                                className="interactive-transition inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3.5 py-2 type-sm no-underline hover:bg-[rgba(158,88,0,0.10)]"
                                style={{
                                  borderColor: 'rgba(158, 88, 0, 0.30)',
                                  backgroundColor: 'rgba(200, 116, 10, 0.07)',
                                  color: 'var(--accent-gold)',
                                  fontWeight: 600,
                                }}
                              >
                                <span>
                                  {locale === 'zh' ? '旗舰交互展厅 ↑' : 'Flagship Theater ↑'}
                                </span>
                              </a>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Transparent Research Radar Callout Distinguishing Studied Open-Source Forks */}
        <div
          className="mt-14 rounded-2xl border p-5 sm:p-6"
          style={{
            backgroundColor: '#FFFFFF',
            borderColor: 'rgba(11, 19, 36, 0.10)',
            boxShadow: '0 14px 36px rgba(15, 28, 58, 0.05), inset 0 1px 0 #FFFFFF',
          }}
        >
          <div className="flex items-start gap-3">
            <GitFork
              className="mt-0.5 h-4 w-4 shrink-0"
              style={{ color: 'var(--accent-cyan)' }}
              aria-hidden="true"
            />
            <p className="type-sm" style={{ color: 'var(--text-muted)' }}>
              <strong style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                {locale === 'zh'
                  ? '开源研究参考透明披露（外部 Fork 仓库，非个人原创成果）：'
                  : 'Open-source research radar disclosure (studied upstream forks, never claimed as authored works): '}
              </strong>
              {locale === 'zh'
                ? 'GitHub 主页中的 Fork 仓库仅用于前沿架构研读与视觉机制参考，不计入上方个人原创成果，包括 '
                : 'Forked repositories on GitHub are retained strictly for architectural study and never counted among original works, including '}
              {RESEARCH_RADAR_FORKS.map((fork, idx) => (
                <span key={fork.upstreamRepo}>
                  {idx > 0 ? ' · ' : ''}
                  <a
                    href={fork.upstreamUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="underline decoration-[rgba(0,102,184,0.38)] underline-offset-4 hover:text-[var(--text-primary)]"
                    style={{ color: 'var(--accent-cyan)', fontWeight: 500 }}
                  >
                    {fork.upstreamRepo}
                  </a>
                  {` (${pickText(fork.researchFocus, locale)})`}
                </span>
              ))}
              .
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
