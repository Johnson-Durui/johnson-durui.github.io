import { useEffect, useState } from 'react';
import { Masthead } from './portfolio/Masthead';
import { Opening } from './portfolio/Opening';
import { filmTitle, initialLocale, is4kQuality, summary } from './portfolio/content';
import { Portfolio } from './portfolio/Portfolio';
import { useReducedMotion } from './engine/useReducedMotion';
import Screening from './portfolio/Screening';

export function App() {
  const [locale, setLocale] = useState(initialLocale);
  const reduced = useReducedMotion();
  const [screening, setScreening] = useState<'watch' | 'link' | null>(() =>
    new URLSearchParams(location.search).get('film') === '1' ? 'link' : null);

  function closeScreening() {
    if (screening === 'link') {
      const url = new URL(location.href);
      url.searchParams.delete('film');
      if (is4kQuality(url.searchParams.get('quality'))) url.searchParams.delete('quality');
      history.replaceState(history.state, '', url);
    }
    setScreening(null);
  }

  useEffect(() => {
    document.documentElement.lang = locale === 'zh' ? 'zh-CN' : 'en';
    document.title = screening ? filmTitle[locale] + ' · Johnson Du' : locale === 'zh'
      ? 'Johnson Du · 瞬息之间'
      : 'Johnson Du · In an Instant';
    document.querySelector('meta[name="description"]')?.setAttribute('content', summary[locale]);
  }, [locale, screening]);

  function switchLanguage() {
    const sections = document.querySelectorAll('.opening,.works,.project,.laboratory,.directory,.index-list li,.about');
    const current = [...sections].reverse().find(el => {
      const rect = el.getBoundingClientRect();
      const line = Math.min(170, innerHeight * .25);
      return rect.top <= line && rect.bottom > line;
    });
    const offset = current?.getBoundingClientRect().top;
    const next = locale === 'zh' ? 'en' : 'zh';
    setLocale(next);
    if (current && offset !== undefined) {
      requestAnimationFrame(() => {
        window.scrollBy({ top: current.getBoundingClientRect().top - offset, behavior: 'instant' });
      });
    }
    try { localStorage.setItem('jd.language', next); } catch { /* Private browsing */ }
    const url = new URL(location.href);
    if (url.searchParams.has('lang')) {
      url.searchParams.set('lang', next);
      history.replaceState({}, '', url);
    }
  }

  return (
    <div className="folio" lang={locale === 'zh' ? 'zh-CN' : 'en'}>
      <a className="skip" href="#flagships">{locale === 'zh' ? '跳到作品' : 'Skip to projects'}</a>
      <Masthead locale={locale} switchLanguage={switchLanguage} />
      <main>
        <Opening locale={locale} reduced={reduced} screening={!!screening} watch={() => setScreening('watch')} />
        <Portfolio locale={locale} reduced={reduced} watch={() => setScreening('watch')} />
      </main>
      {screening &&
        <Screening locale={locale} direct={screening === 'link'} close={closeScreening} />}
    </div>
  );
}
