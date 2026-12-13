import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import type { Locale } from '../types/site';
import { nav, profile } from './content';

export function Masthead({ locale, switchLanguage }: { locale: Locale; switchLanguage: () => void }) {
  const [raised, setRaised] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string>('');
  const menu = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);
  const zh = locale === 'zh';

  useEffect(() => {
    const edge = document.querySelector('#mast-edge');
    if (!edge) return;
    const observer = new IntersectionObserver(([entry]) => setRaised(!entry.isIntersecting));
    observer.observe(edge);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const elements = nav
      .map(item => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null);
    if (!elements.length) return;
    const ratios = new Map<string, number>();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        ratios.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
      }
      let best = '';
      let max = 0;
      for (const item of nav) {
        const score = ratios.get(item.id) ?? 0;
        if (score > max) {
          max = score;
          best = item.id;
        }
      }
      if (best) setActive(best);
      else if (window.scrollY < window.innerHeight * 0.45) setActive('');
    }, { rootMargin: '-20% 0px -45% 0px', threshold: [0, 0.15, 0.35, 0.6] });

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      header.current?.style.setProperty('--scroll-progress', ratio.toFixed(4));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: Event) => {
      if (event.target instanceof Node && !header.current?.contains(event.target)) setOpen(false);
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        menu.current?.focus();
      }
    };
    const wide = matchMedia('(min-width: 901px)');
    function resize() {
      if (wide.matches) setOpen(false);
    }
    wide.addEventListener('change', resize);
    document.addEventListener('keydown', key);
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    return () => {
      wide.removeEventListener('change', resize);
      document.removeEventListener('keydown', key);
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
    };
  }, [open]);

  return (
    <>
      <span id="mast-edge" aria-hidden="true" />
      <header ref={header} className="mast" data-raised={raised} data-open={open}>
        <div className="mast-inner">
          <a
            href="#quantum-stage"
            className="signature"
            aria-label={zh ? 'Johnson Du，回到首页' : 'Johnson Du, home'}
            onClick={() => setOpen(false)}
          >
            <img src="./iris.svg" alt="" width="36" height="36" />
            <span lang="en">Johnson <em>Du</em></span>
          </a>
          <nav aria-label={zh ? '主导航' : 'Main'} className="wide-nav">
            {nav.map(item => (
              <a
                key={item.id}
                href={'#' + item.id}
                aria-current={active === item.id ? 'location' : undefined}
              >
                {item[locale]}
              </a>
            ))}
          </nav>
          <div className="head-tools">
            <button
              type="button"
              onClick={switchLanguage}
              className="language"
              aria-label={zh ? 'Switch to English' : '切换中文'}
            >
              <span className={zh ? 'current' : ''}>中</span>
              <span className={!zh ? 'current' : ''}>EN</span>
            </button>
            <a className="external" href={profile} target="_blank" rel="noreferrer">
              GitHub <ArrowUpRight size={16} />
            </a>
            <button
              ref={menu}
              type="button"
              className="menu-toggle"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? (zh ? '关闭菜单' : 'Close menu') : (zh ? '打开菜单' : 'Open menu')}
              onClick={() => setOpen(!open)}
            >
              {open ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
        <nav id="mobile-menu" hidden={!open} aria-label={zh ? '移动导航' : 'Mobile'}>
          {nav.map(item => (
            <a
              key={item.id}
              href={'#' + item.id}
              aria-current={active === item.id ? 'location' : undefined}
              onClick={() => setOpen(false)}
            >
              {item[locale]}
            </a>
          ))}
          <a href={profile} target="_blank" rel="noreferrer" onClick={() => setOpen(false)}>
            GitHub <ArrowUpRight size={18} />
          </a>
        </nav>
        <div className="mast-progress" aria-hidden="true" />
      </header>
    </>
  );
}
