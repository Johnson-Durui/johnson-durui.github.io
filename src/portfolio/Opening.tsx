import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, Play, Volume2, VolumeX } from 'lucide-react';
import { Rescue } from './Rescue';
import { Water } from './Water';
import type { Locale } from '../types/site';
import { creditAt, cueAt, duration, filmAssets, filmFirst, filmTitle, flockAt, hasBuffer, introFile, lighterIntro, shotAt, shots, signatureAt, viewingConditions } from './content';

interface Props {
  locale: Locale;
  reduced: boolean;
  screening: boolean;
  watch: () => void;
}

// The live sea needs WebGL and its shaders. Keep them out of the first bundle.
const Stage = lazy(() => import('./Stage'));

function mediaSource(file?: string) {
  const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
  return filmAssets + (file ?? introFile(viewingConditions(), innerWidth, resources)) + '?v=7';
}

const lowerCueFrames = new Set([288, 942, 1125, 1214, 1289, 1463, 1625]);

// Nobody can skip the film, so it must not keep a visitor waiting. After this many
// seconds without progress in all, it gives way to the sea.
const patience = 10;
// For every two of those seconds, try a smaller file and carry on from the same frame.
const stall = 2;

const clock = (seconds: number) =>
  [Math.floor(seconds / 60), Math.floor(seconds % 60)].map(n => String(n).padStart(2, '0')).join(':');

export function Opening({ locale, reduced, screening, watch }: Props) {
  const reel = useRef<HTMLVideoElement>(null);
  const stage = useRef<HTMLElement>(null);
  const over = useRef(false);
  const resumeAt = useRef<number | null>(null);
  const userToggledSound = useRef(false);
  const [active, setActive] = useState(0);
  const [cue, setCue] = useState<ReturnType<typeof cueAt>>();
  const [credit, setCredit] = useState<ReturnType<typeof creditAt>>();
  const [ending, setEnding] = useState(false);
  const [finished, setFinished] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);
  const [audible, setAudible] = useState(false);
  const [painted, setPainted] = useState(false);
  const paint = useCallback(() => setPainted(true), []);
  const zh = locale === 'zh';
  const quiet = reduced || !!viewingConditions().conserve;
  // The page rests on the sea: after the film, or at once when no film plays first.
  const still = finished || quiet || !filmFirst;
  const card = still || ending;
  // Motion and data preferences keep the painted sea. So does a browser without WebGL.
  const live = still && !quiet && !painted;
  const water = <Water reduced={reduced} zh={zh} />;
  const poster = still || active === shots.length - 1 ? 'return' : 'sky';

  function selectSource(video: HTMLVideoElement, time: number, file?: string) {
    resumeAt.current = time;
    setReady(false);
    video.preload = 'auto';
    video.src = mediaSource(file);
    video.load();
  }

  function updateProgress() {
    if (over.current) return;
    const time = resumeAt.current ?? reel.current?.currentTime ?? 0;
    setActive(shotAt(time).frame);
    setCue(cueAt(time));
    setCredit(creditAt(time));
    setEnding(time >= signatureAt);
  }

  // The film is over when it ends, fails to load or is refused by the browser.
  function finish() {
    over.current = true;
    const video = reel.current!;
    video.pause();
    if (!video.ended) {
      // Release any in-flight request for a film that will not play on.
      video.removeAttribute('src');
      video.load();
      setReady(false);
    }
    resumeAt.current = null;
    setPlaying(false);
    setActive(shots.length - 1);
    setFinished(true);
  }

  const toggleSound = useCallback(() => {
    const video = reel.current;
    if (!video || over.current || still) return;
    userToggledSound.current = true;
    const nextMuted = !video.muted;
    video.muted = nextMuted;
    if (!nextMuted) video.volume = 1;
    setAudible(!nextMuted && video.volume > 0);
    if (video.paused && !video.ended && video.readyState >= 2) {
      video.play().catch(() => { /* Keep current state if blocked. */ });
    }
  }, [still]);

  useEffect(() => {
    if (still || card || screening) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLSelectElement) return;
      if (event.key === 'm' || event.key === 'M') toggleSound();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [still, card, screening, toggleSound]);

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
    // Only the film-first opening has a video to drive.
    if (!reel.current) return;
    const video = reel.current;
    if (screening) {
      video.pause();
      // Release the intro while screening, preserving the prior frame.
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
    let triedUnmuted = false;
    let starting = false;
    let waited = 0;
    let reached = -1;

    function stepDown() {
      const file = lighterIntro[video.src.split('/').pop()!.split('?')[0]];
      if (!file) return;
      clearTimeout(timeout);
      timeout = 0;
      canBegin = false;
      starting = false;
      selectSource(video, resumeAt.current ?? video.currentTime, file);
    }

    function startMuted() {
      video.muted = true;
      setAudible(false);
      video.play().then(() => {
        starting = false;
      }).catch(error => {
        starting = false;
        if (!disposed && error.name === 'NotAllowedError') finish();
      });
    }

    function run() {
      if (disposed) return;
      if (!visible || document.hidden || over.current || quiet) {
        video.pause();
        return;
      }
      const src = video.getAttribute('src');
      if (src && src.split('?')[0].endsWith('-tall.mp4') !== portrait.matches) {
        starting = false;
        selectSource(video, resumeAt.current ?? video.currentTime);
        canBegin = true;
      }
      if (!src) {
        starting = false;
        selectSource(video, resumeAt.current ?? 0);
      }
      if (starting || video.error || !video.paused || video.seeking) return;
      if (video.readyState < 2 || resumeAt.current !== null) return;
      // A slow first byte must not consume the entire startup buffer window.
      if (!timeout) timeout = window.setTimeout(() => { canBegin = true; run(); }, 3600);
      if (canBegin || hasBuffer(video, video.src.includes('540') ? 4 : 2)) {
        clearTimeout(timeout);
        canBegin = true;
        starting = true;
        if (!triedUnmuted && !userToggledSound.current) {
          triedUnmuted = true;
          video.muted = false;
          video.volume = 1;
          video.play().then(() => {
            starting = false;
            if (!disposed) setAudible(!video.muted && video.volume > 0);
          }).catch(() => {
            if (disposed || over.current) {
              starting = false;
              return;
            }
            startMuted();
          });
          return;
        }
        video.play().then(() => {
          starting = false;
        }).catch(error => {
          if (disposed || over.current) {
            starting = false;
            return;
          }
          if (error.name === 'NotAllowedError' && !video.muted) {
            startMuted();
            return;
          }
          starting = false;
          if (!disposed && error.name === 'NotAllowedError') finish();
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
    const pulse = window.setInterval(() => {
      if (!visible || document.hidden || over.current || quiet) return;
      if (video.currentTime !== reached) reached = video.currentTime;
      else if ((waited += .5) >= patience) finish();
      else if (reached > 0 && waited % stall === 0) stepDown();
    }, 500);
    return () => {
      disposed = true;
      clearTimeout(timeout);
      clearInterval(pulse);
      observer.disconnect();
      document.removeEventListener('visibilitychange', run);
      portrait.removeEventListener('change', run);
      events.forEach(event => video.removeEventListener(event, run));
      video.pause();
    };
  }, [screening, quiet]);

  const watchLabel = zh ? '观看《' + filmTitle.zh + '》' : 'Watch ' + filmTitle.en;
  const soundLabel = audible
    ? (zh ? '静音开场短片' : 'Mute opening film')
    : (zh ? '开启开场短片声音' : 'Turn sound on for opening film');

  return (
    <section
      ref={stage}
      className="opening"
      id="quantum-stage"
      aria-labelledby="name"
      data-card={card}
      data-still={still}
      onClick={event => {
        if (still || card) return;
        if (event.target instanceof Element && event.target.closest('button, a')) return;
        toggleSound();
      }}
    >
      <picture className="backplate" aria-hidden="true">
        <source media="(aspect-ratio < 1/1)" srcSet={filmAssets + poster + '-tall.webp'} />
        <img src={filmAssets + poster + '.webp'} width="1920" height="1080" fetchPriority="high" alt="" />
      </picture>
      {filmFirst && <video ref={reel} muted playsInline disablePictureInPicture
        data-loaded={ready && !still} data-flight={credit?.start === flockAt * 30} aria-hidden="true" preload="none"
        onLoadedMetadata={event => {
          const t = resumeAt.current;
          resumeAt.current = null;
          if (t) event.currentTarget.currentTime = t;
        }}
        onLoadedData={() => setReady(true)}
        onPlaying={event => {
          setReady(true);
          setPlaying(true);
          setAudible(!event.currentTarget.muted && event.currentTarget.volume > 0);
        }}
        onVolumeChange={event => {
          setAudible(!event.currentTarget.muted && event.currentTarget.volume > 0);
        }}
        onPause={() => { setPlaying(false); updateProgress(); }}
        onSeeked={updateProgress}
        onTimeUpdate={updateProgress}
        onEnded={finish}
        onError={finish} />}
      <div className="exposure" />
      {ready && !card && cue && <div className="film-line" data-lower={lowerCueFrames.has(cue.start)} key={cue.start} aria-hidden="true">{cue[locale]}</div>}
      {ready && !card && credit && <small className="space-credit" data-science={credit.start < 360 || credit.start === flockAt * 30}>{credit[locale]}</small>}
      {!still && !card && (
        <button
          type="button"
          className="film-sound"
          data-audible={audible}
          aria-pressed={audible}
          aria-label={soundLabel}
          onClick={toggleSound}
        >
          {audible ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}
          <span>{audible ? (zh ? '静音' : 'Mute') : (zh ? '开启声音' : 'Sound on')}</span>
        </button>
      )}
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
      {card && !screening && (live ? <Rescue fallback={water}><Suspense fallback={water}><Stage zh={zh} unavailable={paint} /></Suspense></Rescue> : water)}
    </section>
  );
}
