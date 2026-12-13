import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, Maximize, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { Water } from './Water';
import type { Locale } from '../types/site';
import { creditAt, cueAt, duration, filmAssets, filmTitle, flockAt, hasBuffer, introFile, openingWatched, rememberOpening, shotAt, shots, signatureAt, viewingConditions } from './content';

interface Props {
  locale: Locale;
  reduced: boolean;
  screening: boolean;
  watch: () => void;
}

// The live sea needs WebGL and its shaders. Fetch them when the film hands over.
const Stage = lazy(() => import('./Stage'));

function mediaSource() {
  const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
  return filmAssets + introFile(viewingConditions(), innerWidth, resources);
}

const lowerCueFrames = new Set([288, 1125, 1214, 1289, 1463, 1625]);

const clock = (seconds: number) =>
  [Math.floor(seconds / 60), Math.floor(seconds % 60)].map(n => String(n).padStart(2, '0')).join(':');

export function Opening({ locale, reduced, screening, watch }: Props) {
  const reel = useRef<HTMLVideoElement>(null);
  const stage = useRef<HTMLElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const timer = useRef<HTMLTimeElement>(null);
  const intent = useRef<'auto' | 'play' | 'pause' | 'done'>('auto');
  const resumeAt = useRef<number | null>(null);
  const [active, setActive] = useState(0);
  const [cue, setCue] = useState<ReturnType<typeof cueAt>>();
  const [credit, setCredit] = useState<ReturnType<typeof creditAt>>();
  const [ending, setEnding] = useState(false);
  const [finished, setFinished] = useState(false);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [ready, setReady] = useState(false);
  const [painted, setPainted] = useState(false);
  const paint = useCallback(() => setPainted(true), []);
  const zh = locale === 'zh';
  const quiet = reduced || !!viewingConditions().conserve;
  // The film opens a first visit. After that it waits behind the play button.
  const [returning] = useState(openingWatched);
  const waits = quiet || returning;
  const still = finished || unavailable || blocked || (waits && intent.current === 'auto');
  const card = still || ending;
  // Motion and data preferences keep the painted sea. So does a browser without WebGL.
  const live = still && !quiet && !painted;
  const water = <Water reduced={reduced} zh={zh} />;
  const poster = still || active === shots.length - 1 ? 'return' : 'sky';

  function selectSource(video: HTMLVideoElement, time: number) {
    resumeAt.current = time;
    setReady(false);
    setUnavailable(false);
    video.preload = 'auto';
    video.src = mediaSource();
    video.load();
  }

  function updateProgress() {
    if (intent.current === 'done') return;
    const time = resumeAt.current ?? reel.current?.currentTime ?? 0;
    const movement = shotAt(time);
    const progress = (time - movement.start) / (movement.end - movement.start);
    strip.current?.style.setProperty('--played', String(Math.max(0, Math.min(progress, 1))));
    if (timer.current && timer.current.textContent !== clock(time)) timer.current.textContent = clock(time);
    setActive(movement.frame);
    setCue(cueAt(time));
    setCredit(creditAt(time));
    setEnding(time >= signatureAt);
  }

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const tick = () => {
      updateProgress();
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  useEffect(() => {
    const video = reel.current!;
    if (screening) {
      video.pause();
      // Release the intro while screening, preserving the prior frame and intent.
      if (video.hasAttribute('src') && video.networkState === video.NETWORK_LOADING) {
        resumeAt.current ??= video.currentTime;
        video.removeAttribute('src');
        video.load();
        setReady(false);
      }
      return;
    }
    const portrait = matchMedia('(aspect-ratio < 1/1)');
    let disposed = false;
    let visible = false;
    let timeout = 0;
    let canBegin = false;

    function run() {
      if (disposed) return;
      const auto = intent.current === 'auto';
      if (!visible || document.hidden || intent.current === 'done' || (auto && waits)) {
        video.pause();
        return;
      }
      const src = video.getAttribute('src');
      if (src && src.endsWith('-tall.mp4') !== portrait.matches) {
        selectSource(video, resumeAt.current ?? video.currentTime);
        canBegin = true;
      }
      if (!src) selectSource(video, resumeAt.current ?? 0);
      if (intent.current === 'pause') return;
      if (video.error || !video.paused || video.seeking) return;
      if (video.readyState < 2 || resumeAt.current !== null) return;
      // A slow first byte must not consume the entire startup buffer window.
      if (!timeout) timeout = window.setTimeout(() => { canBegin = true; run(); }, 3600);
      if (canBegin || !auto || hasBuffer(video, video.src.includes('540') ? 4 : 2)) {
        clearTimeout(timeout);
        canBegin = true;
        video.play().catch(error => {
          if (!disposed && error.name === 'NotAllowedError') {
            intent.current = 'pause';
            setBlocked(true);
          }
        });
      }
    }
    // Anchor links leave a strip of the opening under the fixed masthead.
    const visibleFraction = .25;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= visibleFraction;
      run();
    }, { threshold: [0, visibleFraction] });
    observer.observe(stage.current!);
    document.addEventListener('visibilitychange', run);
    portrait.addEventListener('change', run);
    const events = ['progress', 'suspend', 'canplay', 'seeked'];
    events.forEach(event => video.addEventListener(event, run));
    return () => {
      disposed = true;
      clearTimeout(timeout);
      observer.disconnect();
      document.removeEventListener('visibilitychange', run);
      portrait.removeEventListener('change', run);
      events.forEach(event => video.removeEventListener(event, run));
      video.pause();
    };
  }, [screening, waits]);

  function finish() {
    intent.current = 'done';
    rememberOpening();
    const video = reel.current!;
    video.pause();
    if (!video.ended) {
      // If the visitor skips, release any in-flight request for the opening.
      video.removeAttribute('src');
      video.load();
      setReady(false);
    }
    resumeAt.current = null;
    setPlaying(false);
    setActive(shots.length - 1);
    if (timer.current) timer.current.textContent = clock(duration);
    strip.current?.style.setProperty('--played', '1');
    setFinished(true);
  }

  function playFrom(time?: number) {
    const video = reel.current!;
    const src = video.getAttribute('src');
    if (time === undefined && (video.ended || finished)) time = 0;
    intent.current = 'play';
    setFinished(false);
    setBlocked(false);
    if (!src || video.error || src.endsWith('-tall.mp4') !== viewingConditions().tall) {
      selectSource(video, time ?? 0);
    }
    if (time !== undefined) {
      if (video.readyState < 1) resumeAt.current = time;
      else video.currentTime = time;
    }
    updateProgress();
    video.play().catch(error => {
      if (video.error) setUnavailable(true);
      else if (error.name === 'NotAllowedError') setBlocked(true);
    });
  }
  function togglePlay() {
    if (reel.current!.paused) playFrom();
    else {
      intent.current = 'pause';
      reel.current!.pause();
    }
  }
  function sound() {
    const video = reel.current!;
    video.muted = !muted;
    setMuted(video.muted);
    if (!video.muted && video.paused) playFrom();
  }
  const playLabel = unavailable ? (zh ? '重新加载' : 'Retry') : finished ? (zh ? '重播开场' : 'Replay introduction')
    : playing ? (zh ? '暂停开场' : 'Pause introduction') : (zh ? '播放开场' : 'Play introduction');
  const soundLabel = muted ? (zh ? '开启声音' : 'Sound on') : (zh ? '静音' : 'Mute');
  const watchLabel = zh ? '观看《' + filmTitle.zh + '》' : 'Watch ' + filmTitle.en;
  return (
    <section ref={stage} className="opening" id="quantum-stage" aria-labelledby="name" data-card={card} data-still={still}>
      <picture className="backplate" aria-hidden="true">
        <source media="(aspect-ratio < 1/1)" srcSet={filmAssets + poster + '-tall.webp'} />
        <img src={filmAssets + poster + '.webp'} width="1920" height="1080" fetchPriority="high" alt="" />
      </picture>
      <video ref={reel} muted={muted} playsInline disablePictureInPicture
        data-loaded={ready && !still} data-flight={credit?.start === flockAt * 30} aria-hidden="true" preload="none"
        onLoadedMetadata={event => {
          const t = resumeAt.current;
          resumeAt.current = null;
          if (t) event.currentTarget.currentTime = t;
        }}
        onLoadedData={() => setReady(true)}
        onPlaying={() => { setBlocked(false); setReady(true); setPlaying(true); }}
        onPause={() => { setPlaying(false); updateProgress(); }}
        onSeeked={updateProgress}
        onTimeUpdate={updateProgress}
        onEnded={finish}
        onError={() => { resumeAt.current = null; setUnavailable(true); setPlaying(false); setEnding(false); setActive(0); }} />
      <div className="exposure" />
      {ready && !card && cue && <div className="film-line" data-lower={lowerCueFrames.has(cue.start)} key={cue.start} aria-hidden="true">{cue[locale]}</div>}
      {ready && !card && credit && <small className="space-credit" data-science={credit.start < 360 || credit.start === flockAt * 30}>{credit[locale]}</small>}
      <div className="hero-content">
        <h1 id="name" lang="en">Johnson <em>Du</em></h1>
        {card && <>
          <p className="intro-copy">{zh ? <>我用代码探索量子世界，<br />也为学习与协作设计 AI 工具。</>
            : 'I explore quantum systems and build AI tools for learning and collaboration.'}</p>
          <div className="hero-actions">
            <button type="button" className="watch" onClick={watch} aria-label={watchLabel + ' · ' + clock(duration)}>
              <Play size={15} fill="currentColor" strokeWidth={1.5} />{filmTitle[locale]}<span>{clock(duration)}</span>
            </button>
            <a className="discover" href="#flagships">{zh ? '探索作品' : 'Explore work'} <ArrowDown size={17} /></a>
          </div>
        </>}
      </div>
      {card && !screening && (live ? <Suspense fallback={water}><Stage zh={zh} unavailable={paint} /></Suspense> : water)}
      <div className="stage-tools">
        <div className="playback">
          <button className="play-control" type="button" onClick={togglePlay} aria-label={playLabel} title={playLabel}>
            {unavailable || finished ? <RotateCcw size={17} /> : playing ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
          </button>
          <button className="sound" type="button" aria-label={soundLabel} title={soundLabel} onClick={sound}>
            {muted ? <VolumeX size={19} /> : <Volume2 size={19} />}<span>{soundLabel}</span>
          </button>
          {unavailable && <span role="status">{zh ? '开场暂未加载' : 'Film unavailable'}</span>}
        </div>
        <div className="reel-index" ref={strip} role="group" aria-label={zh ? '开场分章' : 'Film chapters'}>
          <time ref={timer}>00:00</time>
          {shots.map(item => (
            <button key={item.frame} type="button" className="chapter" data-past={item.frame < active}
              aria-pressed={item.frame === active} title={item[locale]} style={{ flexGrow: item.end - item.start }}
              aria-label={(zh ? '跳到' : 'Go to ') + item[locale]} onClick={() => playFrom(item.start)}>
              <i /><span>{item[locale]}</span>
            </button>
          ))}
          <time>{clock(duration)}</time>
        </div>
        <div className="film-actions">
          {!card ? <>
            <button type="button" className="watch" onClick={watch} aria-label={(zh ? '影院模式，' : 'Cinema, ') + watchLabel} title={watchLabel}>
              <Maximize size={17} strokeWidth={1.7} /><span>{zh ? '影院模式' : 'Cinema'}</span>
            </button>
            <button type="button" className="skip-film" onClick={finish}>
              {zh ? '跳过' : 'Skip'} <ArrowRight size={16} strokeWidth={1.8} />
            </button>
          </> : <a className="scroll-on" href="#flagships" aria-label={zh ? '向下查看作品' : 'Scroll to work'}><ArrowDown size={19} /></a>}
        </div>
      </div>
    </section>
  );
}
