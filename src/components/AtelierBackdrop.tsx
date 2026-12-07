import { useCallback, useEffect, useRef, useState } from 'react';
import { clamp, useFrameBus } from '../engine/frameBus';

export type AtelierChapterId =
  | 'hero'
  | 'flagships'
  | 'projects'
  | 'quantum'
  | 'agents'
  | 'architecture'
  | 'method'
  | 'footer';

export interface AtelierBackdropProps {
  chapter: AtelierChapterId;
  zIndexClass?: string;
}

interface AtelierMotifPlacement {
  id: string;
  src: string;
  wrapperClass: string;
  maskAnchor: string;
  opacity: number;
  parallaxPx: number;
  rotateDeg?: number;
  flipX?: boolean;
  priority?: boolean;
  blendMode?: 'multiply' | 'normal';
}

interface AtelierChapterConfig {
  skyPaperBase: string;
  ambientWash: string;
  gridMask: string;
  fiducialTone: 'sapphire' | 'amber';
  motifs: readonly AtelierMotifPlacement[];
}

const ATELIER_ASSETS = {
  iceLotus: './media/atelier/01-hero-ice-lotus.webp',
  opticalPrism: './media/atelier/02-optical-prism-caustics.webp',
  frostMagnolia: './media/atelier/03-frost-magnolia-branch.webp',
  quartzRipples: './media/atelier/04-quartz-water-ripples.webp',
  travertineDawn: './media/atelier/05-travertine-dawn-mist.webp',
  footerHorizon: './media/atelier/07-footer-lotus-horizon.webp',
} as const;

const CHAPTER_CONFIGS: Readonly<Record<AtelierChapterId, AtelierChapterConfig>> = {
  hero: {
    skyPaperBase:
      'linear-gradient(168deg, rgba(246, 250, 255, 0.78) 0%, rgba(238, 246, 253, 0.54) 48%, rgba(248, 250, 254, 0.76) 100%)',
    ambientWash:
      'radial-gradient(56% 48% at 10% 10%, rgba(255, 255, 255, 0.94) 0%, color-mix(in oklab, #0066B8 8%, #F6FAFF) 46%, rgba(244, 247, 252, 0) 78%), radial-gradient(46% 42% at 92% 88%, rgba(255, 251, 244, 0.78) 0%, color-mix(in oklab, #C8740A 7%, #F8FAFE) 46%, rgba(244, 247, 252, 0) 76%)',
    gridMask:
      'radial-gradient(ellipse 68% 72% at 54% 56%, transparent 46%, rgba(0, 0, 0, 0.76) 100%)',
    fiducialTone: 'sapphire',
    motifs: [
      {
        id: 'hero-lotus-tl',
        src: ATELIER_ASSETS.iceLotus,
        wrapperClass:
          '-top-12 -left-14 w-[260px] sm:-top-16 sm:-left-16 sm:w-[370px] lg:-top-20 lg:-left-20 lg:w-[490px] xl:w-[560px]',
        maskAnchor: '46% 46%',
        opacity: 0.78,
        parallaxPx: 22,
        priority: true,
        blendMode: 'normal',
      },
      {
        id: 'hero-prism-br',
        src: ATELIER_ASSETS.opticalPrism,
        wrapperClass:
          '-right-16 -bottom-16 hidden lg:block lg:w-[430px] xl:w-[500px]',
        maskAnchor: '52% 52%',
        opacity: 0.68,
        parallaxPx: -18,
        blendMode: 'normal',
      },
    ],
  },
  flagships: {
    skyPaperBase:
      'linear-gradient(180deg, rgba(246, 250, 255, 0.82) 0%, rgba(238, 246, 253, 0.44) 52%, rgba(248, 250, 254, 0.84) 100%)',
    ambientWash:
      'radial-gradient(56% 36% at 88% 6%, rgba(255, 255, 255, 0.94) 0%, color-mix(in oklab, #C8740A 8%, #F8FAFE) 46%, rgba(244, 247, 252, 0) 76%), radial-gradient(48% 42% at 8% 48%, rgba(255, 255, 255, 0.86) 0%, color-mix(in oklab, #0066B8 8%, #EEF6FD) 52%, rgba(244, 247, 252, 0) 80%)',
    gridMask:
      'radial-gradient(ellipse 62% 76% at 50% 50%, transparent 48%, rgba(0, 0, 0, 0.80) 100%)',
    fiducialTone: 'amber',
    motifs: [
      {
        id: 'flagships-prism-tr',
        src: ATELIER_ASSETS.opticalPrism,
        wrapperClass:
          '-top-12 -right-14 w-[250px] sm:w-[380px] lg:-top-14 lg:-right-12 lg:w-[510px] xl:w-[580px]',
        maskAnchor: '52% 48%',
        opacity: 0.80,
        parallaxPx: 24,
        blendMode: 'normal',
      },
      {
        id: 'flagships-magnolia-ml',
        src: ATELIER_ASSETS.frostMagnolia,
        wrapperClass:
          'top-[36%] -left-20 hidden xl:block xl:w-[490px] 2xl:w-[550px]',
        maskAnchor: '48% 50%',
        opacity: 0.78,
        parallaxPx: -26,
        flipX: true,
        blendMode: 'normal',
      },
      {
        id: 'flagships-lotus-br',
        src: ATELIER_ASSETS.iceLotus,
        wrapperClass:
          '-right-16 bottom-[4%] hidden xl:block xl:w-[470px]',
        maskAnchor: '52% 52%',
        opacity: 0.66,
        parallaxPx: 20,
        flipX: true,
        blendMode: 'normal',
      },
    ],
  },
  projects: {
    skyPaperBase:
      'linear-gradient(180deg, rgba(238, 246, 253, 0.86) 0%, rgba(246, 250, 255, 0.56) 48%, rgba(238, 246, 253, 0.82) 100%)',
    ambientWash:
      'radial-gradient(52% 38% at 88% 8%, rgba(255, 255, 255, 0.94) 0%, color-mix(in oklab, #0066B8 9%, #EEF6FD) 48%, rgba(235, 240, 248, 0) 76%), radial-gradient(46% 38% at 10% 90%, rgba(255, 252, 246, 0.84) 0%, rgba(235, 240, 248, 0) 74%)',
    gridMask:
      'radial-gradient(ellipse 62% 78% at 50% 52%, transparent 48%, rgba(0, 0, 0, 0.78) 100%)',
    fiducialTone: 'sapphire',
    motifs: [
      {
        id: 'projects-magnolia-tr',
        src: ATELIER_ASSETS.frostMagnolia,
        wrapperClass:
          '-top-12 -right-12 w-[250px] sm:w-[370px] lg:-top-10 lg:-right-10 lg:w-[500px] xl:w-[570px]',
        maskAnchor: '52% 48%',
        opacity: 0.82,
        parallaxPx: 22,
        blendMode: 'normal',
      },
      {
        id: 'projects-ripples-bl',
        src: ATELIER_ASSETS.quartzRipples,
        wrapperClass:
          '-bottom-14 -left-14 hidden lg:block lg:w-[440px] xl:w-[510px]',
        maskAnchor: '48% 52%',
        opacity: 0.72,
        parallaxPx: -20,
        blendMode: 'normal',
      },
    ],
  },
  quantum: {
    skyPaperBase:
      'linear-gradient(180deg, rgba(248, 250, 254, 0.88) 0%, rgba(238, 246, 253, 0.48) 52%, rgba(246, 250, 255, 0.86) 100%)',
    ambientWash:
      'radial-gradient(54% 42% at 88% 10%, rgba(255, 255, 255, 0.94) 0%, color-mix(in oklab, #0066B8 10%, #F6FAFF) 46%, rgba(244, 247, 252, 0) 76%), radial-gradient(46% 40% at 10% 90%, rgba(255, 251, 244, 0.86) 0%, color-mix(in oklab, #C8740A 7%, #F8FAFE) 48%, rgba(244, 247, 252, 0) 76%)',
    gridMask:
      'radial-gradient(ellipse 64% 74% at 50% 52%, transparent 46%, rgba(0, 0, 0, 0.80) 100%)',
    fiducialTone: 'sapphire',
    motifs: [
      {
        id: 'quantum-ripples-tr',
        src: ATELIER_ASSETS.quartzRipples,
        wrapperClass:
          '-top-10 -right-12 w-[250px] sm:w-[380px] lg:-top-10 lg:-right-10 lg:w-[510px] xl:w-[580px]',
        maskAnchor: '52% 48%',
        opacity: 0.80,
        parallaxPx: 24,
        blendMode: 'normal',
      },
      {
        id: 'quantum-prism-bl',
        src: ATELIER_ASSETS.opticalPrism,
        wrapperClass:
          '-bottom-14 -left-14 hidden xl:block xl:w-[470px]',
        maskAnchor: '48% 52%',
        opacity: 0.70,
        parallaxPx: -18,
        flipX: true,
        blendMode: 'normal',
      },
    ],
  },
  agents: {
    skyPaperBase:
      'linear-gradient(180deg, rgba(238, 246, 253, 0.84) 0%, rgba(246, 250, 255, 0.58) 50%, rgba(238, 246, 253, 0.84) 100%)',
    ambientWash:
      'radial-gradient(52% 40% at 88% 10%, rgba(255, 255, 255, 0.92) 0%, color-mix(in oklab, #C8740A 8%, #F8FAFE) 44%, rgba(235, 240, 248, 0) 76%), radial-gradient(50% 42% at 10% 88%, rgba(255, 255, 255, 0.86) 0%, color-mix(in oklab, #0066B8 9%, #EEF6FD) 48%, rgba(235, 240, 248, 0) 78%)',
    gridMask:
      'radial-gradient(ellipse 62% 74% at 50% 52%, transparent 46%, rgba(0, 0, 0, 0.78) 100%)',
    fiducialTone: 'amber',
    motifs: [
      {
        id: 'agents-lotus-tr',
        src: ATELIER_ASSETS.iceLotus,
        wrapperClass:
          '-top-12 -right-14 w-[250px] sm:w-[370px] lg:-top-14 lg:-right-12 lg:w-[500px] xl:w-[560px]',
        maskAnchor: '52% 48%',
        opacity: 0.78,
        parallaxPx: 22,
        flipX: true,
        blendMode: 'normal',
      },
      {
        id: 'agents-travertine-bl',
        src: ATELIER_ASSETS.travertineDawn,
        wrapperClass:
          '-bottom-8 -left-10 hidden lg:block lg:w-[460px] xl:w-[530px]',
        maskAnchor: '44% 58%',
        opacity: 0.74,
        parallaxPx: -20,
        flipX: true,
        blendMode: 'normal',
      },
    ],
  },
  architecture: {
    skyPaperBase:
      'linear-gradient(180deg, rgba(246, 250, 255, 0.86) 0%, rgba(238, 246, 253, 0.46) 50%, rgba(248, 250, 254, 0.86) 100%)',
    ambientWash:
      'radial-gradient(56% 42% at 88% 8%, rgba(255, 255, 255, 0.95) 0%, color-mix(in oklab, #C8740A 8%, #F8FAFE) 44%, rgba(244, 247, 252, 0) 76%), radial-gradient(44% 38% at 10% 88%, rgba(255, 255, 255, 0.86) 0%, color-mix(in oklab, #0066B8 8%, #EEF6FD) 50%, rgba(244, 247, 252, 0) 78%)',
    gridMask:
      'radial-gradient(ellipse 64% 74% at 50% 52%, transparent 48%, rgba(0, 0, 0, 0.80) 100%)',
    fiducialTone: 'amber',
    motifs: [
      {
        id: 'architecture-travertine-tr',
        src: ATELIER_ASSETS.travertineDawn,
        wrapperClass:
          '-top-4 -right-6 w-[250px] sm:w-[380px] lg:-top-4 lg:-right-4 lg:w-[510px] xl:w-[580px]',
        maskAnchor: '58% 48%',
        opacity: 0.82,
        parallaxPx: 22,
        blendMode: 'normal',
      },
      {
        id: 'architecture-ripples-bl',
        src: ATELIER_ASSETS.quartzRipples,
        wrapperClass:
          '-bottom-12 -left-12 hidden xl:block xl:w-[440px]',
        maskAnchor: '48% 52%',
        opacity: 0.68,
        parallaxPx: -18,
        blendMode: 'normal',
      },
    ],
  },
  method: {
    skyPaperBase:
      'linear-gradient(180deg, rgba(238, 246, 253, 0.82) 0%, rgba(246, 250, 255, 0.62) 52%, rgba(244, 247, 252, 0.90) 100%)',
    ambientWash:
      'radial-gradient(50% 42% at 10% 10%, rgba(255, 255, 255, 0.92) 0%, color-mix(in oklab, #C8740A 7%, #F8FAFE) 46%, rgba(235, 240, 248, 0) 76%), radial-gradient(48% 42% at 90% 88%, rgba(255, 255, 255, 0.88) 0%, color-mix(in oklab, #0066B8 9%, #EEF6FD) 48%, rgba(235, 240, 248, 0) 78%)',
    gridMask:
      'radial-gradient(ellipse 64% 74% at 50% 50%, transparent 48%, rgba(0, 0, 0, 0.76) 100%)',
    fiducialTone: 'sapphire',
    motifs: [
      {
        id: 'method-prism-tl',
        src: ATELIER_ASSETS.opticalPrism,
        wrapperClass:
          '-top-12 -left-14 hidden lg:block lg:w-[440px] xl:w-[500px]',
        maskAnchor: '48% 48%',
        opacity: 0.72,
        parallaxPx: 18,
        blendMode: 'normal',
      },
      {
        id: 'method-magnolia-br',
        src: ATELIER_ASSETS.frostMagnolia,
        wrapperClass:
          '-right-10 -bottom-10 w-[235px] sm:w-[340px] lg:w-[460px] xl:w-[520px]',
        maskAnchor: '52% 52%',
        opacity: 0.80,
        parallaxPx: -18,
        blendMode: 'normal',
      },
    ],
  },
  footer: {
    skyPaperBase:
      'linear-gradient(180deg, rgba(244, 247, 252, 0.92) 0%, rgba(238, 246, 253, 0.74) 100%)',
    ambientWash:
      'radial-gradient(52% 54% at 90% 18%, rgba(255, 255, 255, 0.94) 0%, color-mix(in oklab, #0066B8 8%, #EEF6FD) 48%, rgba(235, 240, 248, 0) 78%)',
    gridMask:
      'radial-gradient(ellipse 66% 74% at 46% 50%, transparent 50%, rgba(0, 0, 0, 0.74) 100%)',
    fiducialTone: 'amber',
    motifs: [
      {
        id: 'footer-lotus-tr',
        src: ATELIER_ASSETS.iceLotus,
        wrapperClass:
          '-top-12 -right-14 w-[230px] sm:w-[330px] lg:w-[440px] xl:w-[500px]',
        maskAnchor: '52% 48%',
        opacity: 0.74,
        parallaxPx: 14,
        flipX: true,
        blendMode: 'normal',
      },
    ],
  },
};

/**
 * Tier 1 Global Archival Sky-Paper Micro-Grain Overlay (inline SVG data-URI, zero HTTP request).
 */
export function AtelierPaperGrain() {
  return (
    <div
      aria-hidden="true"
      className="atelier-paper-grain pointer-events-none fixed inset-0 z-[1] select-none"
    />
  );
}

/**
 * Tier 2 Chapter-Anchored Sky-Paper Wash, Negative-Space Museum Lattice & Photographic Vignettes.
 */
export function AtelierBackdrop({
  chapter,
  zIndexClass = 'z-0',
}: AtelierBackdropProps) {
  const config = CHAPTER_CONFIGS[chapter];
  const rootRef = useRef<HTMLDivElement | null>(null);
  const motifRefs = useRef<Array<HTMLDivElement | null>>([]);
  const metricsRef = useRef<{ centerY: number; spanY: number }>({
    centerY: 0,
    spanY: 1200,
  });

  const refreshMetrics = useCallback(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const el = rootRef.current;
    if (!el) {
      return;
    }
    const rect = el.getBoundingClientRect();
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const topDoc = rect.top + scrollY;
    const height = Math.max(240, rect.height);
    const viewportH = Math.max(480, window.innerHeight);
    metricsRef.current = {
      centerY: topDoc + height * 0.5,
      spanY: viewportH * 0.65 + height * 0.5,
    };
  }, []);

  useEffect(() => {
    refreshMetrics();
    if (typeof window === 'undefined') {
      return undefined;
    }

    window.addEventListener('resize', refreshMetrics, { passive: true });
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && rootRef.current) {
      observer = new ResizeObserver(() => {
        refreshMetrics();
      });
      observer.observe(rootRef.current);
    }

    return () => {
      window.removeEventListener('resize', refreshMetrics);
      observer?.disconnect();
    };
  }, [refreshMetrics]);

  useFrameBus(
    useCallback(
      (frame) => {
        const nodes = motifRefs.current;
        if (nodes.length === 0) {
          return false;
        }

        if (frame.reducedMotion) {
          for (let i = 0; i < config.motifs.length; i += 1) {
            const node = nodes[i];
            if (node) {
              node.style.transform = 'translate3d(0, 0, 0)';
            }
          }
          return false;
        }

        const viewportH = typeof window !== 'undefined' ? window.innerHeight : 900;
        const viewportCenter = frame.smoothScrollY + viewportH * 0.5;
        const { centerY, spanY } = metricsRef.current;
        const rel = clamp((viewportCenter - centerY) / Math.max(1, spanY), -1, 1);

        for (let i = 0; i < config.motifs.length; i += 1) {
          const node = nodes[i];
          const spec = config.motifs[i];
          if (!node || !spec) {
            continue;
          }
          const dy = rel * spec.parallaxPx;
          node.style.transform = `translate3d(0, ${dy.toFixed(2)}px, 0)`;
        }
        return false;
      },
      [config.motifs],
    ),
  );

  const fiducialColor =
    config.fiducialTone === 'amber'
      ? 'rgba(158, 88, 0, 0.22)'
      : 'rgba(76, 119, 149, 0.26)';

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      data-atelier-chapter={chapter}
      className={`pointer-events-none absolute inset-0 ${zIndexClass} overflow-hidden select-none`}
    >
      {/* Tier 1A: Multi-Stop Daylight Sky-Paper & Frosted-Quartz Base (#F6FAFF <-> #EEF6FD <-> #F8FAFE) */}
      <div
        className="absolute inset-0"
        style={{
          background: config.skyPaperBase,
        }}
      />

      {/* Tier 1B: Oklab Sapphire / Warm Amber Pastel Atmospheric Wash */}
      <div
        className="absolute inset-0"
        style={{
          background: config.ambientWash,
        }}
      />

      {/* Tier 2A: Negative-Space Architectural Drafting Lattice & Gallery Frame Hairlines */}
      <div
        className="atelier-margin-lattice absolute inset-0 hidden sm:block"
        style={{
          WebkitMaskImage: config.gridMask,
          maskImage: config.gridMask,
        }}
      />

      <div className="atelier-gallery-rail atelier-gallery-rail--left hidden xl:block" />
      <div className="atelier-gallery-rail atelier-gallery-rail--right hidden xl:block" />

      <span
        className="atelier-fiducial top-6 hidden xl:block"
        style={{
          left: 'max(1.5rem, calc(50% - 684px))',
          color: fiducialColor,
        }}
      />
      <span
        className="atelier-fiducial top-6 hidden xl:block"
        style={{
          right: 'max(1.5rem, calc(50% - 684px))',
          color: fiducialColor,
        }}
      />

      {/* Tier 2B: Seamless Photographic Margin & Corner Vignettes (multiply + radial mask feather) */}
      {config.motifs.map((motif, index) => {
        const radialFeather = `radial-gradient(ellipse 74% 74% at ${motif.maskAnchor}, #000000 22%, rgba(0, 0, 0, 0.80) 52%, rgba(0, 0, 0, 0.24) 76%, transparent 95%)`;
        const innerTransformParts: string[] = [];
        if (motif.flipX) {
          innerTransformParts.push('scaleX(-1)');
        }
        if (motif.rotateDeg) {
          innerTransformParts.push(`rotate(${motif.rotateDeg}deg)`);
        }
        const innerTransform =
          innerTransformParts.length > 0 ? innerTransformParts.join(' ') : undefined;

        return (
          <div
            key={motif.id}
            ref={(el) => {
              motifRefs.current[index] = el;
            }}
            data-atelier-motif={motif.id}
            className={`absolute ${motif.wrapperClass}`}
            style={{
              willChange: 'transform',
            }}
          >
            <div
              className="absolute -inset-6 rounded-full"
              style={{
                background:
                  'radial-gradient(closest-side, rgba(255, 255, 255, 0.82) 0%, rgba(248, 252, 255, 0.36) 58%, rgba(248, 252, 255, 0) 100%)',
              }}
            />

            <img
              src={motif.src}
              alt=""
              loading={motif.priority ? 'eager' : 'lazy'}
              decoding="async"
              draggable={false}
              className="relative block h-auto w-full object-contain"
              style={{
                opacity: motif.opacity,
                transform: innerTransform,
                mixBlendMode: motif.blendMode ?? 'multiply',
                WebkitMaskImage: radialFeather,
                maskImage: radialFeather,
              }}
            />
          </div>
        );
      })}
    </div>
  );
}

interface HorizonMote {
  xNorm: number;
  yNorm: number;
  radius: number;
  speedX: number;
  speedY: number;
  phase: number;
  warm: boolean;
}

const HORIZON_MOTES: readonly HorizonMote[] = Array.from({ length: 22 }, (_, i) => {
  const seedA = ((i * 73 + 19) % 100) / 100;
  const seedB = ((i * 41 + 53) % 100) / 100;
  return {
    xNorm: 0.04 + seedA * 0.92,
    yNorm: 0.28 + seedB * 0.64,
    radius: 1.3 + (i % 4) * 0.55,
    speedX: (i % 2 === 0 ? 1 : -1) * (0.004 + (i % 5) * 0.0012),
    speedY: -0.0045 - (i % 3) * 0.0018,
    phase: i * 0.85,
    warm: i % 3 === 0,
  };
});

/**
 * Tier 3 Signature Full-Width (100vw) Serene Water-Lotus Horizon Footer Dissolve.
 * Fades seamlessly upward into #F4F7FC / #EEF6FD sky-paper with zero hard border,
 * gentle water-shimmer ripples, and floating photon light motes.
 */
export function AtelierHorizonFooter() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [inView, setInView] = useState<boolean>(false);
  const sizeRef = useRef<{ w: number; h: number; dpr: number }>({
    w: 1200,
    h: 400,
    dpr: 1,
  });

  const drawFrame = useCallback((elapsed: number) => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }
    const { w, h } = sizeRef.current;
    if (w <= 0 || h <= 0) {
      return;
    }

    ctx.clearRect(0, 0, w, h);

    // Subtle concentric water-shimmer ellipses across the lower pond horizon
    const rippleCenters = [
      { cx: w * 0.24, cy: h * 0.74, scale: 1.0, phase: 0.0 },
      { cx: w * 0.54, cy: h * 0.80, scale: 1.22, phase: 2.1 },
      { cx: w * 0.80, cy: h * 0.72, scale: 0.94, phase: 4.2 },
    ];

    for (const rc of rippleCenters) {
      for (let ring = 0; ring < 3; ring += 1) {
        const cycle = ((elapsed * 0.16 + rc.phase + ring * 0.33) % 1 + 1) % 1;
        const rx = (48 + cycle * 150) * rc.scale;
        const ry = rx * 0.21;
        const alpha = Math.sin(cycle * Math.PI) * 0.16;
        ctx.beginPath();
        ctx.ellipse(rc.cx, rc.cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.strokeStyle =
          ring % 2 === 0
            ? `rgba(0, 102, 184, ${alpha.toFixed(3)})`
            : `rgba(200, 116, 10, ${(alpha * 0.78).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // Soft horizontal dawn water-reflection shimmer bands
    for (let band = 0; band < 7; band += 1) {
      const y = h * (0.52 + band * 0.068);
      const drift = Math.sin(elapsed * 0.55 + band * 1.3) * 34;
      const bandW = Math.min(w * 0.34, 320) * (0.7 + (band % 3) * 0.22);
      const xCenter =
        w * (0.18 + ((band * 0.23) % 0.68)) + drift;
      const grad = ctx.createLinearGradient(xCenter - bandW * 0.5, y, xCenter + bandW * 0.5, y);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.42)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(xCenter - bandW * 0.5, y, bandW, 1.4);
    }

    // Floating photon & water-mist light motes
    for (const mote of HORIZON_MOTES) {
      const px =
        (((mote.xNorm + elapsed * mote.speedX) % 1) + 1) % 1 * w;
      const pyRange = 0.68;
      const pyNorm =
        0.26 + ((((mote.yNorm - 0.26 + elapsed * mote.speedY) % pyRange) + pyRange) % pyRange);
      const py = pyNorm * h;
      const pulse = 0.45 + 0.55 * Math.sin(elapsed * 1.25 + mote.phase);
      const fadeTop = clamp((pyNorm - 0.24) / 0.26, 0, 1);
      const alpha = pulse * fadeTop * 0.44;

      const glow = ctx.createRadialGradient(px, py, 0, px, py, mote.radius * 4.2);
      if (mote.warm) {
        glow.addColorStop(0, `rgba(200, 116, 10, ${alpha.toFixed(3)})`);
        glow.addColorStop(0.45, `rgba(255, 244, 218, ${(alpha * 0.65).toFixed(3)})`);
        glow.addColorStop(1, 'rgba(255, 244, 218, 0)');
      } else {
        glow.addColorStop(0, `rgba(2, 132, 199, ${alpha.toFixed(3)})`);
        glow.addColorStop(0.45, `rgba(255, 255, 255, ${(alpha * 0.75).toFixed(3)})`);
        glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
      }
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px, py, mote.radius * 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }, []);

  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof window === 'undefined') {
      return undefined;
    }

    const syncCanvasSize = () => {
      const canvas = canvasRef.current;
      const host = containerRef.current;
      if (!canvas || !host) {
        return;
      }
      const rect = host.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(320, Math.round(rect.width));
      const h = Math.max(220, Math.round(rect.height));
      sizeRef.current = { w, h, dpr };
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      drawFrame(1.4);
    };

    syncCanvasSize();
    window.addEventListener('resize', syncCanvasSize, { passive: true });

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.target === node) {
              setInView(entry.isIntersecting);
            }
          }
        },
        { rootMargin: '160px 0px', threshold: 0.02 },
      );
      io.observe(node);
    } else {
      setInView(true);
    }

    return () => {
      window.removeEventListener('resize', syncCanvasSize);
      io?.disconnect();
    };
  }, [drawFrame]);

  useFrameBus(
    useCallback(
      (frame) => {
        if (!inView) {
          return false;
        }
        if (frame.reducedMotion) {
          drawFrame(1.4);
          return false;
        }
        drawFrame(frame.elapsed);
        return true;
      },
      [drawFrame, inView],
    ),
  );

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      data-atelier-horizon="footer"
      className="pointer-events-none relative -mt-12 h-[340px] w-full overflow-hidden select-none sm:-mt-16 sm:h-[390px] lg:-mt-20 lg:h-[430px]"
    >
      {/* Sky-Paper to Dawn-Pond Water Chromatic Base */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(244, 247, 252, 0) 0%, rgba(238, 247, 253, 0.56) 36%, rgba(226, 240, 251, 0.78) 74%, rgba(236, 244, 252, 0.92) 100%), radial-gradient(64% 62% at 50% 88%, rgba(255, 248, 235, 0.62) 0%, rgba(2, 132, 199, 0.08) 54%, rgba(238, 247, 253, 0) 100%)',
        }}
      />

      {/* Full-Width Serene Water & Lotus Dawn Panorama (07-footer-lotus-horizon.webp native top-42% RGBA dissolve) */}
      <img
        src={ATELIER_ASSETS.footerHorizon}
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
        className="absolute inset-0 block h-full w-full object-cover object-bottom"
        style={{
          opacity: 0.96,
          mixBlendMode: 'normal',
          WebkitMaskImage:
            'linear-gradient(180deg, transparent 0%, rgba(0, 0, 0, 0.42) 22%, rgba(0, 0, 0, 0.90) 50%, #000000 100%)',
          maskImage:
            'linear-gradient(180deg, transparent 0%, rgba(0, 0, 0, 0.42) 22%, rgba(0, 0, 0, 0.90) 50%, #000000 100%)',
        }}
      />

      {/* Live Ambient Water Shimmer & Photon Motes Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 block h-full w-full"
      />

      {/* Seamless Top-Edge Sky-Paper Dissolve (zero hard border into footer background) */}
      <div
        className="absolute inset-x-0 top-0 h-[34%]"
        style={{
          background:
            'linear-gradient(180deg, rgba(236, 243, 251, 0.96) 0%, rgba(238, 246, 253, 0.58) 46%, rgba(238, 246, 253, 0) 100%)',
        }}
      />
    </div>
  );
}
