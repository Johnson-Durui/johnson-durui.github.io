import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowRight, ArrowUp, ArrowUpRight, CirclePlay, CodeXml, Film, Play, Star } from 'lucide-react';
import type { Locale } from '../types/site';
import { filmTitle, profile, viewingConditions } from './content';
import github from './github.json';
import { categories, featured, projects, repoUrl, type Feature } from './projects';
import { Modal } from './Modal';
import { Laboratory } from './Laboratory';
import './portfolio.css';

type Filter = keyof typeof categories;
const options = Object.keys(categories) as Filter[];

// Stars, forks and last pushes come from a verified build-time snapshot.
const stats = github.repos as Record<string, { stars: number; forks: number; pushed: string }>;
const count = (value: number) => value.toLocaleString('en-US');

const totals = Object.values(stats).reduce(
  (acc, item) => ({ stars: acc.stars + item.stars, forks: acc.forks + item.forks }),
  { stars: 0, forks: 0 },
);

function ScreenPreview({ item, loadArt, still, open, zh }: {
  item: Feature; loadArt: boolean; still: boolean; open: () => void; zh: boolean;
}) {
  const screen = useRef<HTMLVideoElement>(null);
  const title = item.name[zh ? 'zh' : 'en'];

  useEffect(() => {
    const video = screen.current;
    if (!video || still) return;
    // The recording runs only while most of it is on screen.
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) video.play().catch(() => { /* The poster stays. */ });
      else video.pause();
    }, { threshold: 0.55 });
    observer.observe(video);
    return () => {
      observer.disconnect();
      video.pause();
    };
  }, [loadArt, still]);

  const isCompanion = item.media === 'companion';
  return (
    <button
      className="cover"
      type="button"
      onClick={open}
      aria-label={(zh ? '观看操作实录与架构 · ' : 'Watch demo & architecture · ') + title}
    >
      {loadArt && <>
        {!isCompanion && (
          <img
            src={'./media/work/' + item.media + '-art.webp'}
            width="1672"
            height="941"
            alt=""
            loading="lazy"
            decoding="async"
          />
        )}
        <span className="screen">
          <span className="screen-bar">
            <i /><i /><i />
            <b>{item.demo.replace('https://', '').replace(/\/$/, '')}</b>
          </span>
          <video
            ref={screen}
            src={'./media/work/' + item.media + '.mp4'}
            poster={'./media/work/' + item.media + '.webp'}
            width="1280"
            height="720"
            muted
            playsInline
            loop
            preload="none"
            disablePictureInPicture
            tabIndex={-1}
            aria-hidden="true"
          />
        </span>
      </>}
      <span className="art-play" aria-hidden="true">
        <Play size={16} fill="currentColor" strokeWidth={1.4} />
      </span>
    </button>
  );
}

function Project({ item, locale, open, loadArt, still, reverse }: {
  item: Feature; locale: Locale; open: () => void; loadArt: boolean; still: boolean; reverse?: boolean;
}) {
  const zh = locale === 'zh';
  const title = item.name[locale];
  const { stars, forks } = stats[item.slug];
  const isCompanion = item.media === 'companion';

  if (isCompanion) {
    return (
      <article className="project companion" id={item.anchor}>
        <div className="companion-stage">
          {loadArt && (
            <img
              className="companion-art"
              src="./media/work/companion-art.webp"
              width="1672"
              height="941"
              alt=""
              loading="lazy"
              decoding="async"
            />
          )}
          <div className="companion-scrim" aria-hidden="true" />
          <div className="project-text companion-intro">
            <h3>{title}</h3>
            <p className="project-meta">
              <span>{item.type[locale]}</span>
              {stars >= 1 && (
                <span className="meta-stars" title={(zh ? 'GitHub 星标，统计于 ' : 'GitHub stars as of ') + github.fetched}>
                  <Star size={14} fill="currentColor" />
                  {count(stars)}
                </span>
              )}
              {forks >= 1 && <span>{count(forks)} {zh ? '分支' : 'forks'}</span>}
            </p>
            <p>{item.story[locale]}</p>
            <div className="project-actions">
              <a className="enter" href={item.demo} target="_blank" rel="noreferrer">
                {item.action[locale]} <ArrowUpRight size={16} />
              </a>
              <a className="text-action" href={item.extra} target="_blank" rel="noreferrer">
                <Film size={16} />
                {item.extraAction[locale]}
              </a>
              <a className="source" href={repoUrl(item)} target="_blank" rel="noreferrer">
                <CodeXml size={16} />
                <span>{zh ? '源码' : 'Source'}</span>
              </a>
            </div>
          </div>
        </div>

        <div className="companion-deck">
          <div className="companion-screen-slot">
            <ScreenPreview item={item} loadArt={loadArt} still={still} open={open} zh={zh} />
          </div>
          <div className="companion-brief">
            {item.highlights.slice(0, 2).map(point => (
              <div key={point.title.en} className="brief-item">
                <h4>{point.title[locale]}</h4>
                <p>{point.detail[locale]}</p>
              </div>
            ))}
            <div className="brief-links">
              <button className="text-action" type="button" onClick={open}>
                <CirclePlay size={16} />
                {zh ? '查看操作实录与架构' : 'Replay & architecture'}
              </button>
              <a className="text-action" href={item.extra} target="_blank" rel="noreferrer">
                {zh ? '前往双语影院与光学实验' : 'Open film & optics lab'} <ArrowUpRight size={15} />
              </a>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className={'project spread ' + item.media + (reverse ? ' reverse' : '')} id={item.anchor}>
      <div className="spread-media">
        <ScreenPreview item={item} loadArt={loadArt} still={still} open={open} zh={zh} />
      </div>
      <div className="project-text">
        <h3>{title}</h3>
        <p className="project-meta">
          <span>{item.type[locale]}</span>
          {stars >= 1 && (
            <span className="meta-stars" title={(zh ? 'GitHub 星标，统计于 ' : 'GitHub stars as of ') + github.fetched}>
              <Star size={14} fill="currentColor" />
              {count(stars)}
            </span>
          )}
          {forks >= 1 && <span>{count(forks)} {zh ? '分支' : 'forks'}</span>}
        </p>
        <p>{item.story[locale]}</p>
        <ul className="project-points">
          {item.highlights.map(point => (
            <li key={point.title.en}>{point.title[locale]}</li>
          ))}
        </ul>
        <div className="project-actions">
          <a className="enter" href={item.demo} target="_blank" rel="noreferrer">
            {item.action[locale]} <ArrowUpRight size={16} />
          </a>
          <button className="text-action" type="button" onClick={open}>
            <CirclePlay size={16} />
            {zh ? '实录与架构' : 'Replay'}
          </button>
          <a className="source" href={repoUrl(item)} target="_blank" rel="noreferrer">
            <CodeXml size={16} />
            <span>{zh ? '源码' : 'Source'}</span>
          </a>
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
    const timer = window.setTimeout(() => {
      video.addEventListener('canplay', start);
      start();
    }, 360);
    return () => {
      clearTimeout(timer);
      video.removeEventListener('canplay', start);
      video.removeEventListener('play', markPlayed);
      video.pause();
    };
  }, []);

  return (
    <>
      <video
        ref={element}
        src={'./media/work/' + item.media + '.mp4'}
        width="1280"
        height="720"
        poster={'./media/work/' + item.media + '.webp'}
        aria-label={item.shot[locale]}
        aria-describedby="demo-description"
        preload="auto"
        muted
        playsInline
        controls
        loop
        onError={() => setFailed(true)}
      />
      {failed && (
        <p role="alert" className="demo-retry">
          {locale === 'zh' ? '实录加载失败。' : 'Could not load the clip. '}
          <button
            type="button"
            onClick={() => {
              setFailed(false);
              element.current!.load();
              element.current!.play().catch(() => {});
            }}
          >
            {locale === 'zh' ? '重新播放' : 'Try again'}
          </button>
        </p>
      )}
    </>
  );
}

function Showroom({ locale, reduced }: { locale: Locale; reduced: boolean }) {
  const [current, setCurrent] = useState<Feature | null>(null);
  const showroom = useRef<HTMLElement>(null);
  const [loadArt, setLoadArt] = useState(false);

  useEffect(() => {
    // Wait until the work section approaches view so opening bandwidth belongs to the film.
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setLoadArt(true);
      observer.disconnect();
    }, { rootMargin: '0px 0px -1px' });
    observer.observe(showroom.current!);
    return () => observer.disconnect();
  }, []);

  const zh = locale === 'zh';
  const still = reduced || !!viewingConditions().conserve;

  return (
    <section ref={showroom} className="works inset" aria-labelledby="work-heading" id="flagships">
      <div className="spread-title">
        <h2 id="work-heading">{zh ? '精选作品' : 'Selected work'}</h2>
        <a href="#projects">
          {zh ? '浏览全部 9 个开源项目' : 'Browse all 9 projects'} <ArrowRight size={18} />
        </a>
      </div>
      <div className="work-set">
        {featured.map((item, idx) => (
          <Project
            key={item.slug}
            item={item}
            loadArt={loadArt}
            still={still}
            locale={locale}
            reverse={idx === 2}
            open={() => setCurrent(item)}
          />
        ))}
      </div>
      {current && (
        <Modal locale={locale} label={current.shot[locale]} close={() => setCurrent(null)} className="demo-view">
          <header>
            <div className="demo-header-text">
              <h3>{current.name[locale]} · {current.shot[locale]}</h3>
              <span className="demo-stack">{current.stack}</span>
            </div>
          </header>
          <Demo item={current} locale={locale} />
          <div className="demo-info">
            <p id="demo-description">{current.transcript[locale]}</p>
            <div className="demo-highlights">
              {current.highlights.map(point => (
                <div key={point.title.en} className="demo-highlight">
                  <h4>{point.title[locale]}</h4>
                  <p>{point.detail[locale]}</p>
                </div>
              ))}
            </div>
            <div className="project-actions">
              <a className="enter" href={current.demo} target="_blank" rel="noreferrer">
                {current.action[locale]} <ArrowUpRight size={16} />
              </a>
              <a className="text-action" href={current.extra} target="_blank" rel="noreferrer">
                {current.extraAction[locale]} <ArrowUpRight size={16} />
              </a>
              <a className="source" href={repoUrl(current)} target="_blank" rel="noreferrer">
                <CodeXml size={16} />
                <span>{zh ? '查看源码' : 'Source code'}</span>
              </a>
            </div>
          </div>
        </Modal>
      )}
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

  function countFor(topic: Filter) {
    return topic === 'all' ? projects.length : projects.filter(item => item.topic === topic).length;
  }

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
      <div className="spread-title directory-head">
        <div className="directory-heading-group">
          <h2 id="directory-title">{zh ? '项目索引' : 'Project index'}</h2>
          <p className="directory-totals" aria-live="polite">
            {zh
              ? `当前显示 ${visible.length} / ${projects.length} 个公开仓库 · 共 ${count(totals.stars)} 星标 · ${count(totals.forks)} 分支 · 同步于 ${github.fetched}`
              : `Showing ${visible.length} of ${projects.length} public repositories · ${count(totals.stars)} stars · ${count(totals.forks)} forks · synced ${github.fetched}`}
          </p>
        </div>
        <div className="segmented-track filters" role="tablist" aria-label={zh ? '筛选项目' : 'Filter projects'}>
          {options.map(topic => (
            <button
              key={topic}
              type="button"
              role="tab"
              aria-selected={topic === filter}
              onClick={() => select(topic)}
            >
              <span>{categories[topic][locale]}</span>
              <span className="tab-count">{countFor(topic)}</span>
            </button>
          ))}
        </div>
      </div>
      <ul className="index-list">
        {visible.map((item, i) => {
          const repo = stats[item.slug];
          return (
            <li key={item.slug} style={{ '--order': i } as CSSProperties}>
              <a href={repoUrl(item)} target="_blank" rel="noreferrer">
                <span className="index-identity">
                  <span className="index-name">{item.name[locale]}</span>
                  <span className="index-lang">{item.language}</span>
                </span>
                <span className="index-summary">{item.description[locale]}</span>
                <span className="index-facts">
                  <span className="index-category" data-topic={item.topic}>
                    {categories[item.topic][locale]}
                  </span>
                  <span className="index-meta">
                    {repo.stars >= 1 && (
                      <span className="index-stars">
                        <Star size={13} fill="currentColor" />
                        {count(repo.stars)}
                      </span>
                    )}
                    <span>{(zh ? '更新于 ' : 'Updated ') + repo.pushed.slice(0, 7)}</span>
                  </span>
                </span>
                <ArrowUpRight className="index-arrow" size={20} strokeWidth={1.65} />
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Colophon({ locale, watch }: { locale: Locale; watch: () => void }) {
  const zh = locale === 'zh';
  return (
    <footer id="method" aria-labelledby="about-title" className="about inset">
      <img
        className="last-frame"
        src="./media/light/scatter.webp"
        width="1440"
        height="810"
        loading="lazy"
        decoding="async"
        alt=""
      />
      <div className="about-text">
        <h2 id="about-title">{zh ? '关于我' : 'About me'}</h2>
        <p>
          {zh
            ? '我是 Johnson Du。我的每个项目都从一个具体的问题开始：读到热平衡这一页，能不能直接动手调参数做实验？多个智能体共同编写软件时，怎样在独立工作区里清晰分工、彼此审查？'
            : 'I am Johnson Du. Every project starts from a concrete question: what if you could run the thermal experiment right on the textbook page where you meet the formula? How can a team of coding agents split work cleanly across isolated worktrees and review every diff?'}
        </p>
        <p>
          {zh
            ? '从浏览器里的物理实验与双语短片，到 C++20 纯软件量子仿真和本地优先 AI 课堂，我喜欢把想法做成能直接运行的开源软件。代码、实验与演示都在 GitHub 上，欢迎打开试用。'
            : 'From browser physics labs and bilingual short films to pure-software C++20 quantum engines and local-first AI classrooms, I turn questions into runnable open-source software. Every repository and interactive demo lives on GitHub.'}
        </p>
        <a className="github-call" id="github-connect" href={profile} target="_blank" rel="noreferrer">
          GitHub <ArrowUpRight strokeWidth={1.5} />
        </a>
      </div>
      <div className="notes">
        <span>© Johnson Du</span>
        <button type="button" className="note-action" onClick={watch}>
          {zh ? `重看《${filmTitle.zh}》` : `Rewatch ${filmTitle.en}`}
        </button>
        <a href={profile + '/johnson-durui.github.io'} target="_blank" rel="noreferrer">
          {zh ? '本站源码' : 'Site source'}
        </a>
        <a className="to-top" href="#quantum-stage">
          {zh ? '回到顶部' : 'Back to top'} <ArrowUp size={15} />
        </a>
      </div>
    </footer>
  );
}

export function Portfolio({ locale, reduced, watch }: { locale: Locale; reduced: boolean; watch: () => void }) {
  return (
    <>
      <Showroom locale={locale} reduced={reduced} />
      <Laboratory locale={locale} reduced={reduced} />
      <ProjectIndex locale={locale} />
      <Colophon locale={locale} watch={watch} />
    </>
  );
}
