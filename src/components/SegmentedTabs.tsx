import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';

export interface SegmentedTabOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedTabsProps<T extends string> {
  ariaLabel: string;
  options: readonly SegmentedTabOption<T>[];
  value: T;
  onChange: (next: T) => void;
  role?: 'tablist' | 'radiogroup';
  className?: string;
  compact?: boolean;
}

interface IndicatorMetrics {
  left: number;
  top: number;
  width: number;
  height: number;
  ready: boolean;
}

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export function SegmentedTabs<T extends string>({
  ariaLabel,
  options,
  value,
  onChange,
  role = 'tablist',
  className = '',
  compact = false,
}: SegmentedTabsProps<T>) {
  const railRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [indicator, setIndicator] = useState<IndicatorMetrics>({
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    ready: false,
  });
  const [showRightFade, setShowRightFade] = useState<boolean>(false);

  const activeIndex = Math.max(
    0,
    options.findIndex((opt) => opt.value === value),
  );

  const syncScrollFade = useCallback(() => {
    const rail = railRef.current;
    if (!rail || compact) {
      setShowRightFade(false);
      return;
    }
    const overflows = rail.scrollWidth > rail.clientWidth + 2;
    const hasMoreRight = rail.scrollLeft + rail.clientWidth < rail.scrollWidth - 4;
    const nextFade = overflows && hasMoreRight;
    setShowRightFade((prev) => (prev === nextFade ? prev : nextFade));
  }, [compact]);

  const measureIndicator = useCallback(() => {
    const activeEl = itemRefs.current[activeIndex];
    if (!activeEl) {
      return;
    }
    const nextLeft = activeEl.offsetLeft;
    const nextTop = activeEl.offsetTop;
    const nextWidth = activeEl.offsetWidth;
    const nextHeight = activeEl.offsetHeight;
    setIndicator((prev) => {
      if (
        prev.ready &&
        Math.abs(prev.left - nextLeft) < 0.5 &&
        Math.abs(prev.top - nextTop) < 0.5 &&
        Math.abs(prev.width - nextWidth) < 0.5 &&
        Math.abs(prev.height - nextHeight) < 0.5
      ) {
        return prev;
      }
      return {
        left: nextLeft,
        top: nextTop,
        width: nextWidth,
        height: nextHeight,
        ready: nextWidth > 0 && nextHeight > 0,
      };
    });
    syncScrollFade();
  }, [activeIndex, syncScrollFade]);

  useIsomorphicLayoutEffect(() => {
    measureIndicator();
  }, [measureIndicator, options]);

  /* Keep active tab cleanly in view inside horizontal mobile rail without jolting vertical page scroll */
  useEffect(() => {
    const rail = railRef.current;
    const activeEl = itemRefs.current[activeIndex];
    if (!rail || !activeEl || compact) {
      return;
    }
    if (rail.scrollWidth <= rail.clientWidth + 2) {
      return;
    }
    const itemLeft = activeEl.offsetLeft;
    const itemRight = itemLeft + activeEl.offsetWidth + 20;
    if (itemLeft < rail.scrollLeft) {
      rail.scrollTo({ left: Math.max(0, itemLeft - 12), behavior: 'auto' });
    } else if (itemRight > rail.scrollLeft + rail.clientWidth) {
      rail.scrollTo({ left: Math.max(0, itemRight - rail.clientWidth), behavior: 'auto' });
    }
    syncScrollFade();
  }, [activeIndex, compact, syncScrollFade]);

  useEffect(() => {
    const container = containerRef.current;
    const rail = railRef.current;
    if (!container || typeof window === 'undefined') {
      return undefined;
    }

    let rafId = 0;
    const scheduleMeasure = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        measureIndicator();
      });
    };

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(scheduleMeasure);
      observer.observe(container);
      if (rail) {
        observer.observe(rail);
      }
      for (const el of itemRefs.current) {
        if (el) {
          observer.observe(el);
        }
      }
    }

    window.addEventListener('resize', scheduleMeasure, { passive: true });

    let active = true;
    const fontSet = typeof document !== 'undefined' ? document.fonts : undefined;
    fontSet?.ready.then(() => {
      if (active) {
        scheduleMeasure();
      }
    });

    return () => {
      active = false;
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      observer?.disconnect();
      window.removeEventListener('resize', scheduleMeasure);
    };
  }, [activeIndex, measureIndicator, options.length]);

  const moveSelection = useCallback(
    (nextIndex: number) => {
      if (options.length === 0) {
        return;
      }
      const wrapped = ((nextIndex % options.length) + options.length) % options.length;
      const target = options[wrapped];
      if (!target) {
        return;
      }
      itemRefs.current[wrapped]?.focus();
      if (target.value !== value) {
        onChange(target.value);
      }
    },
    [onChange, options, value],
  );

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>, index: number) => {
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        event.preventDefault();
        moveSelection(index + 1);
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        event.preventDefault();
        moveSelection(index - 1);
        break;
      case 'Home':
        event.preventDefault();
        moveSelection(0);
        break;
      case 'End':
        event.preventDefault();
        moveSelection(options.length - 1);
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (options[index] && options[index].value !== value) {
          onChange(options[index].value);
        }
        break;
      default:
        break;
    }
  };

  const itemRole = role === 'radiogroup' ? 'radio' : 'tab';
  const hasExplicitWidth = /\bw-/.test(className);

  const trackMarkup = (
    <div
      ref={containerRef}
      role={role}
      aria-label={ariaLabel}
      className={
        compact
          ? 'relative inline-flex w-max shrink-0 flex-nowrap items-center overflow-hidden rounded-lg p-1'
          : 'relative flex w-full max-w-full flex-wrap items-center gap-1.5 overflow-hidden rounded-lg p-1.5 sm:inline-flex sm:w-max sm:shrink-0 sm:flex-nowrap sm:gap-0 sm:p-1 sm:min-h-[40px]'
      }
      style={{
        backgroundColor: 'rgba(235, 240, 248, 0.90)',
        border: '1px solid var(--border-hairline)',
        boxShadow: 'inset 0 1px 2px rgba(15, 28, 58, 0.05)',
      }}
    >
      <div
        aria-hidden="true"
        className={
          compact
            ? 'pointer-events-none absolute inset-y-1 left-0 rounded-md'
            : 'pointer-events-none absolute left-0 top-0 rounded-md'
        }
        style={{
          width: `${indicator.width}px`,
          ...(compact
            ? {
                height: 'calc(100% - 8px)',
                transform: `translate3d(${indicator.left}px, 0, 0)`,
                transitionProperty: 'transform, width, opacity',
              }
            : {
                height: `${indicator.height}px`,
                transform: `translate3d(${indicator.left}px, ${indicator.top}px, 0)`,
                transitionProperty: 'transform, width, height, opacity',
              }),
          opacity: indicator.ready ? 1 : 0,
          backgroundColor: '#FFFFFF',
          border: '1px solid rgba(0, 102, 184, 0.28)',
          boxShadow:
            '0 2px 8px rgba(15, 28, 58, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.98)',
          transitionDuration: '200ms',
          transitionTimingFunction: 'var(--ease-out-quart)',
        }}
      />

      {options.map((option, index) => {
        const active = option.value === value;
        const tabIndex = index === activeIndex ? 0 : -1;

        return (
          <div
            key={option.value}
            ref={(node) => {
              itemRefs.current[index] = node;
            }}
            role={itemRole}
            tabIndex={tabIndex}
            aria-selected={itemRole === 'tab' ? active : undefined}
            aria-checked={itemRole === 'radio' ? active : undefined}
            onClick={() => {
              if (option.value !== value) {
                onChange(option.value);
              }
            }}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={`relative z-10 inline-flex cursor-pointer select-none items-center justify-center rounded-md text-center type-sm tabular-nums ${
              compact
                ? 'h-8 shrink-0 whitespace-nowrap px-2.5 py-0'
                : 'min-h-[44px] max-w-full px-3 py-2 sm:min-h-[32px] sm:shrink-0 sm:whitespace-nowrap sm:px-3.5 sm:py-1.5'
            }`}
            style={{
              color: active ? 'var(--text-primary)' : 'var(--text-muted)',
              fontWeight: active ? 600 : 500,
              transitionProperty: 'color',
              transitionDuration: 'var(--duration-fast)',
              transitionTimingFunction: 'var(--ease-out-quart)',
            }}
          >
            {option.label}
          </div>
        );
      })}
    </div>
  );

  if (compact) {
    return (
      <div className={`inline-flex max-w-full ${className}`.trim()}>
        {trackMarkup}
      </div>
    );
  }

  return (
    <div
      ref={railRef}
      onScroll={syncScrollFade}
      className={`segmented-scroll-rail max-w-full ${hasExplicitWidth ? '' : 'w-full sm:w-fit'} ${className}`.trim()}
      style={
        showRightFade
          ? undefined
          : {
              paddingRight: 0,
              WebkitMaskImage: 'none',
              maskImage: 'none',
            }
      }
    >
      {trackMarkup}
    </div>
  );
}
