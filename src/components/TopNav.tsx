import { useEffect, useState } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { NAVIGATION_ITEMS, PROFILE_METADATA } from '../data/siteData';
import type { Locale } from '../types/site';
import { SegmentedTabs } from './SegmentedTabs';

export interface TopNavProps {
  locale: Locale;
  onLocaleChange: (next: Locale) => void;
}

const TRACKED_SECTION_IDS: readonly string[] = [
  'quantum-stage',
  ...NAVIGATION_ITEMS.map((item) => item.id),
];

const LOCALE_OPTIONS = [
  { value: 'zh' as const, label: '中文' },
  { value: 'en' as const, label: 'EN' },
] as const;

export function TopNav({ locale, onLocaleChange }: TopNavProps) {
  const [scrolled, setScrolled] = useState<boolean>(false);
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [activeSectionId, setActiveSectionId] = useState<string>('quantum-stage');

  useEffect(() => {
    let rafId = 0;

    const resolveActiveSection = () => {
      rafId = 0;
      const scrollY = window.scrollY;
      const nextScrolled = scrollY > 24;
      setScrolled((prev) => (prev === nextScrolled ? prev : nextScrolled));

      if (scrollY < 96) {
        setActiveSectionId((prev) => (prev === 'quantum-stage' ? prev : 'quantum-stage'));
        return;
      }

      const measured: Array<{ id: string; topDoc: number; rectTop: number }> = [];
      for (const id of TRACKED_SECTION_IDS) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        measured.push({
          id,
          topDoc: rect.top + scrollY,
          rectTop: rect.top,
        });
      }

      if (measured.length === 0) {
        return;
      }

      measured.sort((a, b) => a.topDoc - b.topDoc);

      const nearBottom =
        scrollY + window.innerHeight >= document.documentElement.scrollHeight - 40;
      if (nearBottom) {
        const lastId = measured[measured.length - 1].id;
        setActiveSectionId((prev) => (prev === lastId ? prev : lastId));
        return;
      }

      const triggerLine = 132;
      let currentId = measured[0].id;
      for (const entry of measured) {
        if (entry.rectTop <= triggerLine) {
          currentId = entry.id;
        }
      }

      setActiveSectionId((prev) => (prev === currentId ? prev : currentId));
    };

    const scheduleSync = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(resolveActiveSection);
      }
    };

    const syncFromHash = () => {
      const hashId = window.location.hash.replace(/^#/, '');
      if (hashId && TRACKED_SECTION_IDS.includes(hashId)) {
        setActiveSectionId(hashId);
      } else {
        scheduleSync();
      }
    };

    resolveActiveSection();
    syncFromHash();

    window.addEventListener('scroll', scheduleSync, { passive: true });
    window.addEventListener('resize', scheduleSync, { passive: true });
    window.addEventListener('hashchange', syncFromHash);
    return () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('scroll', scheduleSync);
      window.removeEventListener('resize', scheduleSync);
      window.removeEventListener('hashchange', syncFromHash);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };

    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    };
  }, [menuOpen]);

  const showElevatedBar = scrolled || menuOpen;

  return (
    <>
      <header
        className="fixed inset-x-0 top-0 z-50"
        style={{
          backgroundColor: showElevatedBar ? 'var(--surface-header-scrolled)' : 'transparent',
          borderBottom: showElevatedBar
            ? '1px solid var(--line-subtle)'
            : '1px solid transparent',
          boxShadow: showElevatedBar ? '0 8px 28px rgba(15, 28, 58, 0.06)' : 'none',
          backdropFilter: showElevatedBar ? 'blur(16px) saturate(1.12)' : 'none',
          WebkitBackdropFilter: showElevatedBar ? 'blur(16px) saturate(1.12)' : 'none',
          transitionProperty: 'background-color, border-color, box-shadow',
          transitionDuration: '180ms',
          transitionTimingFunction: 'var(--ease-out-quart)',
        }}
      >
        <div className="mx-auto flex h-[60px] max-w-[1320px] items-center justify-between gap-4 px-5 lg:h-[68px] lg:px-10">
          <a
            href="#quantum-stage"
            onClick={() => {
              setActiveSectionId('quantum-stage');
              setMenuOpen(false);
            }}
            className="inline-flex shrink-0 items-center whitespace-nowrap no-underline"
            style={{
              fontFamily: 'var(--font-family-display)',
              fontSize: '1.25rem',
              fontWeight: 700,
              lineHeight: 1.15,
              letterSpacing: '-0.03em',
              color: 'var(--text-primary)',
              transitionProperty: 'color',
              transitionDuration: 'var(--duration-fast)',
              transitionTimingFunction: 'var(--ease-out-quart)',
            }}
          >
            <span className="text-[1.125rem] lg:text-[1.25rem]">
              {PROFILE_METADATA.handle}
            </span>
          </a>

          <nav
            aria-label={locale === 'zh' ? '主导航' : 'Primary navigation'}
            className="hidden items-center gap-5 lg:flex xl:gap-7"
          >
            {NAVIGATION_ITEMS.map((item) => {
              const isActive = activeSectionId === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  aria-current={isActive ? 'location' : undefined}
                  onClick={() => setActiveSectionId(item.id)}
                  className="relative type-sm whitespace-nowrap py-1.5 no-underline hover:!text-[var(--text-primary)]"
                  style={{
                    color: isActive ? 'var(--text-primary)' : 'var(--text-muted)',
                    fontWeight: isActive ? 600 : 500,
                    transitionProperty: 'color',
                    transitionDuration: 'var(--duration-fast)',
                    transitionTimingFunction: 'var(--ease-out-quart)',
                  }}
                >
                  <span>{item.label[locale]}</span>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-center rounded-full"
                    style={{
                      backgroundColor:
                        item.id === 'flagships' ? 'var(--accent-gold)' : 'var(--accent-cyan)',
                      opacity: isActive ? 1 : 0,
                      transform: isActive ? 'scaleX(1)' : 'scaleX(0)',
                      transitionProperty: 'transform, opacity',
                      transitionDuration: '180ms',
                      transitionTimingFunction: 'var(--ease-out-quart)',
                    }}
                  />
                </a>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-3 lg:gap-4">
            <SegmentedTabs
              role="radiogroup"
              ariaLabel={locale === 'zh' ? '切换界面语言' : 'Language'}
              options={LOCALE_OPTIONS}
              value={locale}
              onChange={onLocaleChange}
              compact
            />

            <a
              href={PROFILE_METADATA.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="type-sm hidden items-center gap-1 whitespace-nowrap py-1.5 no-underline hover:!text-[var(--accent-cyan)] lg:inline-flex"
              style={{
                color: 'var(--text-primary)',
                fontWeight: 500,
                transitionProperty: 'color',
                transitionDuration: 'var(--duration-fast)',
                transitionTimingFunction: 'var(--ease-out-quart)',
              }}
            >
              <span className="xl:hidden">@{PROFILE_METADATA.handle}</span>
              <span className="hidden xl:inline">github.com/{PROFILE_METADATA.handle}</span>
              <ArrowUpRight size={15} strokeWidth={2} aria-hidden="true" />
            </a>

            <button
              type="button"
              aria-expanded={menuOpen}
              aria-controls="mobile-cryo-nav-sheet"
              aria-label={
                menuOpen
                  ? locale === 'zh'
                    ? '关闭导航菜单'
                    : 'Close navigation menu'
                  : locale === 'zh'
                    ? '打开导航菜单'
                    : 'Open navigation menu'
              }
              onClick={() => setMenuOpen((prev) => !prev)}
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg lg:hidden"
              style={{
                backgroundColor: menuOpen
                  ? 'rgba(0, 102, 184, 0.10)'
                  : 'rgba(255, 255, 255, 0.86)',
                border: menuOpen
                  ? '1px solid var(--border-coherent)'
                  : '1px solid var(--border-hairline)',
                boxShadow: '0 2px 8px rgba(15, 28, 58, 0.05)',
                color: menuOpen ? 'var(--accent-cyan)' : 'var(--text-primary)',
                transitionProperty: 'background-color, border-color, color, box-shadow',
                transitionDuration: 'var(--duration-fast)',
                transitionTimingFunction: 'var(--ease-out-quart)',
              }}
            >
              {menuOpen ? (
                <X size={20} strokeWidth={2} aria-hidden="true" />
              ) : (
                <Menu size={20} strokeWidth={2} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile backdrop overlay (no backdrop-filter on backdrop itself; safe opacity transition) */}
      <div
        aria-hidden="true"
        onClick={() => setMenuOpen(false)}
        className="fixed inset-0 z-40 lg:hidden"
        style={{
          backgroundColor: 'rgba(11, 19, 36, 0.22)',
          opacity: menuOpen ? 1 : 0,
          pointerEvents: menuOpen ? 'auto' : 'none',
          transitionProperty: 'opacity',
          transitionDuration: '200ms',
          transitionTimingFunction: 'var(--ease-out-quart)',
        }}
      />

      {/* M07 Two-Primitive Glass Rule:
          Primitive 1 (Glass surface with backdrop-filter) animates clip-path ONLY (never opacity/transform).
          Primitive 2 (Inner non-glass content) animates opacity + translate independently. */}
      <div
        id="mobile-cryo-nav-sheet"
        aria-hidden={!menuOpen}
        className="cryo-glass fixed inset-x-0 top-[60px] z-40 rounded-b-2xl lg:hidden"
        style={{
          position: 'fixed',
          background:
            'linear-gradient(180deg, rgba(255, 255, 255, 0.98) 0%, rgba(244, 247, 252, 0.96) 100%)',
          backdropFilter: 'blur(20px) saturate(1.12)',
          WebkitBackdropFilter: 'blur(20px) saturate(1.12)',
          borderBottom: '1px solid rgba(11, 19, 36, 0.12)',
          boxShadow: '0 22px 48px rgba(15, 28, 58, 0.12)',
          clipPath: menuOpen
            ? 'inset(0% 0% 0% 0% round 0 0 16px 16px)'
            : 'inset(0% 0% 100% 0% round 0 0 16px 16px)',
          pointerEvents: menuOpen ? 'auto' : 'none',
          visibility: menuOpen ? 'visible' : 'hidden',
          transitionProperty: 'clip-path, visibility',
          transitionDuration: '240ms',
          transitionTimingFunction: 'var(--ease-out-quart)',
        }}
      >
        <div
          className="mx-auto max-w-[1320px] px-5 py-4"
          style={{
            opacity: menuOpen ? 1 : 0,
            transform: menuOpen ? 'translate3d(0, 0, 0)' : 'translate3d(0, -10px, 0)',
            transitionProperty: 'opacity, transform',
            transitionDuration: '200ms',
            transitionTimingFunction: 'var(--ease-out-quart)',
          }}
        >
          <nav
            aria-label={locale === 'zh' ? '移动端主导航' : 'Mobile primary navigation'}
            className="flex flex-col divide-y divide-[rgba(11,19,36,0.08)]"
          >
            {NAVIGATION_ITEMS.map((item) => {
              const isActive = activeSectionId === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  aria-current={isActive ? 'location' : undefined}
                  tabIndex={menuOpen ? 0 : -1}
                  onClick={() => {
                    setActiveSectionId(item.id);
                    setMenuOpen(false);
                  }}
                  className="flex min-h-[48px] items-center justify-between py-2.5 type-body no-underline"
                  style={{
                    color: isActive
                      ? item.id === 'flagships'
                        ? 'var(--accent-gold)'
                        : 'var(--accent-cyan)'
                      : 'var(--text-primary)',
                    fontWeight: isActive ? 600 : 500,
                    transitionProperty: 'color',
                    transitionDuration: 'var(--duration-fast)',
                    transitionTimingFunction: 'var(--ease-out-quart)',
                  }}
                >
                  <span>{item.label[locale]}</span>
                  <span
                    className="type-sm tabular-nums"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {item.href}
                  </span>
                </a>
              );
            })}
          </nav>

          <div
            className="mt-3 pt-3"
            style={{ borderTop: '1px solid rgba(11, 19, 36, 0.10)' }}
          >
            <a
              href={PROFILE_METADATA.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              tabIndex={menuOpen ? 0 : -1}
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[46px] items-center justify-between rounded-lg px-3.5 py-2 type-sm no-underline"
              style={{
                backgroundColor: 'rgba(0, 102, 184, 0.08)',
                border: '1px solid rgba(0, 102, 184, 0.24)',
                color: 'var(--accent-cyan)',
                fontWeight: 600,
                transitionProperty: 'background-color, border-color, color',
                transitionDuration: 'var(--duration-fast)',
                transitionTimingFunction: 'var(--ease-out-quart)',
              }}
            >
              <span>github.com/{PROFILE_METADATA.handle}</span>
              <ArrowUpRight size={16} strokeWidth={2} aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </>
  );
}
