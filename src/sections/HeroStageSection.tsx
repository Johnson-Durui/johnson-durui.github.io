import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, GitFork, Star } from 'lucide-react';
import { AtelierBackdrop } from '../components/AtelierBackdrop';
import { FlowMediaStage } from '../components/FlowMediaStage';
import { SegmentedTabs, type SegmentedTabOption } from '../components/SegmentedTabs';
import { GITHUB_PROFILE_STATS, HERO_FLAGSHIP_RIBBON, PROFILE_METADATA, pickText } from '../data';
import { QuantumStageCanvas, useReducedMotion } from '../engine';
import type { Locale, StageMode } from '../types/site';

export interface HeroStageSectionProps {
  locale: Locale;
  stageMode: StageMode;
  onStageModeChange: (next: StageMode) => void;
  thetaRad?: number;
  phiRad?: number;
  onQuantumAnglesChange?: (theta: number, phi: number) => void;
}

type QuantumGateId = 'reset0' | 'hadamard' | 'pauliX' | 'pauliZ' | 'phasePi4';

interface Complex {
  re: number;
  im: number;
}

const TWO_PI = Math.PI * 2;
const INV_SQRT2 = Math.SQRT1_2;

function normalizePhi(rad: number): number {
  const mod = rad % TWO_PI;
  return mod < 0 ? mod + TWO_PI : mod;
}

function anglesToStatevector(theta: number, phi: number): [Complex, Complex] {
  const half = theta * 0.5;
  const cosHalf = Math.cos(half);
  const sinHalf = Math.sin(half);
  return [
    { re: cosHalf, im: 0 },
    { re: sinHalf * Math.cos(phi), im: sinHalf * Math.sin(phi) },
  ];
}

function statevectorToAngles(alpha: Complex, beta: Complex): { theta: number; phi: number } {
  const magAlpha = Math.hypot(alpha.re, alpha.im);
  const magBeta = Math.hypot(beta.re, beta.im);
  const norm = Math.hypot(magAlpha, magBeta) || 1;
  const clampedCos = Math.min(1, Math.max(0, magAlpha / norm));
  const theta = 2 * Math.acos(clampedCos);

  if (magBeta / norm < 1e-5) {
    return { theta: 0, phi: 0 };
  }
  if (clampedCos < 1e-5) {
    const rawBetaPhase = Math.atan2(beta.im, beta.re);
    return { theta: Math.PI, phi: normalizePhi(rawBetaPhase) };
  }

  const phaseAlpha = Math.atan2(alpha.im, alpha.re);
  const phaseBeta = Math.atan2(beta.im, beta.re);
  return {
    theta,
    phi: normalizePhi(phaseBeta - phaseAlpha),
  };
}

function applyQuantumGate(
  gate: QuantumGateId,
  currentTheta: number,
  currentPhi: number,
): { theta: number; phi: number } {
  switch (gate) {
    case 'reset0':
      return { theta: 0, phi: 0 };
    case 'hadamard': {
      const [a, b] = anglesToStatevector(currentTheta, currentPhi);
      const nextAlpha: Complex = {
        re: (a.re + b.re) * INV_SQRT2,
        im: (a.im + b.im) * INV_SQRT2,
      };
      const nextBeta: Complex = {
        re: (a.re - b.re) * INV_SQRT2,
        im: (a.im - b.im) * INV_SQRT2,
      };
      const result = statevectorToAngles(nextAlpha, nextBeta);
      if (
        Math.abs(result.theta - currentTheta) < 0.02 &&
        Math.abs(result.phi - currentPhi) < 0.02
      ) {
        return { theta: Math.PI * 0.5, phi: 0 };
      }
      return result;
    }
    case 'pauliX':
      return {
        theta: Math.PI - currentTheta,
        phi: Math.sin(currentTheta) < 0.04 ? 0 : normalizePhi(TWO_PI - currentPhi),
      };
    case 'pauliZ':
      if (Math.sin(currentTheta) < 0.05) {
        return { theta: Math.PI * 0.5, phi: Math.PI };
      }
      return {
        theta: currentTheta,
        phi: normalizePhi(currentPhi + Math.PI),
      };
    case 'phasePi4':
      if (Math.sin(currentTheta) < 0.05) {
        return { theta: Math.PI * 0.5, phi: Math.PI * 0.25 };
      }
      return {
        theta: currentTheta,
        phi: normalizePhi(currentPhi + Math.PI * 0.25),
      };
  }
}

export function HeroStageSection({
  locale,
  stageMode,
  onStageModeChange,
  thetaRad,
  phiRad,
  onQuantumAnglesChange,
}: HeroStageSectionProps) {
  const reducedMotion = useReducedMotion();

  const [internalAngles, setInternalAngles] = useState<{ theta: number; phi: number }>({
    theta: Math.PI * 0.5,
    phi: 0,
  });
  const [selectedGate, setSelectedGate] = useState<QuantumGateId>('hadamard');

  const activeTheta = thetaRad ?? internalAngles.theta;
  const activePhi = normalizePhi(phiRad ?? internalAngles.phi);

  const sectionRef = useRef<HTMLElement | null>(null);
  const copyWrapRef = useRef<HTMLDivElement | null>(null);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const supportingRef = useRef<HTMLParagraphElement | null>(null);
  const actionRowRef = useRef<HTMLDivElement | null>(null);
  const ribbonGlassRef = useRef<HTMLDivElement | null>(null);
  const ribbonInnerRef = useRef<HTMLDivElement | null>(null);
  const dockGlassRef = useRef<HTMLDivElement | null>(null);
  const dockInnerRef = useRef<HTMLDivElement | null>(null);

  const modeOptions: readonly SegmentedTabOption<StageMode>[] = useMemo(
    () => [
      {
        value: 'bloch',
        label: locale === 'zh' ? 'Bloch 态空间' : 'Bloch sphere',
      },
      {
        value: 'interferometry',
        label: locale === 'zh' ? '相干干涉场' : 'Interferometry',
      },
      {
        value: 'lattice',
        label: locale === 'zh' ? 'PQC 格密码晶格' : 'PQC lattice',
      },
    ],
    [locale],
  );

  const gateOptions: readonly SegmentedTabOption<QuantumGateId>[] = useMemo(
    () => [
      { value: 'reset0', label: '|0⟩' },
      { value: 'hadamard', label: 'H' },
      { value: 'pauliX', label: 'X' },
      { value: 'pauliZ', label: 'Z' },
      { value: 'phasePi4', label: 'Phase π/4' },
    ],
    [],
  );

  const handleGateChange = useCallback(
    (nextGate: QuantumGateId) => {
      setSelectedGate(nextGate);
      const next = applyQuantumGate(nextGate, activeTheta, activePhi);
      if (thetaRad === undefined || phiRad === undefined) {
        setInternalAngles(next);
      }
      onQuantumAnglesChange?.(next.theta, next.phi);
    },
    [activePhi, activeTheta, onQuantumAnglesChange, phiRad, thetaRad],
  );

  const telemetry = useMemo(() => {
    const probZero = Math.pow(Math.cos(activeTheta * 0.5), 2);
    const probOne = Math.pow(Math.sin(activeTheta * 0.5), 2);
    const coherence = 0.5 * Math.abs(Math.sin(activeTheta));
    const thetaDeg = (activeTheta * 180) / Math.PI;
    const phiDeg = (activePhi * 180) / Math.PI;
    const blochX = Math.sin(activeTheta) * Math.cos(activePhi);
    const blochY = Math.cos(activeTheta);

    return {
      probZero,
      probOne,
      coherence,
      thetaDeg,
      phiDeg,
      blochX,
      blochY,
    };
  }, [activePhi, activeTheta]);

  /* M12: Idempotent WAAPI One-Shot Entrance with finishEntrance() Teardown */
  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') {
      return undefined;
    }

    const canAnimate =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: no-preference)').matches &&
      typeof Element !== 'undefined' &&
      'animate' in Element.prototype &&
      window.scrollY < 40;

    if (!canAnimate) {
      return undefined;
    }

    const rootEl = document.documentElement;
    rootEl.dataset.entrance = 'running';

    const animations: Animation[] = [];
    const easing = 'cubic-bezier(0.22, 1, 0.36, 1)';

    if (headingRef.current) {
      animations.push(
        headingRef.current.animate(
          [
            { clipPath: 'inset(0% 0% 100% 0%)', translate: '0 22px' },
            { clipPath: 'inset(-15% 0% -15% 0%)', translate: '0 0' },
          ],
          { duration: 720, delay: 90, easing, fill: 'both' },
        ),
      );
    }

    if (supportingRef.current) {
      animations.push(
        supportingRef.current.animate(
          [
            { opacity: 0, translate: '0 14px' },
            { opacity: 1, translate: '0 0' },
          ],
          { duration: 520, delay: 240, easing, fill: 'both' },
        ),
      );
    }

    if (actionRowRef.current) {
      animations.push(
        actionRowRef.current.animate(
          [
            { opacity: 0, translate: '0 14px' },
            { opacity: 1, translate: '0 0' },
          ],
          { duration: 520, delay: 310, easing, fill: 'both' },
        ),
      );
    }

    /* M07 Two-Primitive Glass Rule: animate ONLY clip-path on backdrop-filter surface */
    if (ribbonGlassRef.current) {
      animations.push(
        ribbonGlassRef.current.animate(
          [
            { clipPath: 'inset(0% 100% 0% 0% round 14px)' },
            { clipPath: 'inset(0% 0% 0% 0% round 14px)' },
          ],
          { duration: 500, delay: 280, easing, fill: 'both' },
        ),
      );
    }

    if (ribbonInnerRef.current) {
      animations.push(
        ribbonInnerRef.current.animate(
          [
            { opacity: 0, translate: '0 8px' },
            { opacity: 1, translate: '0 0' },
          ],
          { duration: 420, delay: 340, easing, fill: 'both' },
        ),
      );
    }

    if (dockGlassRef.current) {
      animations.push(
        dockGlassRef.current.animate(
          [
            { clipPath: 'inset(0% 100% 0% 0% round 14px)' },
            { clipPath: 'inset(0% 0% 0% 0% round 14px)' },
          ],
          { duration: 540, delay: 340, easing, fill: 'both' },
        ),
      );
    }

    if (dockInnerRef.current) {
      animations.push(
        dockInnerRef.current.animate(
          [
            { opacity: 0, translate: '0 10px' },
            { opacity: 1, translate: '0 0' },
          ],
          { duration: 460, delay: 400, easing, fill: 'both' },
        ),
      );
    }

    let retired = false;
    const finishEntrance = () => {
      if (retired) {
        return;
      }
      retired = true;
      delete rootEl.dataset.entrance;
      for (const anim of animations) {
        try {
          anim.cancel();
        } catch {
          /* ignore already-cancelled animation */
        }
      }
    };

    const failsafeId = window.setTimeout(finishEntrance, 2400);
    void Promise.allSettled(animations.map((anim) => anim.finished)).then(finishEntrance);

    return () => {
      window.clearTimeout(failsafeId);
      finishEntrance();
    };
  }, [reducedMotion]);

  /* M08: Three-Curve Hero Scroll Exit + Rest-State Sharpness Guard */
  useEffect(() => {
    if (typeof window === 'undefined') {
      return undefined;
    }

    const applyExitProgress = (e: number) => {
      const copyEl = copyWrapRef.current;
      const ribbonEl = ribbonGlassRef.current;
      const ribbonContentEl = ribbonInnerRef.current;
      const dockEl = dockGlassRef.current;
      const dockContentEl = dockInnerRef.current;
      if (!copyEl) {
        return;
      }

      if (e <= 0.001) {
        copyEl.style.transform = 'none';
        copyEl.style.filter = 'none';
        copyEl.style.opacity = '1';
        copyEl.style.visibility = 'visible';
        copyEl.style.pointerEvents = 'auto';
        copyEl.style.willChange = 'auto';

        if (ribbonEl && document.documentElement.dataset.entrance !== 'running') {
          ribbonEl.style.clipPath = 'inset(0% 0% 0% 0% round var(--glass-radius))';
          ribbonEl.style.visibility = 'visible';
          ribbonEl.style.pointerEvents = 'auto';
        }
        if (ribbonContentEl && document.documentElement.dataset.entrance !== 'running') {
          ribbonContentEl.style.opacity = '1';
        }

        if (dockEl && document.documentElement.dataset.entrance !== 'running') {
          dockEl.style.clipPath = 'inset(0% 0% 0% 0% round var(--glass-radius))';
          dockEl.style.visibility = 'visible';
          dockEl.style.pointerEvents = 'auto';
        }
        if (dockContentEl && document.documentElement.dataset.entrance !== 'running') {
          dockContentEl.style.opacity = '1';
        }
        return;
      }

      if (e >= 0.999) {
        copyEl.style.visibility = 'hidden';
        copyEl.style.pointerEvents = 'none';
        copyEl.style.opacity = '0';
        copyEl.style.willChange = 'auto';
        if (ribbonEl) {
          ribbonEl.style.visibility = 'hidden';
          ribbonEl.style.pointerEvents = 'none';
        }
        if (dockEl) {
          dockEl.style.visibility = 'hidden';
          dockEl.style.pointerEvents = 'none';
        }
        return;
      }

      const yLift = -112 * Math.pow(e, 1.75);
      const blurPx = 12 * Math.pow(e, 0.9);
      const delayedFade = Math.min(1, Math.max(0, (e - 0.36) / 0.64));
      const alpha = Math.pow(1 - delayedFade, 1.25);

      copyEl.style.visibility = 'visible';
      copyEl.style.pointerEvents = e > 0.72 ? 'none' : 'auto';
      copyEl.style.willChange = 'transform, opacity, filter';
      copyEl.style.transform = `translate3d(0, ${yLift.toFixed(2)}px, 0)`;
      copyEl.style.filter = `blur(${blurPx.toFixed(2)}px)`;
      copyEl.style.opacity = alpha.toFixed(4);

      if (ribbonEl && document.documentElement.dataset.entrance !== 'running') {
        const clipRight = Math.min(100, Math.max(0, Math.pow(e, 1.3) * 100));
        ribbonEl.style.visibility = 'visible';
        ribbonEl.style.pointerEvents = e > 0.65 ? 'none' : 'auto';
        ribbonEl.style.clipPath = `inset(0% ${clipRight.toFixed(2)}% 0% 0% round var(--glass-radius))`;
      }
      if (ribbonContentEl && document.documentElement.dataset.entrance !== 'running') {
        ribbonContentEl.style.opacity = alpha.toFixed(4);
      }

      if (dockEl && document.documentElement.dataset.entrance !== 'running') {
        const clipRight = Math.min(100, Math.max(0, Math.pow(e, 1.35) * 100));
        dockEl.style.visibility = 'visible';
        dockEl.style.pointerEvents = e > 0.65 ? 'none' : 'auto';
        dockEl.style.clipPath = `inset(0% ${clipRight.toFixed(2)}% 0% 0% round var(--glass-radius))`;
      }
      if (dockContentEl && document.documentElement.dataset.entrance !== 'running') {
        dockContentEl.style.opacity = alpha.toFixed(4);
      }
    };

    if (reducedMotion) {
      applyExitProgress(0);
      return undefined;
    }

    let heroHeight = Math.max(1, sectionRef.current?.offsetHeight ?? window.innerHeight);
    let targetE = 0;
    let currentE = 0;
    let rafId = 0;
    let prevTime = 0;

    const computeTarget = () => {
      heroHeight = Math.max(1, sectionRef.current?.offsetHeight ?? window.innerHeight);
      const heroProgress = window.scrollY / heroHeight;
      targetE = Math.min(1, Math.max(0, (heroProgress - 0.14) / 0.74));
    };

    const tick = (now: number) => {
      rafId = 0;
      if (document.visibilityState === 'hidden') {
        prevTime = 0;
        return;
      }

      const dt = prevTime > 0 ? Math.min(0.05, (now - prevTime) / 1000) : 1 / 60;
      prevTime = now;

      const rawDelta = (targetE - currentE) * (1 - Math.exp(-9.0 * dt));
      const maxStep = 0.45 * 2.4 * dt;
      const clampedDelta = Math.min(maxStep, Math.max(-maxStep, rawDelta));
      const candidate = currentE + clampedDelta;

      if (Math.abs(targetE - candidate) < 0.0004) {
        currentE = targetE;
        applyExitProgress(currentE);
        prevTime = 0;
        return;
      }

      currentE = candidate;
      applyExitProgress(currentE);
      rafId = window.requestAnimationFrame(tick);
    };

    const scheduleSolve = () => {
      computeTarget();
      if (Math.abs(targetE - currentE) < 0.0004) {
        currentE = targetE;
        applyExitProgress(currentE);
        return;
      }
      if (rafId === 0 && document.visibilityState !== 'hidden') {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
        prevTime = 0;
      } else if (document.visibilityState === 'visible') {
        scheduleSolve();
      }
    };

    computeTarget();
    currentE = targetE;
    applyExitProgress(currentE);

    window.addEventListener('scroll', scheduleSolve, { passive: true });
    window.addEventListener('resize', scheduleSolve, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('scroll', scheduleSolve);
      window.removeEventListener('resize', scheduleSolve);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      applyExitProgress(0);
    };
  }, [reducedMotion]);

  const headlineText = pickText(PROFILE_METADATA.heroHeadline, locale);

  /* Concise supporting line (<= 22 words EN, 2-line ZH) paired with the verified Traction Ribbon */
  const supportingText =
    locale === 'zh'
      ? '我是 Johnson-Durui，专注于多智能体协同集群、本地优先 AI 系统，以及正在推进的纯软件量子仿真与抗量子密码研发。'
      : 'Independent builder of multi-agent clusters, local-first AI systems, and pure-software quantum simulation and post-quantum cryptography engines.';

  const twinFlagshipChips = useMemo(
    () => HERO_FLAGSHIP_RIBBON.items.filter((item) => item.stars >= 100),
    [],
  );

  const vectorTipX = 14 + telemetry.blochX * 9.5;
  const vectorTipY = 14 - telemetry.blochY * 9.5;

  return (
    <section
      id="quantum-stage"
      ref={sectionRef}
      className="relative flex min-h-dvh w-full flex-col justify-end overflow-hidden pt-20 pb-5 sm:pt-20 sm:pb-7 lg:pt-20 lg:pb-8"
      style={{ backgroundColor: 'var(--bg-vacuum)' }}
    >
      {/* Layer 0: Google Flow Cinema Hero Backdrop veiled in Photonic Daylight Alabaster */}
      <div
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        style={{ backgroundColor: '#F4F7FC' }}
      >
        <FlowMediaStage
          slotId="hero-quantum-core"
          variant="hero-backdrop"
          locale={locale}
          priority
          showControls={false}
          className="pointer-events-none opacity-95"
        />
      </div>

      {/* Layer 0.5: Directional daylight alabaster clearing on desktop keeping left typography pristine and right 3D optics vivid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] hidden lg:block"
        style={{
          background:
            'linear-gradient(96deg, rgba(244, 247, 252, 0.96) 0%, rgba(244, 247, 252, 0.90) 36%, rgba(244, 247, 252, 0.62) 58%, rgba(244, 247, 252, 0.42) 82%, rgba(244, 247, 252, 0.50) 100%), radial-gradient(circle at 74% 38%, rgba(2, 132, 199, 0.08) 0%, rgba(217, 119, 6, 0.05) 38%, rgba(244, 247, 252, 0) 68%), linear-gradient(180deg, rgba(244, 247, 252, 0.72) 0%, rgba(244, 247, 252, 0) 20%, rgba(244, 247, 252, 0) 76%, #F4F7FC 100%)',
        }}
      />

      {/* Mobile / Tablet daylight alabaster clearing keeping upper 3D optics bright and lower seam seamless */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] lg:hidden"
        style={{
          background:
            'linear-gradient(180deg, rgba(244, 247, 252, 0.68) 0%, rgba(244, 247, 252, 0.42) 34%, rgba(244, 247, 252, 0.88) 68%, #F4F7FC 100%)',
        }}
      />

      {/* Layer 0.75: Atelier Sky-Paper & Fine-Art Botanical/Optical Corner Vignettes */}
      <AtelierBackdrop chapter="hero" zIndexClass="z-[2]" />

      {/* Layer 1: Interactive 3D Three.js Quantum Stage (framed right of H1 on desktop >= 1024px) */}
      <QuantumStageCanvas
        mode={stageMode}
        thetaRad={activeTheta}
        phiRad={activePhi}
        waveMix={stageMode === 'interferometry' ? 1 : undefined}
        interactivePointer={true}
        className="absolute inset-0 z-10"
      />

      {/* Layer 1.5: Airy mobile-only radial alabaster veil keeping 390x844 H1 & subtitle crisp below the upper 3D stage */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[15] md:hidden"
        style={{
          background:
            'radial-gradient(ellipse 98% 62% at 50% 70%, rgba(244, 247, 252, 0.93) 0%, rgba(244, 247, 252, 0.74) 52%, rgba(244, 247, 252, 0) 84%), linear-gradient(180deg, rgba(244, 247, 252, 0) 0%, rgba(244, 247, 252, 0.12) 34%, rgba(244, 247, 252, 0.86) 66%, #F4F7FC 100%)',
        }}
      />

      {/* Layer 2: Lower-Horizon Architectural Typography, High-Star Traction Ribbon & Quantum Operator Dock */}
      <div className="relative z-20 mx-auto flex w-full max-w-[1320px] flex-col gap-3 px-5 sm:gap-3.5 sm:px-8 lg:px-12">
        <div
          ref={copyWrapRef}
          data-calm-zone="hero"
          className="flex max-w-3xl flex-col items-start text-left lg:max-w-[66%] xl:max-w-[52rem]"
        >
          <h1
            id="hero-heading"
            ref={headingRef}
            className="hero-display"
            style={{
              color: 'var(--text-primary)',
              ['--text-hero' as string]: 'clamp(2.75rem, 4.55vw, 4.35rem)',
              ['--leading-hero' as string]: '1.03',
            }}
          >
            {headlineText}
          </h1>

          <p
            id="hero-copy"
            ref={supportingRef}
            className="type-body mt-3 max-w-[54ch] sm:mt-3.5"
            style={{ color: 'var(--text-muted)' }}
          >
            {supportingText}
          </p>

          <div
            ref={actionRowRef}
            className="mt-4 flex w-full flex-wrap items-center gap-3 sm:mt-5 sm:w-auto sm:gap-3.5"
          >
            <a
              href="#flagships"
              className="interactive-transition inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg px-6 py-2.5 type-sm no-underline hover:-translate-y-[1px] hover:bg-[#005299] sm:w-auto"
              style={{
                backgroundColor: '#0066B8',
                color: '#FFFFFF',
                fontWeight: 600,
                boxShadow:
                  '0 10px 24px rgba(0, 102, 184, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.24)',
              }}
            >
              <span>{locale === 'zh' ? '浏览高星旗舰' : 'Explore flagship systems'}</span>
              <ArrowDownRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </a>

            <SegmentedTabs
              ariaLabel={locale === 'zh' ? '切换三维实验场模式' : 'Switch 3D stage mode'}
              role="radiogroup"
              options={modeOptions}
              value={stageMode}
              onChange={onStageModeChange}
            />
          </div>
        </div>

        {/* M07 Frosted Crystal High-Star Traction Ribbon (Single Source of Truth from HERO_FLAGSHIP_RIBBON & GITHUB_PROFILE_STATS) */}
        <div
          ref={ribbonGlassRef}
          className="cryo-glass w-full max-w-5xl px-4 py-2.5 sm:px-5"
          aria-label={locale === 'zh' ? 'GitHub 开源高星实证带' : 'Verified GitHub traction ribbon'}
        >
          <div
            ref={ribbonInnerRef}
            className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between"
          >
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 type-sm tabular-nums">
              <a
                href="#flagships"
                aria-label={
                  locale === 'zh'
                    ? `总计 ${GITHUB_PROFILE_STATS.totalStars.toLocaleString()} GitHub 星标，跳转到高星旗舰`
                    : `${GITHUB_PROFILE_STATS.totalStars.toLocaleString()} total GitHub stars, jump to flagships`
                }
                className="interactive-transition inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 no-underline hover:bg-[rgba(158,88,0,0.08)]"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.78)',
                  border: '1px solid var(--border-gold)',
                  color: 'var(--text-primary)',
                  fontWeight: 600,
                }}
              >
                <Star
                  className="h-4 w-4 shrink-0 fill-current"
                  style={{ color: '#C8740A' }}
                  aria-hidden="true"
                />
                <span>{GITHUB_PROFILE_STATS.totalStars.toLocaleString()}</span>
                <span style={{ color: 'var(--accent-gold)' }}>★</span>
              </a>
              <span aria-hidden="true" style={{ color: 'rgba(71, 88, 114, 0.45)' }}>
                ·
              </span>
              <span
                className="inline-flex items-center gap-1.5"
                style={{ color: 'var(--text-primary)' }}
              >
                <GitFork
                  className="h-3.5 w-3.5 shrink-0"
                  style={{ color: 'var(--accent-cyan)' }}
                  aria-hidden="true"
                />
                <span>
                  <strong style={{ fontWeight: 600 }}>
                    {GITHUB_PROFILE_STATS.totalForks.toLocaleString()}
                  </strong>{' '}
                  <span style={{ color: 'var(--text-muted)' }}>Forks</span>
                </span>
              </span>
              <span aria-hidden="true" style={{ color: 'rgba(71, 88, 114, 0.45)' }}>
                ·
              </span>
              <span style={{ color: 'var(--text-muted)' }}>
                <strong style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                  {GITHUB_PROFILE_STATS.twinFlagshipSharePct}%
                </strong>{' '}
                {locale === 'zh' ? '双旗舰占比' : 'twin share'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {twinFlagshipChips.map((item) => {
                const isGold = item.accent === 'gold';
                const accentColor = isGold ? 'var(--accent-gold)' : 'var(--accent-cyan)';
                const chipBorder = isGold ? 'var(--border-gold)' : 'var(--border-coherent)';
                const itemTitle = pickText(item.title, locale);

                return (
                  <div
                    key={item.id}
                    className="inline-flex max-w-full items-stretch overflow-hidden rounded-lg border"
                    style={{
                      backgroundColor: '#FFFFFF',
                      borderColor: chipBorder,
                      boxShadow:
                        '0 4px 14px rgba(15, 28, 58, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.96)',
                    }}
                  >
                    <a
                      href={item.anchorHref}
                      className="interactive-transition inline-flex min-h-[44px] items-center gap-2 px-3 py-1.5 type-sm tabular-nums no-underline hover:bg-[#F4F7FC]"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: accentColor }}
                        aria-hidden="true"
                      />
                      <span style={{ fontWeight: 600 }}>{itemTitle}</span>
                      <span style={{ color: 'var(--accent-gold)', fontWeight: 600 }}>
                        {item.stars.toLocaleString()} ★
                      </span>
                    </a>

                    {item.liveUrl && (
                      <a
                        href={item.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={
                          locale === 'zh'
                            ? `打开 ${itemTitle} 在线演示`
                            : `Open ${itemTitle} live demo`
                        }
                        className={`interactive-transition inline-flex min-h-[44px] items-center gap-1 border-l px-3 py-1.5 type-sm no-underline ${
                          isGold
                            ? 'hover:bg-[rgba(158,88,0,0.08)]'
                            : 'hover:bg-[rgba(0,102,184,0.08)]'
                        }`}
                        style={{
                          backgroundColor: 'rgba(244, 247, 252, 0.72)',
                          borderColor: 'var(--line-subtle)',
                          color: accentColor,
                          fontWeight: 600,
                        }}
                      >
                        <span>{locale === 'zh' ? '演示' : 'Live'}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* M07 Cryo-Glass Live Quantum Gate Operator & Bloch Telemetry Bar */}
        <div ref={dockGlassRef} className="cryo-glass w-full max-w-5xl px-4 py-2.5 sm:px-5">
          <div
            ref={dockInnerRef}
            className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
          >
            <div className="flex flex-wrap items-center gap-3">
              <span className="type-sm" style={{ color: 'var(--text-muted)' }}>
                {locale === 'zh' ? '量子门算子' : 'Quantum gate'}
              </span>
              <SegmentedTabs
                ariaLabel={locale === 'zh' ? '选择单比特酉算子' : 'Select single-qubit unitary operator'}
                role="radiogroup"
                options={gateOptions}
                value={selectedGate}
                onChange={handleGateChange}
              />
            </div>

            <div
              className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t pt-2.5 type-sm tabular-nums lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5"
              style={{ borderColor: 'var(--line-subtle)' }}
              aria-live="polite"
            >
              <span className="inline-flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 28 28"
                  fill="none"
                  aria-hidden="true"
                  className="shrink-0"
                >
                  <circle
                    cx="14"
                    cy="14"
                    r="10.5"
                    fill="rgba(244, 247, 252, 0.92)"
                    stroke="rgba(30, 58, 95, 0.28)"
                    strokeWidth="1"
                  />
                  <line
                    x1="14"
                    y1="3.5"
                    x2="14"
                    y2="24.5"
                    stroke="rgba(0, 102, 184, 0.22)"
                    strokeWidth="0.9"
                    strokeDasharray="1.8 1.8"
                  />
                  <ellipse
                    cx="14"
                    cy="14"
                    rx="10.5"
                    ry="3.6"
                    stroke="rgba(158, 88, 0, 0.5)"
                    strokeWidth="1"
                    strokeDasharray="2 2"
                  />
                  <line
                    x1="14"
                    y1="14"
                    x2={vectorTipX.toFixed(2)}
                    y2={vectorTipY.toFixed(2)}
                    stroke="#0066B8"
                    strokeWidth="1.85"
                    strokeLinecap="round"
                  />
                  <circle
                    cx={vectorTipX.toFixed(2)}
                    cy={vectorTipY.toFixed(2)}
                    r="2.4"
                    fill="#C8740A"
                  />
                </svg>
                <span style={{ fontWeight: 600 }}>|ψ⟩</span>
              </span>

              <span style={{ color: 'var(--text-muted)' }}>
                θ <strong style={{ color: 'var(--text-primary)' }}>{telemetry.thetaDeg.toFixed(1)}°</strong>
              </span>
              <span style={{ color: 'var(--text-muted)' }}>
                φ <strong style={{ color: 'var(--text-primary)' }}>{telemetry.phiDeg.toFixed(1)}°</strong>
              </span>
              <span style={{ color: 'var(--text-muted)' }}>
                P(|0⟩) <strong style={{ color: 'var(--accent-cyan)' }}>{telemetry.probZero.toFixed(3)}</strong>
              </span>
              <span style={{ color: 'var(--text-muted)' }}>
                P(|1⟩) <strong style={{ color: 'var(--accent-gold)' }}>{telemetry.probOne.toFixed(3)}</strong>
              </span>
              <span style={{ color: 'var(--text-muted)' }}>
                |ρ₀₁| <strong style={{ color: 'var(--text-primary)' }}>{telemetry.coherence.toFixed(3)}</strong>
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
