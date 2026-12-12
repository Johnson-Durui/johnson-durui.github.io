import { Fragment, useEffect, useRef, useState } from 'react';
import { ArrowDown, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import type { Locale } from '../types/site';
import { hasBuffer, shots, shotAt, viewingConditions } from './content';

interface Props {
  locale: Locale;
  reduced: boolean;
  screening: boolean;
  watch: () => void;
}

function mediaSource() {
  const { tall, lean } = viewingConditions();
  return tall ? './media/light/overture-tall.mp4' : lean || innerWidth < 960 ? './media/light/overture-small.mp4' : './media/light/overture.mp4';
}

export function Opening({ locale, reduced, screening, watch }: Props) {
  const reel = useRef<HTMLVideoElement>(null);
  const stage = useRef<HTMLElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [ending, setEnding] = useState(false);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [ready, setReady] = useState(false);
  const intent = useRef<'auto' | 'play' | 'pause'>('auto');
  const zh = locale === 'zh';
  const shot = shots[active];
  const context = ending ? shots[0] : shot;
  const resumeAt = useRef<number | null>(null);

  function selectSource(video: HTMLVideoElement, time: number) {
    resumeAt.current = time;
    setReady(false);
    setUnavailable(false);
    video.src = mediaSource();
    video.preload = 'auto';
    video.load();
  }

  function updateProgress() {
    const t = resumeAt.current ?? reel.current?.currentTime ?? 0;
    const current = shotAt(t);
    const ratio = (t - current.start) / (current.end - current.start);
    strip.current?.style.setProperty('--played', String(Math.min(1, Math.max(0, ratio))));
    setActive(current.frame);
    setEnding(t >= 32);
  }

  useEffect(() => {
    const video = reel.current!;
    if (screening) {
      video.pause();
      // On a cold visit, give the requested film the connection. There is no
      // earlier frame to preserve if the automatic opening has yet to start.
      if (intent.current === 'auto' && video.currentTime === 0 && video.networkState === video.NETWORK_LOADING) {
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
      if (!visible || document.hidden) {
        video.pause();
        return;
      }
      const src = video.getAttribute('src');
      if (src && src.endsWith('-tall.mp4') !== portrait.matches) {
        selectSource(video, resumeAt.current ?? video.currentTime);
        canBegin = true;
      }
      if (intent.current === 'pause' || (intent.current === 'auto' && (reduced || viewingConditions().conserve))) {
        video.pause();
        return;
      }
      if (!src) selectSource(video, 0);
      if (video.error || !video.paused || video.seeking) return;
      if (!timeout) timeout = window.setTimeout(() => { canBegin = true; run(); }, 5000);
      if (video.readyState < 2 || resumeAt.current !== null) return;
      if (canBegin || intent.current === 'play' || hasBuffer(video)) {
        clearTimeout(timeout);
        canBegin = true;
        video.play().catch(() => { /* The visible play button remains available. */ });
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= .05;
      run();
    }, { threshold: [0, .05] });
    observer.observe(stage.current!);
    document.addEventListener('visibilitychange', run);
    portrait.addEventListener('change', run);
    video.addEventListener('progress', run);
    video.addEventListener('suspend', run);
    video.addEventListener('canplay', run);
    video.addEventListener('seeked', run);
    return () => {
      disposed = true;
      clearTimeout(timeout);
      observer.disconnect();
      document.removeEventListener('visibilitychange', run);
      portrait.removeEventListener('change', run);
      video.removeEventListener('progress', run);
      video.removeEventListener('suspend', run);
      video.removeEventListener('canplay', run);
      video.removeEventListener('seeked', run);
      video.pause();
    };
  }, [screening, reduced]);

  function playFrom(time?: number) {
    const video = reel.current!;
    intent.current = 'play';
    if (!video.getAttribute('src') || video.error) selectSource(video, time ?? 0);
    if (time !== undefined) {
      if (video.readyState < 1) resumeAt.current = time;
      else video.currentTime = time;
      updateProgress();
    }
    video.play().catch(() => { if (video.error) setUnavailable(true); });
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
    setMuted(!muted);
    if (!video.muted && video.paused) playFrom();
  }
  const playLabel = unavailable ? (zh ? '重试' : 'Retry')
    : playing ? (zh ? '暂停开场' : 'Pause introduction') : (zh ? '播放开场' : 'Play introduction');
  const soundLabel = muted ? (zh ? '开启声音' : 'Sound on') : (zh ? '关闭声音' : 'Mute');
  return (
    <section ref={stage} className="opening" data-scene={context.frame} id="quantum-stage" aria-labelledby="name">
      <picture className="backplate" aria-hidden="true">
        <source media="(aspect-ratio < 1/1)" srcSet="./media/light/dawn-tall.webp" />
        <img src="./media/light/dawn.webp" width="1920" height="1080" fetchPriority="high" alt="" />
      </picture>
      <video ref={reel} muted={muted} playsInline loop disablePictureInPicture
        data-loaded={ready && !unavailable} aria-hidden="true" preload="none"
        onLoadedMetadata={event => {
          const t = resumeAt.current;
          resumeAt.current = null;
          if (t) event.currentTarget.currentTime = t;
        }}
        onLoadedData={() => setReady(true)}
        onPlaying={() => { setReady(true); setPlaying(true); }}
        onPause={() => { setPlaying(false); updateProgress(); }}
        onSeeked={updateProgress}
        onTimeUpdate={updateProgress}
        onError={() => { resumeAt.current = null; setUnavailable(true); setPlaying(false); setEnding(false); setActive(0); }} />
      <div className="exposure" />
      <div className="hero-content">
        <div className="identity"><span aria-hidden="true" />OPEN SOURCE DEVELOPER</div>
        <h1 id="name" lang="en">Johnson <em>Du</em></h1>
        <p className="intro-copy"><span key={ending ? 'end' : active}>{context.line[locale].split('\n').map((part, i) =>
          <Fragment key={i}>{i > 0 && <br />}{part}</Fragment>)}</span></p>
        <div className="hero-actions">
          <button type="button" className="watch" onClick={watch}>
            <Play size={16} strokeWidth={1.5} fill="currentColor" />
            {zh ? '观看短片' : 'Watch film'}
            <span>00:36</span>
          </button>
          <a className="discover" href={'#' + context.target}>{context.action[locale]} <ArrowDown size={18} strokeWidth={1.65} /></a>
        </div>
      </div>
      <div className="stage-tools">
        <div className="reel-index" ref={strip} data-moving={playing} role="group" aria-label={zh ? '开场分镜' : 'Opening scenes'}>
          {shots.map(item => (
            <button key={item.frame} type="button" className="film-still" aria-pressed={item.frame === active}
              title={item[locale]} aria-label={(zh ? '跳到' : 'Go to ') + item[locale]}
              onClick={() => playFrom(item.start + (item.frame ? .65 : 0))}>
              <img src={'./media/light/shot-' + item.frame + '.webp'} alt="" width="288" height="204" />
              <span aria-hidden="true" />
            </button>
          ))}
          <div className="scene-name" aria-hidden="true">
            <span className="position"><b>0{active + 1}</b> / 04</span><i />{shot[locale]}
          </div>
        </div>
        <div className="playback">
          {unavailable && <span role="status">{zh ? '开场暂未加载' : 'Film unavailable'}</span>}
          <button className="sound" type="button" aria-label={soundLabel} title={soundLabel} onClick={sound}>
            {muted ? <VolumeX size={19} /> : <Volume2 size={19} />}
            <span>{muted ? (zh ? '声音关' : 'Muted') : (zh ? '声音开' : 'Sound on')}</span>
          </button>
          <button className="play-control" type="button" onClick={togglePlay} aria-label={playLabel} title={playLabel}>
            {unavailable ? <RotateCcw size={18} /> : playing ? <Pause size={15} fill="currentColor" strokeWidth={1.7}/> : <Play size={15} fill="currentColor" />}
          </button>
        </div>
      </div>
    </section>
  );
}
