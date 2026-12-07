import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type PointerEvent,
} from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Cpu,
  GitFork,
  Layers,
  Search,
  ShieldCheck,
  Sliders,
  Sparkles,
  Star,
  TrendingUp,
} from 'lucide-react';
import { AtelierBackdrop } from '../components/AtelierBackdrop';
import { FlowMediaStage } from '../components/FlowMediaStage';
import { SegmentedTabs, type SegmentedTabOption } from '../components/SegmentedTabs';
import { FLAGSHIP_SPOTLIGHTS, GITHUB_PROFILE_STATS, pickText } from '../data';
import { useReducedMotion } from '../engine';
import type {
  ApexRouterPreset,
  ApexVelocityPoint,
  CompanionBoardPreset,
  FlagshipArchTab,
  FlagshipSpotlight,
  LanguageShare,
  LawQueryPreset,
  Locale,
} from '../types/site';

export interface FlagshipSpotlightSectionProps {
  locale: Locale;
}

/* -------------------------------------------------------------------------- */
/* Pointer Spotlight Tracker (fine pointer & non-reduced-motion gated)        */
/* -------------------------------------------------------------------------- */

function useSpotlightSurface(reducedMotion: boolean) {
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

  const onPointerMove = useCallback(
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

  const onPointerLeave = useCallback((event: PointerEvent<HTMLElement>) => {
    event.currentTarget.style.setProperty('--spot-opacity', '0');
  }, []);

  return { onPointerMove, onPointerLeave };
}

/* -------------------------------------------------------------------------- */
/* Proportional Language Distribution Bar                                     */
/* -------------------------------------------------------------------------- */

function LanguageShareBar({
  languages,
  locale,
}: {
  languages: readonly LanguageShare[];
  locale: Locale;
}) {
  return (
    <div
      className="flex flex-col gap-2"
      aria-label={locale === 'zh' ? '仓库语言构成比例' : 'Repository language breakdown'}
    >
      <div
        className="flex h-2 w-full overflow-hidden rounded-full"
        style={{
          backgroundColor: '#EBF0F8',
          border: '1px solid rgba(11, 19, 36, 0.09)',
        }}
      >
        {languages.map((lang) => (
          <span
            key={lang.name}
            style={{
              width: `${lang.sharePct}%`,
              backgroundColor: lang.color,
            }}
          />
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 type-sm tabular-nums">
        {languages.map((lang) => (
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
            <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{lang.name}</span>
            <span>{lang.sharePct.toFixed(1)}%</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Interactive Architecture Feature Tabs + Replayable Spec Bars               */
/* -------------------------------------------------------------------------- */

function FlagshipArchTabsPanel({
  tabs,
  locale,
  reducedMotion,
  ariaLabel,
  defaultAccent,
}: {
  tabs: readonly FlagshipArchTab[];
  locale: Locale;
  reducedMotion: boolean;
  ariaLabel: string;
  defaultAccent: 'cyan' | 'gold';
}) {
  const [activeTabId, setActiveTabId] = useState<string>(tabs[0]?.id ?? '');
  const [barsExpanded, setBarsExpanded] = useState<boolean>(reducedMotion);
  const userTakenOverRef = useRef<boolean>(false);

  const tabOptions: readonly SegmentedTabOption<string>[] = useMemo(
    () =>
      tabs.map((tab) => ({
        value: tab.id,
        label: pickText(tab.label, locale),
      })),
    [locale, tabs],
  );

  const activeTab = useMemo(
    () => tabs.find((tab) => tab.id === activeTabId) ?? tabs[0],
    [activeTabId, tabs],
  );

  /* Replayable metric bar fill on tab switch (immediately full under reduced motion) */
  useEffect(() => {
    if (reducedMotion) {
      setBarsExpanded(true);
      return undefined;
    }
    setBarsExpanded(false);
    let rafA = 0;
    let rafB = 0;
    rafA = window.requestAnimationFrame(() => {
      rafB = window.requestAnimationFrame(() => {
        setBarsExpanded(true);
      });
    });
    return () => {
      window.cancelAnimationFrame(rafA);
      window.cancelAnimationFrame(rafB);
    };
  }, [activeTabId, reducedMotion]);

  const handleTabChange = useCallback((nextId: string) => {
    userTakenOverRef.current = true;
    setActiveTabId(nextId);
  }, []);

  if (!activeTab) {
    return null;
  }

  return (
    <div
      className="mt-8 border-t pt-7"
      style={{ borderColor: 'var(--line-subtle)' }}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <span className="type-subhead" style={{ color: 'var(--text-primary)' }}>
          {locale === 'zh' ? '架构深度剖析' : 'Architecture Deep Dive'}
        </span>

        <div className="max-w-full">
          <SegmentedTabs
            ariaLabel={ariaLabel}
            role="tablist"
            options={tabOptions}
            value={activeTab.id}
            onChange={handleTabChange}
          />
        </div>
      </div>

      <div
        role="tabpanel"
        aria-live="polite"
        className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8"
      >
        <div className="flex flex-col gap-3.5 lg:col-span-6">
          <h4 className="type-subhead" style={{ color: 'var(--text-primary)' }}>
            {pickText(activeTab.headline, locale)}
          </h4>
          <p className="type-body" style={{ color: 'var(--text-muted)' }}>
            {pickText(activeTab.summary, locale)}
          </p>
          <ul className="mt-1 flex list-none flex-col gap-2.5 p-0">
            {activeTab.bullets.map((bullet, idx) => (
              <li
                key={`${activeTab.id}-b-${idx}`}
                className="flex items-start gap-2.5 type-sm"
                style={{ color: 'var(--text-primary)' }}
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0"
                  style={{
                    color:
                      defaultAccent === 'gold' ? 'var(--accent-gold)' : 'var(--accent-cyan)',
                  }}
                  aria-hidden="true"
                />
                <span>{pickText(bullet, locale)}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:col-span-6">
          {activeTab.metrics.map((metric, idx) => {
            const clampedPct = Math.max(8, Math.min(100, metric.fillPct));
            const scaleVal = barsExpanded ? clampedPct / 100 : 0.06;

            return (
              <div
                key={metric.id}
                className="flex flex-col justify-between gap-2.5 rounded-xl border p-4"
                style={{
                  backgroundColor: '#F6F9FE',
                  borderColor: 'var(--line-subtle)',
                  boxShadow: 'inset 0 1px 0 #FFFFFF',
                }}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="type-sm" style={{ color: 'var(--text-muted)' }}>
                    {pickText(metric.label, locale)}
                  </span>
                  <span
                    className="type-subhead shrink-0 tabular-nums"
                    style={{
                      color:
                        metric.accent === 'gold'
                          ? 'var(--accent-gold)'
                          : 'var(--accent-cyan)',
                    }}
                  >
                    {metric.valueDisplay}
                  </span>
                </div>

                <div className="metric-bar-track" aria-hidden="true">
                  <span
                    className="metric-bar-fill"
                    data-tone={metric.accent}
                    style={{
                      width: '100%',
                      transform: `scaleX(${scaleVal.toFixed(3)})`,
                      transitionDelay: reducedMotion ? '0ms' : `${idx * 60}ms`,
                    }}
                  />
                </div>

                <span className="type-sm" style={{ color: 'var(--text-muted)' }}>
                  {pickText(metric.unitNote, locale)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Flagship #1 Mini-Lab: <board_param> AST Parametric Whiteboard & Flow Sync  */
/* -------------------------------------------------------------------------- */

interface EvaluatedBoardCurve {
  pathD: string;
  areaD: string;
  axisY: number;
  axisX: number | null;
  thresholdY: number | null;
  markers: Array<{ x: number; y: number; label: string; color: string; textColor: string }>;
  substitutedFormula: string;
  readoutSummary: string;
}

function evaluateParametricBoardCurve(
  preset: CompanionBoardPreset,
  paramValue: number,
  locale: Locale,
): EvaluatedBoardCurve {
  const width = 460;
  const height = 188;
  const padX = 24;
  const padY = 20;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;
  const samples = 104;

  const toSvgX = (x: number, xMin: number, xMax: number) =>
    padX + ((x - xMin) / (xMax - xMin)) * plotW;
  const toSvgY = (y: number, yMin: number, yMax: number) => {
    const clampedY = Math.max(yMin, Math.min(yMax, y));
    return padY + (1 - (clampedY - yMin) / (yMax - yMin)) * plotH;
  };

  if (preset.formulaKind === 'damped-wave') {
    const xMin = -4;
    const xMax = 4;
    const yMin = -1.15;
    const yMax = 1.15;
    const k = paramValue;
    const pts: Array<[number, number]> = [];
    let peakX = 0;
    let peakY = -999;

    for (let i = 0; i <= samples; i += 1) {
      const x = xMin + (i / samples) * (xMax - xMin);
      const y = Math.sin(k * x) * Math.exp(-0.18 * x * x);
      const sx = toSvgX(x, xMin, xMax);
      const sy = toSvgY(y, yMin, yMax);
      pts.push([sx, sy]);
      if (x >= 0 && y > peakY) {
        peakY = y;
        peakX = x;
      }
    }

    const pathD = pts
      .map(([sx, sy], i) => `${i === 0 ? 'M' : 'L'}${sx.toFixed(1)},${sy.toFixed(1)}`)
      .join(' ');
    const axisY = toSvgY(0, yMin, yMax);
    const axisX = toSvgX(0, xMin, xMax);
    const areaD = `${pathD} L${pts[pts.length - 1][0].toFixed(1)},${axisY.toFixed(1)} L${pts[0][0].toFixed(1)},${axisY.toFixed(1)} Z`;

    return {
      pathD,
      areaD,
      axisY,
      axisX,
      thresholdY: null,
      markers: [
        {
          x: toSvgX(peakX, xMin, xMax),
          y: toSvgY(peakY, yMin, yMax),
          label: `(${peakX.toFixed(2)}, ${peakY.toFixed(2)})`,
          color: '#C8740A',
          textColor: '#9E5800',
        },
      ],
      substitutedFormula: `f(x) = sin(${k.toFixed(1)} * x) * exp(-0.18 * x^2)`,
      readoutSummary:
        locale === 'zh'
          ? `主波峰 x = ${peakX.toFixed(2)} · 振幅 ${peakY.toFixed(2)}`
          : `Primary crest x = ${peakX.toFixed(2)} · amp ${peakY.toFixed(2)}`,
    };
  }

  if (preset.formulaKind === 'parabola-shift') {
    const xMin = -2.2;
    const xMax = 3.2;
    const yMin = -2.2;
    const yMax = 2.6;
    const a = paramValue;
    const pts: Array<[number, number]> = [];

    for (let i = 0; i <= samples; i += 1) {
      const x = xMin + (i / samples) * (xMax - xMin);
      const y = a * (x - 0.5) * (x - 0.5) - 0.75;
      pts.push([toSvgX(x, xMin, xMax), toSvgY(y, yMin, yMax)]);
    }

    const pathD = pts
      .map(([sx, sy], i) => `${i === 0 ? 'M' : 'L'}${sx.toFixed(1)},${sy.toFixed(1)}`)
      .join(' ');
    const axisY = toSvgY(0, yMin, yMax);
    const axisX = toSvgX(0, xMin, xMax);
    const areaD = `${pathD} L${pts[pts.length - 1][0].toFixed(1)},${axisY.toFixed(1)} L${pts[0][0].toFixed(1)},${axisY.toFixed(1)} Z`;

    const markers: EvaluatedBoardCurve['markers'] = [
      {
        x: toSvgX(0.5, xMin, xMax),
        y: toSvgY(-0.75, yMin, yMax),
        label: 'V(0.5, -0.75)',
        color: '#C8740A',
        textColor: '#9E5800',
      },
    ];

    let rootInfo =
      locale === 'zh' ? '无实数零点（开口向下）' : 'No real roots (concave down)';
    if (a > 0.04) {
      const delta = Math.sqrt(0.75 / a);
      const r1 = 0.5 - delta;
      const r2 = 0.5 + delta;
      if (r1 >= xMin && r1 <= xMax) {
        markers.push({
          x: toSvgX(r1, xMin, xMax),
          y: axisY,
          label: `x1=${r1.toFixed(2)}`,
          color: '#0284C7',
          textColor: '#0066B8',
        });
      }
      if (r2 >= xMin && r2 <= xMax) {
        markers.push({
          x: toSvgX(r2, xMin, xMax),
          y: axisY,
          label: `x2=${r2.toFixed(2)}`,
          color: '#0284C7',
          textColor: '#0066B8',
        });
      }
      rootInfo =
        locale === 'zh'
          ? `顶点 (0.50, -0.75) · 零点 ${r1.toFixed(2)} / ${r2.toFixed(2)}`
          : `Vertex (0.50, -0.75) · roots ${r1.toFixed(2)} / ${r2.toFixed(2)}`;
    } else if (Math.abs(a) <= 0.04) {
      rootInfo =
        locale === 'zh' ? '退化为常值直线 y = -0.75' : 'Degenerates to constant line y = -0.75';
    }

    return {
      pathD,
      areaD,
      axisY,
      axisX,
      thresholdY: null,
      markers,
      substitutedFormula: `f(x) = ${a.toFixed(1)} * (x - 0.5)^2 - 0.75`,
      readoutSummary: rootInfo,
    };
  }

  /* fsrs-retention: R(t) = (1 + t / (9 * S))^(-1) */
  const xMin = 0;
  const xMax = 30;
  const yMin = 0;
  const yMax = 1.05;
  const stability = Math.max(0.4, paramValue);
  const pts: Array<[number, number]> = [];

  for (let i = 0; i <= samples; i += 1) {
    const t = xMin + (i / samples) * (xMax - xMin);
    const r = 1 / (1 + t / (9 * stability));
    pts.push([toSvgX(t, xMin, xMax), toSvgY(r, yMin, yMax)]);
  }

  const pathD = pts
    .map(([sx, sy], i) => `${i === 0 ? 'M' : 'L'}${sx.toFixed(1)},${sy.toFixed(1)}`)
    .join(' ');
  const axisY = toSvgY(0, yMin, yMax);
  const thresholdY = toSvgY(0.9, yMin, yMax);
  const areaD = `${pathD} L${pts[pts.length - 1][0].toFixed(1)},${axisY.toFixed(1)} L${pts[0][0].toFixed(1)},${axisY.toFixed(1)} Z`;

  /* At R = 0.9, 1 + t / (9*S) = 10/9 => t = S days */
  const reviewDay = Math.min(xMax, stability);
  const rAtDay14 = (1 / (1 + 14 / (9 * stability))) * 100;

  return {
    pathD,
    areaD,
    axisY,
    axisX: padX,
    thresholdY,
    markers: [
      {
        x: toSvgX(reviewDay, xMin, xMax),
        y: thresholdY,
        label: `R=90% @ D${stability.toFixed(1)}`,
        color: '#C8740A',
        textColor: '#9E5800',
      },
    ],
    substitutedFormula: `R(t) = (1 + t / (9 * ${stability.toFixed(1)}))^(-1)`,
    readoutSummary:
      locale === 'zh'
        ? `90% 最佳唤醒：第 ${stability.toFixed(1)} 天 · 第 14 天留存 ${rAtDay14.toFixed(0)}%`
        : `90% optimal recall: Day ${stability.toFixed(1)} · Day 14: ${rAtDay14.toFixed(0)}%`,
  };
}

function CompanionBoardMiniLab({
  presets,
  locale,
  reducedMotion,
}: {
  presets: readonly CompanionBoardPreset[];
  locale: Locale;
  reducedMotion: boolean;
}) {
  const [presetId, setPresetId] = useState<string>(presets[0]?.id ?? '');
  const activePreset = useMemo(
    () => presets.find((p) => p.id === presetId) ?? presets[0],
    [presetId, presets],
  );
  const [paramValue, setParamValue] = useState<number>(activePreset?.defaultValue ?? 2.2);
  const [tutorState, setTutorState] = useState<'listening' | 'explaining' | 'sync'>('sync');
  const phaseTimerRef = useRef<number | null>(null);
  const sliderId = useId();
  const svgGradId = useId();

  useEffect(() => {
    return () => {
      if (phaseTimerRef.current !== null) {
        window.clearTimeout(phaseTimerRef.current);
      }
    };
  }, []);

  const triggerSyncPulse = useCallback((nextPhase: 'explaining' | 'sync') => {
    setTutorState(nextPhase);
    if (phaseTimerRef.current !== null) {
      window.clearTimeout(phaseTimerRef.current);
    }
    phaseTimerRef.current = window.setTimeout(() => {
      setTutorState('listening');
      phaseTimerRef.current = null;
    }, 1500);
  }, []);

  const handleSelectPreset = useCallback(
    (preset: CompanionBoardPreset) => {
      setPresetId(preset.id);
      setParamValue(preset.defaultValue);
      triggerSyncPulse('sync');
    },
    [triggerSyncPulse],
  );

  const handleParamChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const nextVal = Number(event.target.value);
      if (Number.isFinite(nextVal)) {
        setParamValue(nextVal);
        triggerSyncPulse('explaining');
      }
    },
    [triggerSyncPulse],
  );

  if (!activePreset) {
    return null;
  }

  const curve = evaluateParametricBoardCurve(activePreset, paramValue, locale);
  const phaseLabel =
    tutorState === 'explaining'
      ? locale === 'zh'
        ? 'Explaining · <board_param> 同步 · 180ms'
        : 'Explaining · Board Sync · 180ms'
      : tutorState === 'sync'
        ? locale === 'zh'
          ? 'Board Sync · 180ms crossfade'
          : 'Board Sync · 180ms crossfade'
        : locale === 'zh'
          ? 'Listening · 待命响应 150ms'
          : 'Listening · 150ms micro-ready';

  return (
    <div
      className="mt-8 rounded-2xl border p-4 sm:p-6"
      style={{
        backgroundColor: '#F4F7FC',
        borderColor: 'rgba(0, 102, 184, 0.22)',
        boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.9)',
      }}
    >
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch lg:gap-7">
        {/* Left 5 Columns: Header, Sync Status, Preset Selector, Tactile Slider & Formula Readout */}
        <div className="flex flex-col justify-between gap-3.5 lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className="inline-flex items-center gap-2 type-sm"
              style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}
            >
              <Sliders className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {locale === 'zh'
                  ? '<board_param> 参数白板联动实验室'
                  : '<board_param> AST Whiteboard Sync Lab'}
              </span>
            </span>

            <span
              className="inline-flex items-center gap-2 rounded-full border px-3 py-1 type-sm tabular-nums"
              style={{
                borderColor:
                  tutorState === 'explaining' ? 'var(--border-gold)' : 'var(--border-coherent)',
                backgroundColor:
                  tutorState === 'explaining'
                    ? 'rgba(200, 116, 10, 0.10)'
                    : 'rgba(0, 102, 184, 0.08)',
                color:
                  tutorState === 'explaining' ? 'var(--accent-gold)' : 'var(--accent-cyan)',
              }}
              aria-live="polite"
            >
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{
                  backgroundColor:
                    tutorState === 'explaining' ? 'var(--accent-gold)' : 'var(--accent-cyan)',
                  boxShadow: reducedMotion
                    ? 'none'
                    : tutorState === 'explaining'
                      ? '0 0 0 3px rgba(200, 116, 10, 0.18)'
                      : '0 0 0 3px rgba(0, 102, 184, 0.16)',
                }}
                aria-hidden="true"
              />
              <span>{phaseLabel}</span>
            </span>
          </div>

          {/* Preset Pill Buttons */}
          <div
            className="flex flex-wrap items-stretch gap-1.5 sm:flex-nowrap"
            role="group"
            aria-label={locale === 'zh' ? '选择参数函数预设' : 'Select parametric function preset'}
          >
            {presets.map((preset) => {
              const isSelected = preset.id === activePreset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSelectPreset(preset)}
                  className="interactive-transition inline-flex min-h-[44px] flex-auto cursor-pointer items-center justify-center whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs leading-tight"
                  style={{
                    backgroundColor: isSelected ? '#FFFFFF' : 'rgba(255, 255, 255, 0.72)',
                    borderColor: isSelected ? 'var(--accent-cyan)' : 'var(--line-subtle)',
                    color: isSelected ? 'var(--accent-cyan)' : 'var(--text-muted)',
                    boxShadow: isSelected ? '0 4px 12px rgba(0, 102, 184, 0.10)' : 'none',
                    fontWeight: isSelected ? 600 : 500,
                  }}
                >
                  {pickText(preset.label, locale)}
                </button>
              );
            })}
          </div>

          {/* Tactile >= 44px Slider */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2 type-sm tabular-nums">
              <label htmlFor={sliderId} style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
                {locale === 'zh' ? '同步滑块参数' : 'Synced parameter'} ({activePreset.paramName})
              </label>
              <span style={{ color: 'var(--accent-gold)', fontWeight: 600 }}>
                {activePreset.paramName} = {paramValue.toFixed(1)} {activePreset.unit}
              </span>
            </div>

            <div className="flex min-h-[44px] items-center">
              <input
                id={sliderId}
                type="range"
                min={activePreset.paramRange[0]}
                max={activePreset.paramRange[1]}
                step={activePreset.paramStep}
                value={paramValue}
                onChange={handleParamChange}
                className="cryo-range"
                aria-label={`${activePreset.paramName} (${activePreset.unit})`}
              />
            </div>
          </div>

          {/* Formula & Zero-Eval AST Readout Box */}
          <div
            className="flex flex-col gap-1 rounded-xl border px-3.5 py-2.5 type-sm tabular-nums"
            style={{
              borderColor: 'rgba(11, 19, 36, 0.10)',
              backgroundColor: '#FFFFFF',
            }}
          >
            <code
              className="block break-words"
              style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}
            >
              {curve.substitutedFormula}
            </code>
            <span style={{ color: 'var(--text-muted)' }}>{curve.readoutSummary}</span>
          </div>

          <p className="type-sm" style={{ color: 'var(--text-muted)' }}>
            {pickText(activePreset.boardNote, locale)}
          </p>
        </div>

        {/* Right 7 Columns: Wide Live SVG Parametric Curve Viewport */}
        <div
          className="relative flex flex-col justify-between overflow-hidden rounded-xl border lg:col-span-7"
          style={{
            backgroundColor: '#F8FAFE',
            borderColor: 'rgba(11, 19, 36, 0.11)',
          }}
        >
          <div
            className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5 type-sm tabular-nums"
            style={{
              backgroundColor: '#FFFFFF',
              borderColor: 'rgba(11, 19, 36, 0.08)',
            }}
          >
            <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
              {pickText(activePreset.tutorName, locale)}
            </span>
            <span style={{ color: 'var(--accent-gold)', fontWeight: 500 }}>
              {pickText(activePreset.tutorPhase, locale)}
            </span>
          </div>

          <div className="flex flex-1 items-center px-1 py-1">
            <svg
              viewBox="0 0 460 188"
              className="block h-auto w-full"
              role="img"
              aria-label={curve.substitutedFormula}
            >
              <defs>
                <linearGradient id={`${svgGradId}-stroke`} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#0066B8" />
                  <stop offset="100%" stopColor="#0284C7" />
                </linearGradient>
                <linearGradient id={`${svgGradId}-fill`} x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#0284C7" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#F8FAFE" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Subtle measurement grid */}
              {[44, 94, 144].map((yPos) => (
                <line
                  key={`gy-${yPos}`}
                  x1="24"
                  y1={yPos}
                  x2="436"
                  y2={yPos}
                  stroke="rgba(11, 19, 36, 0.09)"
                  strokeWidth="1"
                />
              ))}
              {[106, 189, 271, 354].map((xPos) => (
                <line
                  key={`gx-${xPos}`}
                  x1={xPos}
                  y1="20"
                  x2={xPos}
                  y2="168"
                  stroke="rgba(11, 19, 36, 0.09)"
                  strokeWidth="1"
                />
              ))}

              {/* Primary coordinate axes */}
              <line
                x1="24"
                y1={curve.axisY}
                x2="436"
                y2={curve.axisY}
                stroke="rgba(71, 88, 114, 0.36)"
                strokeWidth="1"
              />
              {curve.axisX !== null && (
                <line
                  x1={curve.axisX}
                  y1="20"
                  x2={curve.axisX}
                  y2="168"
                  stroke="rgba(71, 88, 114, 0.32)"
                  strokeWidth="1"
                />
              )}

              {/* Optional FSRS 90% recall threshold */}
              {curve.thresholdY !== null && (
                <line
                  x1="24"
                  y1={curve.thresholdY}
                  x2="436"
                  y2={curve.thresholdY}
                  stroke="#C8740A"
                  strokeOpacity="0.72"
                  strokeDasharray="4 4"
                  strokeWidth="1.3"
                />
              )}

              <path d={curve.areaD} fill={`url(#${svgGradId}-fill)`} />
              <path
                d={curve.pathD}
                fill="none"
                stroke={`url(#${svgGradId}-stroke)`}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {curve.markers.map((marker, idx) => {
                const clampedLabelX = Math.max(58, Math.min(402, marker.x));
                const labelY = marker.y < 36 ? marker.y + 20 : marker.y - 12;
                return (
                  <g key={marker.label}>
                    <circle
                      cx={marker.x}
                      cy={marker.y}
                      r="8"
                      fill="none"
                      stroke={marker.color}
                      strokeOpacity="0.45"
                      strokeWidth="1.25"
                    />
                    <circle
                      cx={marker.x}
                      cy={marker.y}
                      r="4.2"
                      fill={marker.color}
                      stroke="#FFFFFF"
                      strokeWidth="1.2"
                    />
                    {idx === 0 && (
                      <text
                        x={clampedLabelX}
                        y={labelY}
                        textAnchor="middle"
                        fill={marker.textColor}
                        stroke="#F8FAFE"
                        strokeWidth="3"
                        strokeLinejoin="round"
                        style={{ paintOrder: 'stroke' }}
                        fontSize="11.5"
                        fontWeight="600"
                      >
                        {marker.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Flagship #2 Star-Surge Sparkline (strictly from velocityCurve)             */
/* -------------------------------------------------------------------------- */

function ApexVelocitySparkline({
  points,
  peakLabel,
  locale,
}: {
  points: readonly ApexVelocityPoint[];
  peakLabel?: string;
  locale: Locale;
}) {
  const gradId = useId();
  if (points.length < 2) {
    return null;
  }

  const width = 460;
  const height = 160;
  const padL = 22;
  const padR = 26;
  const padT = 26;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxDay = Math.max(1, ...points.map((p) => p.dayIndex));
  const maxStars = Math.max(100, ...points.map((p) => p.stars)) * 1.1;

  const coords = points.map((pt) => {
    const x = padL + (pt.dayIndex / maxDay) * plotW;
    const y = padT + (1 - pt.stars / maxStars) * plotH;
    return { pt, x, y };
  });

  const linePath = coords
    .map(({ x, y }, i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(' ');
  const baselineY = padT + plotH;
  const areaPath = `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${baselineY.toFixed(1)} L${coords[0].x.toFixed(1)},${baselineY.toFixed(1)} Z`;

  return (
    <div
      className="flex flex-col gap-2.5 rounded-xl border p-4"
      style={{
        backgroundColor: '#F8FAFE',
        borderColor: 'rgba(158, 88, 0, 0.22)',
        boxShadow: 'inset 0 1px 0 #FFFFFF',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 type-sm tabular-nums">
        <span
          className="inline-flex items-center gap-2"
          style={{ color: 'var(--accent-gold)', fontWeight: 600 }}
        >
          <TrendingUp className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{locale === 'zh' ? '实证星标增长曲线' : 'Verified Star-Surge Curve'}</span>
        </span>
        <span style={{ color: 'var(--text-muted)' }}>
          {locale === 'zh' ? '实心环 = 实测锚点' : 'Solid ring = verified anchor'}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="block h-auto w-full"
        role="img"
        aria-label={
          peakLabel ??
          (locale === 'zh' ? 'ApexCluster 星标增长曲线' : 'ApexCluster star growth sparkline')
        }
      >
        <defs>
          <linearGradient id={`${gradId}-line`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0066B8" />
            <stop offset="42%" stopColor="#C8740A" />
            <stop offset="100%" stopColor="#9E5800" />
          </linearGradient>
          <linearGradient id={`${gradId}-area`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#D97706" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#F8FAFE" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Horizontal guidelines */}
        {[0, 0.5, 1].map((ratio) => {
          const y = padT + ratio * plotH;
          return (
            <line
              key={`vl-${ratio}`}
              x1={padL}
              y1={y}
              x2={width - padR}
              y2={y}
              stroke="rgba(11, 19, 36, 0.09)"
              strokeDasharray={ratio === 1 ? undefined : '3 4'}
              strokeWidth="1"
            />
          );
        })}

        <path d={areaPath} fill={`url(#${gradId}-area)`} />
        <path
          d={linePath}
          fill="none"
          stroke={`url(#${gradId}-line)`}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {coords.map(({ pt, x, y }, idx) => {
          const isLast = idx === coords.length - 1;
          const isFirst = idx === 0;
          const textAnchor = isFirst ? 'start' : isLast ? 'end' : 'middle';
          const labelY = Math.max(15, y - 12);

          return (
            <g key={pt.dayIndex}>
              {pt.verifiedMilestone ? (
                <>
                  <circle
                    cx={x}
                    cy={y}
                    r="8"
                    fill="none"
                    stroke="#C8740A"
                    strokeOpacity="0.45"
                    strokeWidth="1.25"
                  />
                  <circle
                    cx={x}
                    cy={y}
                    r="4.2"
                    fill="#C8740A"
                    stroke="#FFFFFF"
                    strokeWidth="1.2"
                  />
                </>
              ) : (
                <circle
                  cx={x}
                  cy={y}
                  r="3.4"
                  fill="#FFFFFF"
                  stroke="#0284C7"
                  strokeWidth="1.8"
                />
              )}

              {pt.verifiedMilestone && pt.stars > 0 && (
                <text
                  x={x}
                  y={labelY}
                  textAnchor={textAnchor}
                  fill="#9E5800"
                  stroke="#F8FAFE"
                  strokeWidth="3"
                  strokeLinejoin="round"
                  style={{ paintOrder: 'stroke' }}
                  fontSize="12.5"
                  fontWeight="600"
                >
                  {`Day ${pt.dayIndex}: ${pt.stars} ★`}
                </text>
              )}

              <text
                x={x}
                y={height - 10}
                textAnchor={textAnchor}
                fill="#475872"
                fontSize="11.5"
                fontWeight="500"
              >
                {`D${pt.dayIndex}`}
              </text>
            </g>
          );
        })}
      </svg>

      {peakLabel && (
        <p className="type-sm tabular-nums" style={{ color: 'var(--text-muted)' }}>
          {peakLabel}
        </p>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Flagship #2 Interactive 6-Lab Auto-Router & Gate A -> B Sandbox Simulator  */
/* -------------------------------------------------------------------------- */

function ApexRouterSimulator({
  presets,
  gateChecklist,
  locale,
}: {
  presets: readonly ApexRouterPreset[];
  gateChecklist: readonly { zh: string; en: string }[];
  locale: Locale;
}) {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    presets.find((p) => p.id === 'fullstack-delivery')?.id ?? presets[0]?.id ?? '',
  );
  const [activeGateIndex, setActiveGateIndex] = useState<number>(0);

  const activePreset = useMemo(
    () => presets.find((p) => p.id === selectedPresetId) ?? presets[0],
    [presets, selectedPresetId],
  );

  if (!activePreset) {
    return null;
  }

  const activeSeatCount = activePreset.seats.filter((s) => s.active).length;

  return (
    <div
      className="mt-8 flex flex-col gap-5 rounded-2xl border p-4 sm:p-6"
      style={{
        backgroundColor: '#F4F7FC',
        borderColor: 'rgba(158, 88, 0, 0.22)',
        boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.9)',
      }}
    >
      {/* Header + Workload Selector Pills */}
      <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-1">
          <span
            className="inline-flex items-center gap-2 type-sm"
            style={{ color: 'var(--accent-gold)', fontWeight: 600 }}
          >
            <Cpu className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {locale === 'zh'
                ? '6 大厂商自动场景路由 & Gate A -> B 沙箱模拟器'
                : '6-Lab Auto-Router & Gate A -> B Sandbox Simulator'}
            </span>
          </span>
          <span className="type-sm" style={{ color: 'var(--text-muted)' }}>
            {locale === 'zh'
              ? '切换真实任务类型，实时检视 5 大加权席位委派、256 并发池与双关不可变沙箱链路。'
              : 'Switch task workloads to inspect active weighted seats, the 256 worker pool, and Gate A -> B sandbox checks.'}
          </span>
        </div>

        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label={locale === 'zh' ? '选择任务路由场景' : 'Select auto-router workload preset'}
        >
          {presets.map((preset) => {
            const isSelected = preset.id === activePreset.id;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  setSelectedPresetId(preset.id);
                  setActiveGateIndex(0);
                }}
                className="interactive-transition inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg border px-3.5 py-2 type-sm"
                style={{
                  backgroundColor: isSelected ? '#FFFFFF' : 'rgba(255, 255, 255, 0.72)',
                  borderColor: isSelected ? 'var(--accent-gold)' : 'var(--line-subtle)',
                  color: isSelected ? 'var(--text-primary)' : 'var(--text-muted)',
                  boxShadow: isSelected ? '0 4px 12px rgba(158, 88, 0, 0.10)' : 'none',
                  fontWeight: isSelected ? 600 : 500,
                }}
              >
                {pickText(preset.label, locale)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Prompt & Active Route Telemetry Banner */}
      <div
        className="flex flex-col gap-2.5 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between"
        style={{
          backgroundColor: '#FFFFFF',
          borderColor: 'var(--line-subtle)',
        }}
        aria-live="polite"
      >
        <div className="flex min-w-0 flex-col gap-1">
          <span className="type-sm" style={{ color: 'var(--text-muted)' }}>
            {locale === 'zh' ? '输入任务样例' : 'Sample Workload Prompt'}
          </span>
          <p className="type-sm" style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
            {pickText(activePreset.promptSample, locale)}
          </p>
        </div>

        <span
          className="inline-flex shrink-0 items-center gap-2 rounded-lg border px-3 py-2 type-sm tabular-nums"
          style={{
            borderColor: 'var(--border-gold)',
            backgroundColor: 'rgba(200, 116, 10, 0.09)',
            color: 'var(--accent-gold)',
            fontWeight: 600,
          }}
        >
          {activePreset.routeBadge}
        </span>
      </div>

      {/* 5 Weighted Decision Seats Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {activePreset.seats.map((seat) => {
          const isLead = seat.weight === 'W4';
          const borderTone = !seat.active
            ? 'var(--line-subtle)'
            : isLead
              ? 'rgba(158, 88, 0, 0.34)'
              : 'rgba(0, 102, 184, 0.34)';
          const badgeColor = !seat.active
            ? 'var(--text-muted)'
            : isLead
              ? 'var(--accent-gold)'
              : 'var(--accent-cyan)';

          return (
            <div
              key={seat.seat}
              className="interactive-transition flex flex-col justify-between gap-2 rounded-xl border p-3.5"
              style={{
                backgroundColor: seat.active ? '#FFFFFF' : '#EBF0F8',
                borderColor: borderTone,
                boxShadow: seat.active ? '0 6px 16px rgba(15, 28, 58, 0.05)' : 'none',
                opacity: seat.active ? 1 : 0.72,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="rounded px-2 py-0.5 type-sm tabular-nums"
                  style={{
                    backgroundColor: seat.active
                      ? isLead
                        ? 'rgba(200, 116, 10, 0.12)'
                        : 'rgba(0, 102, 184, 0.10)'
                      : 'rgba(11, 19, 36, 0.06)',
                    color: badgeColor,
                    fontWeight: 600,
                  }}
                >
                  {seat.weight}
                </span>
                <span className="type-sm" style={{ color: 'var(--text-muted)' }}>
                  {seat.vendor}
                </span>
              </div>

              <div className="flex flex-col gap-0.5">
                <span
                  className="type-sm"
                  style={{ color: 'var(--text-primary)', fontWeight: 600 }}
                >
                  {seat.seat}
                </span>
                <span
                  className="break-words type-sm tabular-nums"
                  style={{ color: badgeColor }}
                >
                  {seat.model}
                </span>
              </div>

              <p className="type-sm" style={{ color: 'var(--text-muted)' }}>
                {pickText(seat.role, locale)}
              </p>
            </div>
          );
        })}
      </div>

      {/* 256 Worker Pool Telemetry Strip */}
      <div
        className="flex flex-col gap-2 rounded-xl border px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
        style={{
          backgroundColor: '#FFFFFF',
          borderColor: 'var(--line-subtle)',
        }}
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 type-sm tabular-nums">
          <span style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>
            {locale === 'zh'
              ? `激活席位 ${activeSeatCount}/${activePreset.seats.length}`
              : `Active Seats ${activeSeatCount}/${activePreset.seats.length}`}
          </span>
          <span aria-hidden="true" style={{ color: 'var(--text-muted)' }}>
            ·
          </span>
          <span style={{ color: 'var(--text-primary)' }}>
            {locale === 'zh' ? '并发算力池：' : 'Worker Pool: '}
            <strong style={{ color: 'var(--accent-gold)', fontWeight: 600 }}>
              {activePreset.workerPool}
            </strong>
          </span>
        </div>
        <span className="type-sm" style={{ color: 'var(--text-muted)' }}>
          {pickText(activePreset.verificationNote, locale)}
        </span>
      </div>

      {/* Gate A -> Gate B Interactive Verification Track */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-2 type-sm"
            style={{ color: 'var(--text-primary)', fontWeight: 600 }}
          >
            <ShieldCheck className="h-4 w-4 shrink-0" style={{ color: 'var(--accent-cyan)' }} aria-hidden="true" />
            <span>
              {locale === 'zh'
                ? 'Gate A (PRD/CONTRACT.json) -> Gate B (sha256: 无网 Docker 沙箱) 核验轨道'
                : 'Gate A (PRD/CONTRACT.json) -> Gate B (sha256: Offline Docker Sandbox) Track'}
            </span>
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {activePreset.gateFlow.map((step, idx) => {
            const selected = idx === activeGateIndex;
            const stageTag =
              idx === 0
                ? 'Gate A'
                : idx === 1
                  ? 'Sol <-> Opus'
                  : idx === 2
                    ? 'sha256: Docker'
                    : 'Gate B · Astra';

            return (
              <button
                key={`${activePreset.id}-gate-${idx}`}
                type="button"
                aria-pressed={selected}
                onClick={() => setActiveGateIndex(idx)}
                className="interactive-transition flex min-h-[44px] cursor-pointer flex-col items-start gap-1.5 rounded-xl border p-3.5 text-left"
                style={{
                  backgroundColor: selected ? '#FFFFFF' : 'rgba(255, 255, 255, 0.74)',
                  borderColor: selected ? 'var(--accent-cyan)' : 'var(--line-subtle)',
                  boxShadow: selected ? '0 6px 16px rgba(0, 102, 184, 0.10)' : 'none',
                }}
              >
                <span
                  className="type-sm tabular-nums"
                  style={{
                    color: selected ? 'var(--accent-gold)' : 'var(--accent-cyan)',
                    fontWeight: 600,
                  }}
                >
                  0{idx + 1} · {stageTag}
                </span>
                <span className="type-sm" style={{ color: 'var(--text-primary)' }}>
                  {pickText(step, locale)}
                </span>
              </button>
            );
          })}
        </div>

        {gateChecklist[activeGateIndex] && (
          <div
            className="rounded-xl border px-4 py-3 type-sm"
            style={{
              backgroundColor: '#FFFFFF',
              borderColor: 'rgba(0, 102, 184, 0.26)',
              color: 'var(--text-primary)',
            }}
            aria-live="polite"
          >
            <strong style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>
              {locale === 'zh' ? '当前关卡强校验细则：' : 'Active Gate Contract Rule: '}
            </strong>
            {pickText(gateChecklist[activeGateIndex], locale)}
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Flagship #3 Interactive Ctrl+K Subsequence Matcher (law-exam-atlas)        */
/* -------------------------------------------------------------------------- */

function getSubsequenceMatchedIndices(query: string, target: string): number[] | null {
  const cleanQuery = query.trim().toLowerCase();
  if (!cleanQuery) {
    return [];
  }
  const lowerTarget = target.toLowerCase();
  const indices: number[] = [];
  let cursor = 0;

  for (let i = 0; i < cleanQuery.length; i += 1) {
    const ch = cleanQuery[i];
    if (ch === ' ') {
      continue;
    }
    const foundAt = lowerTarget.indexOf(ch, cursor);
    if (foundAt === -1) {
      return null;
    }
    indices.push(foundAt);
    cursor = foundAt + 1;
  }

  return indices;
}

function HighlightedMatchText({ text, query }: { text: string; query: string }) {
  const indices = getSubsequenceMatchedIndices(query, text);
  if (!indices || indices.length === 0) {
    return <>{text}</>;
  }
  const indexSet = new Set(indices);
  return (
    <>
      {Array.from(text).map((ch, idx) =>
        indexSet.has(idx) ? (
          <mark
            key={`${idx}-${ch}`}
            className="rounded px-0.5"
            style={{
              backgroundColor: 'rgba(0, 102, 184, 0.13)',
              color: 'var(--accent-cyan)',
              fontWeight: 600,
            }}
          >
            {ch}
          </mark>
        ) : (
          <span key={`${idx}-${ch}`}>{ch}</span>
        ),
      )}
    </>
  );
}

function LawSubsequencePreview({
  presets,
  liveUrl,
  questionCount,
  topicCount,
  locale,
}: {
  presets: readonly LawQueryPreset[];
  liveUrl: string;
  questionCount?: number;
  topicCount?: number;
  locale: Locale;
}) {
  const [query, setQuery] = useState<string>(presets[0]?.query ?? '正防');
  const inputId = useId();

  const matchedPresets = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      return presets;
    }
    return presets.filter((preset) => {
      const candidates = [
        preset.query,
        preset.matchedTitle.zh,
        preset.matchedTitle.en,
        preset.subject.zh,
        preset.subject.en,
        preset.reasoningPath.zh,
        preset.reasoningPath.en,
      ];
      return candidates.some((field) => getSubsequenceMatchedIndices(trimmed, field) !== null);
    });
  }, [presets, query]);

  return (
    <div
      className="flex flex-col gap-3.5 rounded-xl border p-4 sm:p-5"
      style={{
        backgroundColor: '#F4F7FC',
        borderColor: 'rgba(11, 19, 36, 0.12)',
      }}
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative flex min-w-0 flex-1 items-center">
          <Search
            className="pointer-events-none absolute left-3.5 h-4 w-4 shrink-0"
            style={{ color: 'var(--accent-cyan)' }}
            aria-hidden="true"
          />
          <label htmlFor={inputId} className="sr-only">
            {locale === 'zh'
              ? '测试法硕关系网 Ctrl+K 缩写子序列检索'
              : 'Preview Ctrl+K subsequence search'}
          </label>
          <input
            id={inputId}
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={
              locale === 'zh'
                ? 'Ctrl+K 预览：输入 正防 / 表代 / forecast-cr-01'
                : 'Ctrl+K preview: type 正防 / 表代 / forecast-cr-01'
            }
            className="interactive-transition min-h-[44px] w-full rounded-lg border py-2 pr-4 pl-10 sm:pr-20 type-sm"
            style={{
              backgroundColor: '#FFFFFF',
              borderColor: 'rgba(11, 19, 36, 0.12)',
              color: 'var(--text-primary)',
              boxShadow: '0 2px 8px rgba(15, 28, 58, 0.04)',
            }}
          />
          <kbd
            aria-hidden="true"
            className="pointer-events-none absolute right-3 hidden items-center rounded border px-2 py-0.5 type-sm tabular-nums sm:inline-flex"
            style={{
              backgroundColor: '#F4F7FC',
              borderColor: 'rgba(11, 19, 36, 0.12)',
              color: 'var(--text-muted)',
              fontWeight: 600,
            }}
          >
            Ctrl+K
          </kbd>
        </div>

        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label={locale === 'zh' ? '快捷检索词预设' : 'Quick query presets'}
        >
          {presets.map((preset) => {
            const active = query.trim().toLowerCase() === preset.query.toLowerCase();
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                onClick={() => setQuery(preset.query)}
                className="interactive-transition inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg border px-3 py-1.5 type-sm tabular-nums"
                style={{
                  backgroundColor: active ? '#FFFFFF' : 'rgba(255, 255, 255, 0.74)',
                  borderColor: active ? 'var(--accent-cyan)' : 'var(--line-subtle)',
                  color: active ? 'var(--accent-cyan)' : 'var(--text-muted)',
                  boxShadow: active ? '0 4px 12px rgba(0, 102, 184, 0.10)' : 'none',
                  fontWeight: active ? 600 : 500,
                }}
              >
                {preset.query}
              </button>
            );
          })}
        </div>
      </div>

      {/* Matched Results */}
      <div className="flex flex-col gap-3" aria-live="polite">
        {matchedPresets.length > 0 ? (
          matchedPresets.map((preset) => {
            const steps = pickText(preset.reasoningPath, locale).split(' -> ');
            return (
              <div
                key={preset.id}
                className="flex flex-col gap-3 rounded-xl border p-4"
                style={{
                  backgroundColor: '#FFFFFF',
                  borderColor: 'rgba(11, 19, 36, 0.12)',
                  boxShadow: '0 6px 18px rgba(15, 28, 58, 0.05)',
                }}
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="type-subhead" style={{ color: 'var(--text-primary)' }}>
                      <HighlightedMatchText
                        text={pickText(preset.matchedTitle, locale)}
                        query={query}
                      />
                    </span>
                    <span
                      className="rounded-md border px-2.5 py-0.5 type-sm"
                      style={{
                        borderColor: 'var(--border-gold)',
                        color: 'var(--accent-gold)',
                        backgroundColor: 'rgba(200, 116, 10, 0.08)',
                      }}
                    >
                      {pickText(preset.subject, locale)}
                    </span>
                  </div>

                  <a
                    href={preset.deepLinkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="interactive-transition inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border px-3.5 py-1.5 type-sm no-underline hover:bg-[rgba(0,102,184,0.08)]"
                    style={{
                      backgroundColor: '#F8FAFE',
                      borderColor: 'var(--border-coherent)',
                      color: 'var(--accent-cyan)',
                      fontWeight: 600,
                    }}
                  >
                    <span>{locale === 'zh' ? '直达图谱节点' : 'Open Node'}</span>
                    <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </a>
                </div>

                <div className="flex flex-wrap items-center gap-2 type-sm">
                  <span style={{ color: 'var(--text-muted)' }}>
                    {pickText(preset.matchMode, locale)}:
                  </span>
                  {steps.map((step, idx) => (
                    <React.Fragment key={`${preset.id}-s-${idx}`}>
                      <span
                        className="rounded-md border px-2.5 py-1"
                        style={{
                          backgroundColor: '#F4F7FC',
                          borderColor: 'rgba(11, 19, 36, 0.10)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        {step}
                      </span>
                      {idx < steps.length - 1 && (
                        <span aria-hidden="true" style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>
                          -&gt;
                        </span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            );
          })
        ) : (
          <div
            className="flex flex-col items-start justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center"
            style={{
              backgroundColor: '#FFFFFF',
              borderColor: 'rgba(11, 19, 36, 0.12)',
            }}
          >
            <p className="type-sm" style={{ color: 'var(--text-muted)' }}>
              {locale === 'zh'
                ? `示例预览未包含「${query}」，完整 ${(questionCount ?? 0).toLocaleString()} 题与 ${topicCount ?? 0} 考点请前往在线图谱检索。`
                : `Preview presets do not include "${query}". Search all ${(questionCount ?? 0).toLocaleString()} questions directly in the live graph.`}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setQuery(presets[0]?.query ?? '')}
                className="interactive-transition inline-flex min-h-[44px] cursor-pointer items-center rounded-lg border px-3.5 py-1.5 type-sm"
                style={{
                  backgroundColor: '#F4F7FC',
                  borderColor: 'var(--line-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                {locale === 'zh' ? '重置示例' : 'Reset'}
              </button>
              <a
                href={liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="interactive-transition inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-4 py-1.5 type-sm no-underline hover:bg-[#0B1324]"
                style={{
                  backgroundColor: '#005299',
                  color: '#FFFFFF',
                  fontWeight: 600,
                }}
              >
                <span>{locale === 'zh' ? '打开完整图谱' : 'Open Live Graph'}</span>
                <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Main Section: FlagshipSpotlightSection (#flagships)                        */
/* -------------------------------------------------------------------------- */

export const FlagshipSpotlightSection: React.FC<FlagshipSpotlightSectionProps> = ({
  locale,
}) => {
  const reducedMotion = useReducedMotion();
  const spotlightHandlers = useSpotlightSurface(reducedMotion);

  const companion: FlagshipSpotlight | undefined = useMemo(
    () => FLAGSHIP_SPOTLIGHTS.find((item) => item.id === 'companion-space'),
    [],
  );
  const apex: FlagshipSpotlight | undefined = useMemo(
    () => FLAGSHIP_SPOTLIGHTS.find((item) => item.id === 'apex-cluster'),
    [],
  );
  const lawAtlas: FlagshipSpotlight | undefined = useMemo(
    () => FLAGSHIP_SPOTLIGHTS.find((item) => item.id === 'law-exam-atlas'),
    [],
  );

  const tractionTiles = useMemo(
    () => [
      {
        id: 'stars',
        value: `${GITHUB_PROFILE_STATS.totalStars.toLocaleString()} ★`,
        label: locale === 'zh' ? '公开原创总星标' : 'Verified GitHub Stars',
        tone: 'gold' as const,
      },
      {
        id: 'forks',
        value: `${GITHUB_PROFILE_STATS.totalForks.toLocaleString()}`,
        label: locale === 'zh' ? '社区 Forks 总数' : 'Community Forks',
        tone: 'cyan' as const,
      },
      {
        id: 'share',
        value: `${GITHUB_PROFILE_STATS.twinFlagshipSharePct}%`,
        label: locale === 'zh' ? '双旗舰星标占比' : 'Twin Flagship Share',
        tone: 'gold' as const,
      },
      {
        id: 'demos',
        value: `${GITHUB_PROFILE_STATS.liveInteractiveDemos}`,
        label: locale === 'zh' ? '在线可交互演示' : 'Live Interactive Demos',
        tone: 'cyan' as const,
      },
      {
        id: 'releases',
        value: `${GITHUB_PROFILE_STATS.officialReleases} × v1.0.0`,
        label: locale === 'zh' ? '官方 Release 版本' : 'Official v1.0.0 Releases',
        tone: 'neutral' as const,
      },
    ],
    [locale],
  );

  return (
    <section
      id="flagships"
      aria-labelledby="flagships-heading"
      className="relative w-full overflow-hidden border-t py-20 sm:py-28 lg:py-32"
      style={{
        backgroundColor: 'var(--bg-vacuum)',
        borderColor: 'var(--line-subtle)',
      }}
    >
      {/* Subtle ambient photonic daylight horizon prism */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px]"
        style={{
          background:
            'radial-gradient(62% 52% at 18% 0%, rgba(2, 132, 199, 0.09) 0%, rgba(244, 247, 252, 0) 70%), radial-gradient(54% 48% at 84% 8%, rgba(217, 119, 6, 0.08) 0%, rgba(244, 247, 252, 0) 72%)',
        }}
      />

      {/* Atelier Sky-Paper & Fine-Art Optical/Botanical Margin Vignettes */}
      <AtelierBackdrop chapter="flagships" zIndexClass="z-[1]" />

      <div className="relative z-10 mx-auto flex w-full max-w-[1320px] flex-col gap-10 px-5 sm:gap-14 sm:px-8 lg:px-12">
        {/* Section Header + Aggregate Traction Telemetry Bar */}
        <header className="flex flex-col gap-7">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex max-w-3xl flex-col gap-3">
              <h2
                id="flagships-heading"
                className="type-heading"
                style={{ color: 'var(--text-primary)' }}
              >
                {locale === 'zh'
                  ? '高星开源旗舰与实证演示剧场'
                  : 'High-Star Open-Source Flagships'}
              </h2>
              <p className="type-body" style={{ color: 'var(--text-muted)' }}>
                {locale === 'zh'
                  ? `截至 ${GITHUB_PROFILE_STATS.verifiedDate} 公开核验，${GITHUB_PROFILE_STATS.totalPublicOriginalRepos} 个原创仓库累计收获 ${GITHUB_PROFILE_STATS.totalStars.toLocaleString()} ★ 与 ${GITHUB_PROFILE_STATS.totalForks.toLocaleString()} Forks，其中两座核心旗舰贡献了 ${GITHUB_PROFILE_STATS.twinFlagshipSharePct}% 的社区关注度。`
                  : `Verified ${GITHUB_PROFILE_STATS.verifiedDate} across ${GITHUB_PROFILE_STATS.totalPublicOriginalRepos} public original repositories totaling ${GITHUB_PROFILE_STATS.totalStars.toLocaleString()} ★ and ${GITHUB_PROFILE_STATS.totalForks.toLocaleString()} Forks, with ${GITHUB_PROFILE_STATS.twinFlagshipSharePct}% concentrated in the twin flagships below.`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {companion && (
                <a
                  href="#flagship-companion-space"
                  className="interactive-transition inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-3.5 py-2 type-sm tabular-nums no-underline hover:bg-[rgba(0,102,184,0.06)]"
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderColor: 'var(--border-coherent)',
                    color: 'var(--text-primary)',
                    boxShadow: '0 4px 14px rgba(15, 28, 58, 0.05)',
                  }}
                >
                  <span>01 · Companion-Space</span>
                  <strong style={{ color: 'var(--accent-gold)' }}>
                    {companion.stars.toLocaleString()} ★
                  </strong>
                </a>
              )}
              {apex && (
                <a
                  href="#flagship-apex-cluster"
                  className="interactive-transition inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-3.5 py-2 type-sm tabular-nums no-underline hover:bg-[rgba(158,88,0,0.06)]"
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderColor: 'var(--border-gold)',
                    color: 'var(--text-primary)',
                    boxShadow: '0 4px 14px rgba(15, 28, 58, 0.05)',
                  }}
                >
                  <span>02 · ApexCluster</span>
                  <strong style={{ color: 'var(--accent-gold)' }}>
                    {apex.stars.toLocaleString()} ★
                  </strong>
                </a>
              )}
            </div>
          </div>

          {/* Verified Traction Telemetry Bar */}
          <div className="cryo-glass grid grid-cols-2 gap-3 p-3.5 sm:grid-cols-3 sm:gap-4 sm:p-5 lg:grid-cols-5">
            {tractionTiles.map((tile) => (
              <div
                key={tile.id}
                className="flex flex-col gap-1 rounded-xl border px-3.5 py-2.5"
                style={{
                  borderColor: 'var(--line-subtle)',
                  backgroundColor: '#FFFFFF',
                  boxShadow: '0 6px 18px rgba(15, 28, 58, 0.04)',
                }}
              >
                <span
                  className="text-xl font-semibold tracking-tight tabular-nums sm:text-2xl"
                  style={{
                    color:
                      tile.tone === 'gold'
                        ? 'var(--accent-gold)'
                        : tile.tone === 'cyan'
                           ? 'var(--accent-cyan)'
                           : 'var(--text-primary)',
                  }}
                >
                  {tile.value}
                </span>
                <span className="type-sm" style={{ color: 'var(--text-muted)' }}>
                  {tile.label}
                </span>
              </div>
            ))}
          </div>
        </header>

        {/* ================================================================= */}
        {/* FLAGSHIP #1 DOSSIER: Companion-Space (twin-titan primary)         */}
        {/* ================================================================= */}
        {companion && (
          <article
            id="flagship-companion-space"
            data-tone="cyan"
            onPointerMove={spotlightHandlers.onPointerMove}
            onPointerLeave={spotlightHandlers.onPointerLeave}
            className="flagship-stack-card cryo-spotlight-card p-5 sm:p-8 lg:p-10"
          >
            {/* Top Rank, Synergy & Prominent Star/Fork Strip */}
            <div className="flex flex-col gap-4 border-b pb-6 lg:flex-row lg:items-center lg:justify-between" style={{ borderColor: 'var(--line-subtle)' }}>
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 type-sm tabular-nums"
                  style={{
                    borderColor: 'var(--border-coherent)',
                    backgroundColor: 'rgba(0, 102, 184, 0.08)',
                    color: 'var(--accent-cyan)',
                    fontWeight: 600,
                  }}
                >
                  {pickText(companion.rankTag, locale)}
                </span>

                {companion.synergyBadge && (
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 type-sm"
                    style={{
                      borderColor: 'var(--border-gold)',
                      backgroundColor: 'rgba(200, 116, 10, 0.08)',
                      color: 'var(--accent-gold)',
                    }}
                  >
                    <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{pickText(companion.synergyBadge, locale)}</span>
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 tabular-nums">
                <span
                  aria-label={
                    locale === 'zh'
                      ? `${companion.stars.toLocaleString()} GitHub 星标`
                      : `${companion.stars.toLocaleString()} GitHub stars`
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-lg font-semibold sm:text-xl"
                  style={{
                    borderColor: 'var(--border-gold)',
                    backgroundColor: 'rgba(200, 116, 10, 0.10)',
                    color: 'var(--accent-gold)',
                  }}
                >
                  <Star className="h-5 w-5 shrink-0 fill-current" aria-hidden="true" />
                  <span>{companion.stars.toLocaleString()}</span>
                </span>
                <span
                  className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 type-sm"
                  style={{
                    borderColor: 'var(--line-subtle)',
                    backgroundColor: '#F4F7FC',
                    color: 'var(--text-primary)',
                    fontWeight: 600,
                  }}
                >
                  <GitFork className="h-4 w-4 shrink-0" style={{ color: 'var(--accent-cyan)' }} aria-hidden="true" />
                  <span>{companion.forks.toLocaleString()} Forks</span>
                </span>
                <span
                  className="inline-flex items-center rounded-xl border px-3 py-1.5 type-sm"
                  style={{
                    borderColor: 'var(--line-subtle)',
                    backgroundColor: '#F8FAFE',
                    color: 'var(--text-muted)',
                  }}
                >
                  {companion.license}
                  {companion.release ? ` · ${companion.release}` : ''}
                </span>
              </div>
            </div>

            {/* Balanced 12-Column Cinema Viewport + Editorial Summary & Capability Pillars */}
            <div className="mt-7 grid grid-cols-1 gap-7 lg:grid-cols-12 lg:items-stretch lg:gap-9">
              <div className="flex flex-col justify-between gap-5 lg:col-span-7">
                <FlowMediaStage
                  slotId={companion.flowSlotId}
                  variant="cinema-card"
                  locale={locale}
                  priority
                  ariaLabel={pickText(companion.title, locale)}
                />

                <LanguageShareBar languages={companion.languages} locale={locale} />
              </div>

              <div className="flex flex-col justify-between gap-5 lg:col-span-5">
                <div className="flex flex-col gap-2.5">
                  <h3 className="type-heading" style={{ color: 'var(--text-primary)' }}>
                    {pickText(companion.title, locale)}
                  </h3>
                  <p
                    className="type-subhead"
                    style={{ color: 'var(--accent-cyan)' }}
                  >
                    {pickText(companion.headline, locale)}
                  </p>
                  <p className="type-body" style={{ color: 'var(--text-muted)' }}>
                    {pickText(companion.summary, locale)}
                  </p>
                </div>

                {/* 2x2 Verified Capability Highlight Grid */}
                <div className="grid grid-cols-2 gap-3 tabular-nums">
                  <div
                    className="flex flex-col gap-1 rounded-xl border p-3.5"
                    style={{
                      backgroundColor: '#F8FAFE',
                      borderColor: 'var(--line-subtle)',
                      boxShadow: 'inset 0 1px 0 #FFFFFF',
                    }}
                  >
                    <span
                      className="type-subhead"
                      style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}
                    >
                      {locale === 'zh' ? '16 位动态导师' : '16 Dynamic Tutors'}
                    </span>
                    <span className="type-sm" style={{ color: 'var(--text-muted)' }}>
                      {locale === 'zh' ? '含 4 位 720p Flow HD' : '4 Flow HD 720p lip-sync'}
                    </span>
                  </div>

                  <div
                    className="flex flex-col gap-1 rounded-xl border p-3.5"
                    style={{
                      backgroundColor: '#F8FAFE',
                      borderColor: 'var(--line-subtle)',
                      boxShadow: 'inset 0 1px 0 #FFFFFF',
                    }}
                  >
                    <span
                      className="type-subhead"
                      style={{ color: 'var(--accent-gold)', fontWeight: 600 }}
                    >
                      180 ms
                    </span>
                    <span className="type-sm" style={{ color: 'var(--text-muted)' }}>
                      {locale === 'zh' ? '零独显双视频切换' : 'Zero-GPU dual-video swap'}
                    </span>
                  </div>

                  <div
                    className="flex flex-col gap-1 rounded-xl border p-3.5"
                    style={{
                      backgroundColor: '#F8FAFE',
                      borderColor: 'var(--line-subtle)',
                      boxShadow: 'inset 0 1px 0 #FFFFFF',
                    }}
                  >
                    <span
                      className="type-subhead"
                      style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}
                    >
                      0 eval()
                    </span>
                    <span className="type-sm" style={{ color: 'var(--text-muted)' }}>
                      {locale === 'zh' ? '零 eval mathjs AST 白名单' : 'Strict mathjs AST whitelist'}
                    </span>
                  </div>

                  <div
                    className="flex flex-col gap-1 rounded-xl border p-3.5"
                    style={{
                      backgroundColor: '#F8FAFE',
                      borderColor: 'var(--line-subtle)',
                      boxShadow: 'inset 0 1px 0 #FFFFFF',
                    }}
                  >
                    <span
                      className="type-subhead"
                      style={{ color: 'var(--accent-gold)', fontWeight: 600 }}
                    >
                      127.0.0.1
                    </span>
                    <span className="type-sm" style={{ color: 'var(--text-muted)' }}>
                      {locale === 'zh' ? '本地优先 · 40 分钟课堂' : 'Local-first · 40-min demo'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href={companion.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="interactive-transition inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg px-5 py-2.5 type-sm no-underline hover:bg-[#0B1324] sm:w-auto"
                    style={{
                      backgroundColor: '#005299',
                      color: '#FFFFFF',
                      fontWeight: 600,
                    }}
                  >
                    <span>
                      {locale === 'zh'
                        ? '启动 40 分钟在线互动课堂'
                        : 'Launch Live 40-Min Classroom'}
                    </span>
                    <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </a>

                  <a
                    href={companion.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="interactive-transition inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg border px-5 py-2.5 type-sm tabular-nums no-underline hover:bg-[rgba(158,88,0,0.06)] sm:w-auto"
                    style={{
                      backgroundColor: '#FFFFFF',
                      borderColor: 'var(--border-gold)',
                      color: 'var(--text-primary)',
                      fontWeight: 600,
                    }}
                  >
                    <span>
                      {locale === 'zh'
                        ? `GitHub 仓库 (${companion.stars.toLocaleString()} ★)`
                        : `GitHub Repo (${companion.stars.toLocaleString()} ★)`}
                    </span>
                    <ArrowUpRight className="h-4 w-4 shrink-0" style={{ color: 'var(--accent-gold)' }} aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>

            {/* Full-Width Horizontal <board_param> AST Parametric Whiteboard Sync Lab */}
            {companion.boardPresets && companion.boardPresets.length > 0 && (
              <CompanionBoardMiniLab
                presets={companion.boardPresets}
                locale={locale}
                reducedMotion={reducedMotion}
              />
            )}

            {/* Interactive Architecture Feature Tabs + Replayable Spec Bars */}
            <FlagshipArchTabsPanel
              tabs={companion.tabs}
              locale={locale}
              reducedMotion={reducedMotion}
              ariaLabel={
                locale === 'zh'
                  ? '切换 Companion-Space 架构特性标签'
                  : 'Switch Companion-Space architecture feature tabs'
              }
              defaultAccent="cyan"
            />

            <p
              className="mt-6 border-t pt-4 type-sm"
              style={{
                borderColor: 'var(--line-subtle)',
                color: 'var(--text-muted)',
              }}
            >
              {pickText(companion.factualBoundary, locale)}
            </p>
          </article>
        )}

        {/* ================================================================= */}
        {/* FLAGSHIP #2 DOSSIER: ApexCluster (twin-titan secondary)           */}
        {/* ================================================================= */}
        {apex && (
          <article
            id="flagship-apex-cluster"
            data-tone="gold"
            onPointerMove={spotlightHandlers.onPointerMove}
            onPointerLeave={spotlightHandlers.onPointerLeave}
            className="flagship-stack-card cryo-spotlight-card p-5 sm:p-8 lg:p-10"
          >
            {/* Top Rank, Surge Velocity Badge & Star/Fork Telemetry */}
            <div className="flex flex-col gap-4 border-b pb-6 lg:flex-row lg:items-center lg:justify-between" style={{ borderColor: 'var(--line-subtle)' }}>
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 type-sm tabular-nums"
                  style={{
                    borderColor: 'var(--border-gold)',
                    backgroundColor: 'rgba(200, 116, 10, 0.09)',
                    color: 'var(--accent-gold)',
                    fontWeight: 600,
                  }}
                >
                  {pickText(apex.rankTag, locale)}
                </span>

                {apex.synergyBadge && (
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 type-sm tabular-nums"
                    style={{
                      borderColor: 'var(--border-coherent)',
                      backgroundColor: 'rgba(0, 102, 184, 0.08)',
                      color: 'var(--accent-cyan)',
                    }}
                  >
                    <TrendingUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{pickText(apex.synergyBadge, locale)}</span>
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 tabular-nums">
                <span
                  aria-label={
                    locale === 'zh'
                      ? `${apex.stars.toLocaleString()} GitHub 星标`
                      : `${apex.stars.toLocaleString()} GitHub stars`
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-lg font-semibold sm:text-xl"
                  style={{
                    borderColor: 'var(--border-gold)',
                    backgroundColor: 'rgba(200, 116, 10, 0.10)',
                    color: 'var(--accent-gold)',
                  }}
                >
                  <Star className="h-5 w-5 shrink-0 fill-current" aria-hidden="true" />
                  <span>{apex.stars.toLocaleString()}</span>
                </span>
                <span
                  className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 type-sm"
                  style={{
                    borderColor: 'var(--line-subtle)',
                    backgroundColor: '#F4F7FC',
                    color: 'var(--text-primary)',
                    fontWeight: 600,
                  }}
                >
                  <GitFork className="h-4 w-4 shrink-0" style={{ color: 'var(--accent-cyan)' }} aria-hidden="true" />
                  <span>{apex.forks.toLocaleString()} Forks</span>
                </span>
                <span
                  className="inline-flex items-center rounded-xl border px-3 py-1.5 type-sm"
                  style={{
                    borderColor: 'var(--line-subtle)',
                    backgroundColor: '#F8FAFE',
                    color: 'var(--text-muted)',
                  }}
                >
                  {apex.license}
                  {apex.release ? ` · ${apex.release}` : ''}
                </span>
              </div>
            </div>

            {/* Alternating Asymmetric 12-Column Editorial + Cinema + Star-Surge Sparkline */}
            <div className="mt-7 grid grid-cols-1 gap-7 lg:grid-cols-12 lg:items-stretch lg:gap-9">
              <div className="flex flex-col justify-between gap-5 lg:col-span-5">
                <div className="flex flex-col gap-3">
                  <h3 className="type-heading" style={{ color: 'var(--text-primary)' }}>
                    {pickText(apex.title, locale)}
                  </h3>
                  <p className="type-subhead" style={{ color: 'var(--accent-gold)' }}>
                    {pickText(apex.headline, locale)}
                  </p>
                  <p className="type-body" style={{ color: 'var(--text-muted)' }}>
                    {pickText(apex.summary, locale)}
                  </p>
                </div>

                {apex.velocityCurve && apex.velocityCurve.length > 1 && (
                  <ApexVelocitySparkline
                    points={apex.velocityCurve}
                    peakLabel={
                      apex.peakVelocityLabel
                        ? pickText(apex.peakVelocityLabel, locale)
                        : undefined
                    }
                    locale={locale}
                  />
                )}
              </div>

              <div className="flex flex-col justify-between gap-5 lg:col-span-7">
                <FlowMediaStage
                  slotId={apex.flowSlotId}
                  variant="cinema-card"
                  locale={locale}
                  priority
                  ariaLabel={pickText(apex.title, locale)}
                />

                <LanguageShareBar languages={apex.languages} locale={locale} />

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href={apex.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="interactive-transition inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg px-6 py-2.5 type-sm no-underline hover:bg-[#005299] sm:w-auto"
                    style={{
                      backgroundColor: '#0B1324',
                      color: '#FFFFFF',
                      fontWeight: 600,
                    }}
                  >
                    <span>
                      {locale === 'zh' ? '打开在线 Command Deck' : 'Open Live Command Deck'}
                    </span>
                    <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </a>

                  {apex.secondaryLiveUrl && (
                    <a
                      href={apex.secondaryLiveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="interactive-transition inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg border px-5 py-2.5 type-sm no-underline hover:bg-[rgba(0,102,184,0.07)] sm:w-auto"
                      style={{
                        backgroundColor: '#FFFFFF',
                        borderColor: 'var(--border-coherent)',
                        color: 'var(--accent-cyan)',
                        fontWeight: 600,
                      }}
                    >
                      <span>
                        {locale === 'zh' ? 'RoomDesk 交付演示' : 'RoomDesk Demo'}
                      </span>
                      <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </a>
                  )}

                  <a
                    href={apex.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="interactive-transition inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg border px-5 py-2.5 type-sm tabular-nums no-underline hover:bg-[rgba(158,88,0,0.06)] sm:w-auto"
                    style={{
                      backgroundColor: '#FFFFFF',
                      borderColor: 'var(--border-gold)',
                      color: 'var(--text-primary)',
                      fontWeight: 600,
                    }}
                  >
                    <span>
                      {locale === 'zh'
                        ? `GitHub 仓库 (${apex.stars.toLocaleString()} ★)`
                        : `GitHub Repo (${apex.stars.toLocaleString()} ★)`}
                    </span>
                    <ArrowUpRight className="h-4 w-4 shrink-0" style={{ color: 'var(--accent-gold)' }} aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>

            {/* Interactive 6-Lab Auto-Router & Gate A -> B Sandbox Simulator */}
            {apex.routerPresets && apex.routerPresets.length > 0 && (
              <ApexRouterSimulator
                presets={apex.routerPresets}
                gateChecklist={apex.gateChecklist ?? []}
                locale={locale}
              />
            )}

            {/* Interactive Architecture Feature Tabs + Replayable Spec Bars */}
            <FlagshipArchTabsPanel
              tabs={apex.tabs}
              locale={locale}
              reducedMotion={reducedMotion}
              ariaLabel={
                locale === 'zh'
                  ? '切换 ApexCluster 架构特性标签'
                  : 'Switch ApexCluster architecture feature tabs'
              }
              defaultAccent="gold"
            />

            <p
              className="mt-6 border-t pt-4 type-sm"
              style={{
                borderColor: 'var(--line-subtle)',
                color: 'var(--text-muted)',
              }}
            >
              {pickText(apex.factualBoundary, locale)}
            </p>
          </article>
        )}

        {/* ================================================================= */}
        {/* FLAGSHIP #3 HIGHLIGHT STRIP: law-exam-atlas (live graph strip)    */}
        {/* ================================================================= */}
        {lawAtlas && (
          <article
            id="flagship-law-atlas"
            data-tone="cyan"
            onPointerMove={spotlightHandlers.onPointerMove}
            onPointerLeave={spotlightHandlers.onPointerLeave}
            className="flagship-stack-card cryo-spotlight-card overflow-hidden p-5 sm:p-7 lg:p-8"
          >
            {/* Ambient Cinema Header Banner */}
            <div
              className="relative overflow-hidden rounded-xl border p-5 sm:p-7"
              style={{
                borderColor: 'var(--line-subtle)',
                backgroundColor: '#F8FAFE',
              }}
            >
              <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
                <FlowMediaStage
                  slotId={lawAtlas.flowSlotId}
                  variant="ambient-strip"
                  locale={locale}
                  showControls={false}
                  className="pointer-events-none opacity-20"
                />
              </div>

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-[1]"
                style={{
                  background:
                    'linear-gradient(95deg, rgba(255, 255, 255, 0.97) 0%, rgba(248, 250, 254, 0.93) 56%, rgba(235, 240, 248, 0.85) 100%)',
                }}
              />

              <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                <div className="flex max-w-2xl flex-col gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 type-sm tabular-nums"
                      style={{
                        borderColor: 'var(--border-coherent)',
                        backgroundColor: 'rgba(0, 102, 184, 0.08)',
                        color: 'var(--accent-cyan)',
                        fontWeight: 600,
                      }}
                    >
                      <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{pickText(lawAtlas.rankTag, locale)}</span>
                    </span>
                    <span
                      aria-label={
                        locale === 'zh'
                          ? `${lawAtlas.stars.toLocaleString()} GitHub 星标`
                          : `${lawAtlas.stars.toLocaleString()} GitHub stars`
                      }
                      className="inline-flex items-center gap-1 rounded-full border px-3 py-1 type-sm tabular-nums"
                      style={{
                        borderColor: 'var(--border-gold)',
                        backgroundColor: 'rgba(200, 116, 10, 0.10)',
                        color: 'var(--accent-gold)',
                        fontWeight: 600,
                      }}
                    >
                      <Star className="h-3.5 w-3.5 shrink-0 fill-current" aria-hidden="true" />
                      <span>{lawAtlas.stars.toLocaleString()}</span>
                    </span>
                  </div>

                  <h3 className="type-heading" style={{ color: 'var(--text-primary)' }}>
                    {pickText(lawAtlas.title, locale)}
                  </h3>
                  <p className="type-body" style={{ color: 'var(--text-muted)' }}>
                    {pickText(lawAtlas.headline, locale)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <a
                    href={lawAtlas.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="interactive-transition inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-5 py-2 type-sm no-underline hover:bg-[#0B1324]"
                    style={{
                      backgroundColor: '#005299',
                      color: '#FFFFFF',
                      fontWeight: 600,
                    }}
                  >
                    <span>{locale === 'zh' ? '打开在线图谱' : 'Open Live Graph'}</span>
                    <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </a>

                  {lawAtlas.secondaryLiveUrl && (
                    <a
                      href={lawAtlas.secondaryLiveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="interactive-transition inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border px-4 py-2 type-sm no-underline hover:bg-[rgba(158,88,0,0.07)]"
                      style={{
                        backgroundColor: '#FFFFFF',
                        borderColor: 'var(--border-gold)',
                        color: 'var(--accent-gold)',
                        fontWeight: 600,
                      }}
                    >
                      <span>{locale === 'zh' ? '冲刺学习模式' : 'Study Mode'}</span>
                      <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </a>
                  )}

                  <a
                    href={lawAtlas.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="interactive-transition inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border px-4 py-2 type-sm no-underline hover:bg-[#F4F7FC]"
                    style={{
                      backgroundColor: '#FFFFFF',
                      borderColor: 'var(--line-subtle)',
                      color: 'var(--text-primary)',
                      fontWeight: 500,
                    }}
                  >
                    <span>GitHub</span>
                    <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>

            {/* Graph Stats Strip */}
            {lawAtlas.graphStats && (
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div
                  className="rounded-xl border p-3.5 tabular-nums"
                  style={{
                    backgroundColor: '#F8FAFE',
                    borderColor: 'var(--line-subtle)',
                  }}
                >
                  <div className="text-xl font-semibold" style={{ color: 'var(--accent-cyan)' }}>
                    {lawAtlas.graphStats.questions.toLocaleString()}
                  </div>
                  <div className="type-sm" style={{ color: 'var(--text-muted)' }}>
                    {locale === 'zh' ? '历年真题语料' : 'Exam Questions'}
                  </div>
                </div>

                <div
                  className="rounded-xl border p-3.5 tabular-nums"
                  style={{
                    backgroundColor: '#F8FAFE',
                    borderColor: 'var(--line-subtle)',
                  }}
                >
                  <div className="text-xl font-semibold" style={{ color: 'var(--accent-gold)' }}>
                    {lawAtlas.graphStats.topics}
                  </div>
                  <div className="type-sm" style={{ color: 'var(--text-muted)' }}>
                    {locale === 'zh' ? '核心知识考点' : 'Core Topics'}
                  </div>
                </div>

                <div
                  className="rounded-xl border p-3.5 tabular-nums"
                  style={{
                    backgroundColor: '#F8FAFE',
                    borderColor: 'var(--line-subtle)',
                  }}
                >
                  <div className="text-xl font-semibold" style={{ color: 'var(--accent-cyan)' }}>
                    {lawAtlas.graphStats.edges.toLocaleString()}
                  </div>
                  <div className="type-sm" style={{ color: 'var(--text-muted)' }}>
                    {locale === 'zh' ? '可追溯关系边' : 'Traceable Edges'}
                  </div>
                </div>

                <div
                  className="rounded-xl border p-3.5 tabular-nums"
                  style={{
                    backgroundColor: '#F8FAFE',
                    borderColor: 'var(--line-subtle)',
                  }}
                >
                  <div className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {lawAtlas.graphStats.routes} / {lawAtlas.graphStats.stages}
                  </div>
                  <div className="type-sm" style={{ color: 'var(--text-muted)' }}>
                    {locale === 'zh' ? '学科路线 / 审题阶段' : 'Routes / Stages'}
                  </div>
                </div>
              </div>
            )}

            {/* Interactive Ctrl+K Subsequence Match Preview */}
            {lawAtlas.lawQueryPresets && lawAtlas.lawQueryPresets.length > 0 && (
              <div className="mt-5">
                <LawSubsequencePreview
                  presets={lawAtlas.lawQueryPresets}
                  liveUrl={lawAtlas.liveUrl}
                  questionCount={lawAtlas.graphStats?.questions}
                  topicCount={lawAtlas.graphStats?.topics}
                  locale={locale}
                />
              </div>
            )}

            <div className="mt-5 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between" style={{ borderColor: 'var(--line-subtle)' }}>
              <div className="min-w-0 flex-1">
                <LanguageShareBar languages={lawAtlas.languages} locale={locale} />
              </div>
              <p className="type-sm sm:max-w-md sm:text-right" style={{ color: 'var(--text-muted)' }}>
                {pickText(lawAtlas.factualBoundary, locale)}
              </p>
            </div>
          </article>
        )}
      </div>
    </section>
  );
};

export default FlagshipSpotlightSection;
