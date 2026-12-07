import { useEffect, useState } from 'react';

/**
 * M01: Unified Frame Bus & Rate-Clamped Exponential Scroll Solver
 * Eliminates competing rAF loops, scroll-listener thrashing, and stop-state jitter.
 */
export const SCROLL_SETTLE = 9.0;
export const SCROLL_MAX_RATE = 0.45;
export const SCROLL_EPSILON = 0.0004;
export const MAX_DELTA_SECONDS = 0.05;

export function clamp(value: number, min: number, max: number): number {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

/**
 * Normalized progress inside a global or local scroll window [a, b].
 */
export function windowProgress(p: number, a: number, b: number): number {
  if (Math.abs(b - a) < 1e-7) {
    return p >= b ? 1 : 0;
  }
  return clamp((p - a) / (b - a), 0, 1);
}

/**
 * Hermite smoothstep:
 * - 1 argument: smoothstep(t) = t^2 * (3 - 2t) for t clamped to [0, 1]
 * - 3 arguments: smoothstep(edge0, edge1, x) over window [edge0, edge1]
 */
export function smoothstep(t: number): number;
export function smoothstep(edge0: number, edge1: number, x: number): number;
export function smoothstep(a: number, b?: number, x?: number): number {
  const t = b === undefined || x === undefined ? clamp(a, 0, 1) : windowProgress(x, a, b);
  return t * t * (3 - 2 * t);
}

export function easeInOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export interface FrameState {
  /** High-resolution timestamp from requestAnimationFrame (ms) */
  now: number;
  /** Accumulated active animation time (seconds) */
  elapsed: number;
  /** Clamped frame delta in seconds: min(0.05, (now - prev) / 1000) */
  dt: number;
  /** Current window.scrollY in CSS pixels (cached on scroll/resize, zero rAF reflow) */
  scrollY: number;
  /** Smoothed scroll position in CSS pixels (progress * max scroll), for local section windows */
  smoothScrollY: number;
  /** Raw normalized document scroll target in [0, 1] */
  targetProgress: number;
  /** Rate-clamped exponentially smoothed scroll progress in [0, 1] */
  progress: number;
  /** Progress velocity per second */
  velocity: number;
  /** True when prefers-reduced-motion: reduce is active */
  reducedMotion: boolean;
  /** True when progress is within SCROLL_EPSILON of targetProgress */
  settled: boolean;
}

/**
 * Return `true` to keep the rAF loop alive for continuous shaders/physics;
 * return `false` or `void` when converged at rest.
 */
export type FrameSubscriber = (state: FrameState) => boolean | void;

const REDUCED_MOTION_MEDIA = '(prefers-reduced-motion: reduce)';

class UnifiedFrameBus {
  private readonly subscribers = new Set<FrameSubscriber>();
  private rafId = 0;
  private initialized = false;
  private lastTimestamp = 0;
  private elapsedSeconds = 0;
  private maxScrollPx = 1;
  private currentScrollY = 0;
  private targetP = 0;
  private currentP = 0;
  private velocityP = 0;
  private reducedMotion = false;
  private hidden = false;
  private resizeObserver: ResizeObserver | null = null;
  private mediaQuery: MediaQueryList | null = null;

  public subscribe(subscriber: FrameSubscriber): () => void {
    this.ensureInitialized();
    this.subscribers.add(subscriber);
    this.wake();
    return () => {
      this.subscribers.delete(subscriber);
      if (this.subscribers.size === 0) {
        this.stopLoop();
      }
    };
  }

  public getSnapshot(): FrameState {
    this.ensureInitialized();
    return {
      now: typeof performance !== 'undefined' ? performance.now() : 0,
      elapsed: this.elapsedSeconds,
      dt: 0,
      scrollY: this.currentScrollY,
      smoothScrollY: this.currentP * this.maxScrollPx,
      targetProgress: this.targetP,
      progress: this.currentP,
      velocity: this.velocityP,
      reducedMotion: this.reducedMotion,
      settled: Math.abs(this.targetP - this.currentP) < SCROLL_EPSILON,
    };
  }

  public wake(): void {
    this.ensureInitialized();
    if (this.hidden || this.subscribers.size === 0 || this.rafId !== 0) {
      return;
    }
    if (typeof window !== 'undefined') {
      this.rafId = window.requestAnimationFrame(this.tick);
    }
  }

  public refreshMetrics(): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }
    const docEl = document.documentElement;
    const body = document.body;
    const scrollHeight = Math.max(
      docEl ? docEl.scrollHeight : 0,
      body ? body.scrollHeight : 0,
    );
    this.maxScrollPx = Math.max(1, scrollHeight - window.innerHeight);
    this.currentScrollY = Math.max(0, window.scrollY || window.pageYOffset || 0);
    this.targetP = clamp(this.currentScrollY / this.maxScrollPx, 0, 1);
    if (this.reducedMotion) {
      this.currentP = this.targetP;
      this.velocityP = 0;
    }
  }

  private ensureInitialized(): void {
    if (this.initialized || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }
    this.initialized = true;

    if (typeof window.matchMedia === 'function') {
      this.mediaQuery = window.matchMedia(REDUCED_MOTION_MEDIA);
      this.reducedMotion = this.mediaQuery.matches;
      this.mediaQuery.addEventListener('change', this.handleReducedMotionChange);
    }

    this.hidden = document.visibilityState === 'hidden';
    this.refreshMetrics();
    this.currentP = this.targetP;

    window.addEventListener('scroll', this.handleScroll, { passive: true });
    window.addEventListener('resize', this.handleResize, { passive: true });
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    if (typeof ResizeObserver !== 'undefined' && document.documentElement) {
      this.resizeObserver = new ResizeObserver(() => {
        this.refreshMetrics();
        this.wake();
      });
      this.resizeObserver.observe(document.documentElement);
      if (document.body) {
        this.resizeObserver.observe(document.body);
      }
    }
  }

  private readonly handleScroll = (): void => {
    if (typeof window === 'undefined') return;
    this.currentScrollY = Math.max(0, window.scrollY || window.pageYOffset || 0);
    this.targetP = clamp(this.currentScrollY / this.maxScrollPx, 0, 1);
    if (this.reducedMotion) {
      this.currentP = this.targetP;
      this.velocityP = 0;
    }
    this.wake();
  };

  private readonly handleResize = (): void => {
    this.refreshMetrics();
    this.wake();
  };

  private readonly handleReducedMotionChange = (event: MediaQueryListEvent): void => {
    this.reducedMotion = event.matches;
    if (this.reducedMotion) {
      this.currentP = this.targetP;
      this.velocityP = 0;
    }
    this.wake();
  };

  private readonly handleVisibilityChange = (): void => {
    if (typeof document === 'undefined') return;
    this.hidden = document.visibilityState === 'hidden';
    if (this.hidden) {
      // Immediate pause on background tab to prevent delta spikes and idle GPU burn
      this.stopLoop();
    } else {
      this.lastTimestamp = 0;
      this.refreshMetrics();
      this.wake();
    }
  };

  private stopLoop(): void {
    if (this.rafId !== 0 && typeof window !== 'undefined') {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    this.lastTimestamp = 0;
  }

  private readonly tick = (now: number): void => {
    this.rafId = 0;
    if (this.hidden || this.subscribers.size === 0) {
      this.lastTimestamp = 0;
      return;
    }

    const dt =
      this.lastTimestamp > 0
        ? Math.min(MAX_DELTA_SECONDS, Math.max(0, (now - this.lastTimestamp) / 1000))
        : 1 / 60;
    this.lastTimestamp = now;

    let settled = true;

    if (this.reducedMotion) {
      // M01 + M12: Direct deterministic mapping under prefers-reduced-motion
      this.currentP = this.targetP;
      this.velocityP = 0;
      settled = true;
    } else {
      this.elapsedSeconds += dt;
      const rawDelta = (this.targetP - this.currentP) * (1 - Math.exp(-SCROLL_SETTLE * dt));
      const maxStep = SCROLL_MAX_RATE * dt;
      const delta = clamp(rawDelta, -maxStep, maxStep);
      const candidate = this.currentP + delta;

      if (Math.abs(this.targetP - candidate) < SCROLL_EPSILON) {
        this.currentP = this.targetP;
        this.velocityP = 0;
        settled = true;
      } else {
        this.currentP = candidate;
        this.velocityP = dt > 1e-6 ? delta / dt : 0;
        settled = false;
      }
    }

    const frameState: FrameState = {
      now,
      elapsed: this.elapsedSeconds,
      dt,
      scrollY: this.currentScrollY,
      smoothScrollY: this.currentP * this.maxScrollPx,
      targetProgress: this.targetP,
      progress: this.currentP,
      velocity: this.velocityP,
      reducedMotion: this.reducedMotion,
      settled,
    };

    let keepAlive = false;
    this.subscribers.forEach((subscriber) => {
      const wantsNextFrame = subscriber(frameState);
      if (wantsNextFrame === true && !this.reducedMotion) {
        keepAlive = true;
      }
    });

    if (!settled || keepAlive) {
      this.rafId = window.requestAnimationFrame(this.tick);
    } else {
      this.lastTimestamp = 0;
    }
  };
}

export const frameBus = new UnifiedFrameBus();

/**
 * React hook subscribing a callback to the singleton FrameBus.
 */
export function useFrameBus(subscriber: FrameSubscriber): void {
  useEffect(() => {
    return frameBus.subscribe(subscriber);
  }, [subscriber]);
}

/**
 * React hook returning smoothed normalized scroll progress in [0, 1].
 */
export function useScrollProgress(): number {
  const [progress, setProgress] = useState<number>(() => frameBus.getSnapshot().progress);

  useEffect(() => {
    let lastReported = frameBus.getSnapshot().progress;
    setProgress(lastReported);
    return frameBus.subscribe((frame) => {
      if (Math.abs(frame.progress - lastReported) >= SCROLL_EPSILON || frame.settled) {
        if (lastReported !== frame.progress) {
          lastReported = frame.progress;
          setProgress(frame.progress);
        }
      }
      return false;
    });
  }, []);

  return progress;
}

/**
 * M12: Idempotent WAAPI Entrance Gate Retirement Helper (`finishEntrance()`).
 * Ensures zero animations linger after initial load (~1.1s, hard 2400ms failsafe)
 * and skips immediately when prefers-reduced-motion is active.
 */
export function runEntranceSequence(
  createAnimations: () => Animation[],
  failsafeMs = 2400,
): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => undefined;
  }

  const root = document.documentElement;
  const canAnimate =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: no-preference)').matches &&
    typeof Element !== 'undefined' &&
    'animate' in Element.prototype;

  if (!canAnimate) {
    root.removeAttribute('data-entrance');
    return () => undefined;
  }

  root.setAttribute('data-entrance', 'running');
  let finished = false;
  let animations: Animation[] = [];

  const finishEntrance = () => {
    if (finished) return;
    finished = true;
    root.removeAttribute('data-entrance');
    for (const anim of animations) {
      try {
        anim.cancel();
      } catch {
        // Ignore already-retired animations
      }
    }
    animations = [];
  };

  try {
    animations = createAnimations();
  } catch {
    finishEntrance();
    return finishEntrance;
  }

  const timerId = window.setTimeout(finishEntrance, failsafeMs);

  if (animations.length === 0) {
    window.clearTimeout(timerId);
    finishEntrance();
    return finishEntrance;
  }

  void Promise.allSettled(animations.map((anim) => anim.finished)).then(() => {
    window.clearTimeout(timerId);
    finishEntrance();
  });

  return () => {
    window.clearTimeout(timerId);
    finishEntrance();
  };
}
