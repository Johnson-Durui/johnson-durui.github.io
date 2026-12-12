import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import type { Locale } from '../types/site';
import { nav, profile } from './content';

export function Masthead({ locale, switchLanguage }: { locale: Locale; switchLanguage: () => void }) {
  const [raised, setRaised] = useState(false);
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);
  const zh = locale === 'zh';
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setRaised(!entry.isIntersecting));
    observer.observe(document.querySelector('#mast-edge')!);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: Event) => {
      if (event.target instanceof Node && !header.current?.contains(event.target)) setOpen(false);
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setOpen(false); menu.current?.focus(); }
    };
    const wide = matchMedia('(min-width: 901px)');
    function resize() { if (wide.matches) setOpen(false); }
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

  return <>
    <span id="mast-edge" aria-hidden="true" />
    <header ref={header} className="mast" data-raised={raised} data-open={open}>
      <div className="mast-inner">
        <a href="#quantum-stage" className="signature" aria-label={zh ? 'Johnson Du，回到首页' : 'Johnson Du, home'} onClick={() => setOpen(false)}>
          <img src="./iris.svg" alt="" width="39" height="39" />
          <span lang="en">Johnson <em>Du</em></span>
        </a>
        <nav aria-label={zh ? '主导航' : 'Main'} className="wide-nav">
          {nav.map(item => <a key={item.id} href={'#' + item.id}>{item[locale]}</a>)}
        </nav>
        <div className="head-tools">
          <button type="button" onClick={switchLanguage} className="language"
            aria-label={zh ? 'Switch to English' : '切换中文'}>
            <span className={zh ? 'current' : ''}>中</span><i>/</i><span className={!zh ? 'current' : ''}>EN</span>
          </button>
          <a className="external" href={profile} target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={17} /></a>
          <button ref={menu} type="button" className="menu-toggle" aria-expanded={open} aria-controls="mobile-menu"
            aria-label={open ? zh ? '关闭菜单' : 'Close menu' : zh ? '打开菜单' : 'Open menu'}
            onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
        </div>
      </div>
      <nav id="mobile-menu" hidden={!open} aria-label={zh ? '移动导航' : 'Mobile'}>
        {nav.map(item => <a key={item.id} href={'#' + item.id} onClick={() => setOpen(false)}>{item[locale]}</a>)}
        <a href={profile} target="_blank" rel="noreferrer" onClick={() => setOpen(false)}>GitHub <ArrowUpRight size={20} /></a>
      </nav>
    </header>
  </>;
}
