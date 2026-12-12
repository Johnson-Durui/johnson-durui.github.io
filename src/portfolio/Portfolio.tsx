import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowRight, ArrowUp, ArrowUpRight, CirclePlay, CodeXml, Play, Star } from 'lucide-react';
import type { Locale } from '../types/site';
import { profile } from './content';
import { categories, featured, projects, repoUrl, type Feature } from './projects';
import { Modal } from './Modal';
import { Laboratory } from './Laboratory';
import './portfolio.css';

type Filter = keyof typeof categories;
const options = Object.keys(categories) as Filter[];

function Project({ item, locale, open, loadArt }: { item: Feature; locale: Locale; open: () => void; loadArt: boolean }) {
  const zh = locale === 'zh';
  const title = item.name[locale];
  const primary = item.media === 'companion';
  return (
    <article className={'project ' + item.media} id={item.anchor}>
      <button className="cover" type="button" onClick={open} aria-label={(zh ? '观看操作实录 · ' : 'Watch demo · ') + title}>
        {loadArt && <img src={'./media/work/' + item.media + '-art.webp'} width="1672" height="941" alt="" loading="lazy" decoding="async" />}
        <span className="art-play"><Play size={17} fill="currentColor" strokeWidth={1.2} /></span>
      </button>
      <div className="project-text">
        <div className="project-type">{item.type[locale]}{primary && <span title={zh ? '2026 年 12 月 12 日的 GitHub 星标' : 'GitHub stars on 12 December 2026'}><Star size={14} fill="currentColor" />1,000+</span>}</div>
        <h3>{title}</h3>
        <p>{item.story[locale]}</p>
        <div className="project-actions">
          <a className="enter" href={item.demo} target="_blank" rel="noreferrer">{item.action[locale]} <ArrowUpRight size={17} /></a>
          <button className="text-action" type="button" onClick={open}><CirclePlay size={18} />{zh ? '操作实录' : 'Replay'}</button>
          <a className="source" href={repoUrl(item)} aria-label={title + (zh ? ' 源码' : ' source code')} title={zh ? '查看源码' : 'Source code'} target="_blank" rel="noreferrer"><CodeXml size={18} /><span>{zh ? '源码' : 'Source'}</span></a>
        </div>
      </div>
    </article>
  );
}

function Demo({ item, locale }: { item: Feature; locale: Locale }) {
  const element = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const video = element.current!;
    let started = false;
    const markPlayed = () => { started = true; };
    const start = () => {
      if (started || video.error || document.hidden) return;
      if (video.readyState < 3) return;
      started = true;
      video.play().catch(() => { /* Native controls are available. */ });
    };
    video.addEventListener('play', markPlayed);
    // Let the dialog settle before the first frames of the short recording.
    const timer = window.setTimeout(() => {
      video.addEventListener('canplay', start);
      start();
    }, 390);
    return () => {
      clearTimeout(timer);
      video.removeEventListener('canplay', start);
      video.removeEventListener('play', markPlayed);
      video.pause();
    };
  }, []);

  return <>
    <video ref={element} src={'./media/work/' + item.media + '.mp4'} width="1280" height="720"
      poster={'./media/work/' + item.media + '.webp'} aria-label={item.shot[locale]}
      aria-describedby="demo-description" preload="auto" muted playsInline controls loop
      onError={() => setFailed(true)} />
    {failed && <p role="alert" className="demo-retry">
      {locale === 'zh' ? '实录加载失败。' : 'Could not load the clip. '}
      <button type="button" onClick={() => {
        setFailed(false);
        element.current!.load();
        element.current!.play().catch(() => {});
      }}>{locale === 'zh' ? '重新播放' : 'Try again'}</button>
    </p>}
  </>;
}

function Showroom({ locale }: { locale: Locale }) {
  const [current, setCurrent] = useState<Feature | null>(null);
  const showroom = useRef<HTMLElement>(null);
  const [loadArt, setLoadArt] = useState(false);
  useEffect(() => {
    // Native lazy loading can request all three covers on the first screen.
    // Wait until the work section enters view, before its first image does.
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setLoadArt(true);
      observer.disconnect();
    }, { rootMargin: '0px 0px -1px' });
    observer.observe(showroom.current!);
    return () => observer.disconnect();
  }, []);
  const zh = locale === 'zh';
  return (
    <section ref={showroom} className="works inset" aria-labelledby="work-heading" id="flagships">
      <div className="spread-title">
        <h2 id="work-heading">{zh ? '精选作品' : <>Selected <em>work</em></>}</h2>
        <a href="#projects">{zh ? '查看全部项目' : 'All projects'} <ArrowRight size={21} /></a>
      </div>
      <div className="work-set">
        {featured.map(item => <Project key={item.slug} item={item} loadArt={loadArt} locale={locale} open={() => setCurrent(item)} />)}
      </div>
      {current &&
        <Modal locale={locale} label={current.shot[locale]} close={() => setCurrent(null)} className="demo-view">
          <header><h3>{current.shot[locale]}</h3></header>
          <Demo item={current} locale={locale} />
          <div className="demo-info">
            <p id="demo-description">{current.transcript[locale]}</p>
            <div className="project-actions">
              <a className="enter" href={current.demo} target="_blank" rel="noreferrer">{current.action[locale]} <ArrowUpRight size={16} /></a>
              <a className="text-action" href={current.extra} target="_blank" rel="noreferrer">{current.extraAction[locale]} <ArrowUpRight size={16} /></a>
            </div>
          </div>
        </Modal>}
    </section>
  );
}

function readFilter(): Filter {
  const value = new URLSearchParams(location.search).get('topic');
  return options.find(key => key === value) ?? 'all';
}
function ProjectIndex({ locale }: { locale: Locale }) {
  const [filter, setFilter] = useState<Filter>(readFilter);
  const zh = locale === 'zh';
  const visible = projects.filter(item => filter === 'all' || item.topic === filter);
  function select(next: Filter) {
    const url = new URL(location.href);
    if (next === 'all') url.searchParams.delete('topic');
    else url.searchParams.set('topic', next);
    url.hash = 'projects';
    history.replaceState(history.state, '', url);
    setFilter(next);
  }
  useEffect(() => {
    const change = () => setFilter(readFilter());
    window.addEventListener('popstate', change);
    return () => window.removeEventListener('popstate', change);
  }, []);
  return (
    <section id="projects" className="directory inset" aria-labelledby="directory-title">
      <div className="spread-title">
        <h2 id="directory-title">{zh ? '项目索引' : <>Project <em>index</em></>}<sup aria-live="polite">{String(visible.length).padStart(2, '0')}</sup></h2>
        <div className="filters" role="group" aria-label={zh ? '筛选项目' : 'Filter projects'}>
          {options.map(topic =>
            <button key={topic} type="button" aria-pressed={topic === filter} onClick={() => select(topic)}>{categories[topic][locale]}</button>
          )}
        </div>
      </div>
      <ul className="index-list">
        {visible.map((item, i) => (
          <li key={item.slug} style={{ '--order': i } as CSSProperties}>
            <a href={repoUrl(item)} target="_blank" rel="noreferrer">
              <span className="index-name">{item.name[locale]}</span>
              <span className="index-summary">{item.description[locale]}</span>
              <span className="index-category" data-topic={item.topic}>{categories[item.topic][locale]}</span>
              <ArrowUpRight size={22} strokeWidth={1.65} />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Colophon({ locale }: { locale: Locale }) {
  const zh = locale === 'zh';
  return (
    <footer id="method" aria-labelledby="about-title" className="about inset">
      <img className="last-frame" src="./media/light/scatter.webp" width="1440" height="810" loading="lazy" decoding="async" alt="" />
      <div className="about-text">
        <h2 id="about-title">{zh ? '关于我' : <>About <em>me</em></>}</h2>
        <p>{zh ? '我是 Johnson Du。我的工作从一个个具体的问题开始。读到热平衡这一页，能不能直接动手做实验？几个 AI 一起写代码时，怎样让它们互相检查？' : 'I’m Johnson Du. My work revolves around concrete questions. What if you could run an experiment right on the page where you first read about thermal balance? How can a team of agents check each other’s code?'}</p>
        <p>{zh ? '我喜欢把这类问题做成能运行的软件。代码和实验都放在 GitHub 上，欢迎来试。' : 'I like turning these questions into software you can run. You can find my code and experiments on GitHub.'}</p>
        <a className="github-call" id="github-connect" href={profile} target="_blank" rel="noreferrer">GitHub <ArrowUpRight strokeWidth={1.45} /></a>
      </div>
      <div className="notes">
        <span>© Johnson Du</span>
        <a href="./?archive=20261207">{zh ? '旧版互动展厅' : 'Interactive archive'}</a>
        <a href="./?flow-preview=1">{zh ? '媒体工作台' : 'Media studio'}</a>
        <a href={profile + '/johnson-durui.github.io'} target="_blank" rel="noreferrer">{zh ? '本站源码' : 'Site source'}</a>
        <a className="to-top" href="#quantum-stage">{zh ? '回到顶部' : 'Back to top'} <ArrowUp size={15} /></a>
      </div>
    </footer>
  );
}

export function Portfolio({ locale, reduced }: { locale: Locale; reduced: boolean }) {
  return <>
    <Showroom locale={locale} />
    <Laboratory locale={locale} reduced={reduced} />
    <ProjectIndex locale={locale} />
    <Colophon locale={locale} />
  </>;
}
