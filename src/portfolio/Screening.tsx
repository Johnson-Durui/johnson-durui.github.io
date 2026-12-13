import { useEffect, useRef, useState } from 'react';
import { Captions, Download, Volume2 } from 'lucide-react';
import type { Locale } from '../types/site';
import { Modal } from './Modal';
import { cuesFor, filmAssets, filmQuality, filmTitle, hasBuffer, shotAt, shots, viewingConditions } from './content';
import './screening.css';

const sources = {
  vertical: filmAssets + 'in-an-instant-vertical.mp4',
  tall540: filmAssets + 'in-an-instant-vertical-540.mp4',
  tall720: filmAssets + 'in-an-instant-vertical-720.mp4',
  '540': filmAssets + 'in-an-instant-540.mp4',
  '1080': filmAssets + 'in-an-instant.mp4',
  '720': filmAssets + 'in-an-instant-720.mp4',
};
type Quality = keyof typeof sources;
function recommendedQuality(): Quality {
  return filmQuality(viewingConditions(), innerWidth, performance.getEntriesByType('resource') as PerformanceResourceTiming[]);
}

type Status = 'buffer' | 'ready' | 'muted' | 'gesture' | 'failed' | 'slow';

export default function Screening({ locale, close, direct }: { locale: Locale; close: () => void; direct: boolean }) {
  const zh = locale === 'zh';
  const video = useRef<HTMLVideoElement>(null);
  const previous = useRef({ time: 0, play: true, muted: direct });
  const [quality, setQuality] = useState<Quality>(recommendedQuality);
  const selected = useRef(false);
  const vertical = quality === 'vertical' || quality === 'tall720' || quality === 'tall540';
  const [status, setStatus] = useState<Status>('buffer');
  const [captions, setCaptions] = useState(!zh);
  const [activeScene, setActiveScene] = useState(0);
  const [retry, setRetry] = useState(0);
  const title = filmTitle[locale];
  const ccLabel = zh ? '英文字幕' : 'English subtitles';

  useEffect(() => {
    const media = video.current!;
    const track = media.textTracks[0];
    function update() {
      setCaptions(track.mode === 'showing');
    }
    media.textTracks.addEventListener('change', update);
    return () => media.textTracks.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const media = video.current!;
    let closed = false;
    let requested = false;
    let giveBufferTime = true;
    const resume = previous.current;
    let timer = 0;
    const delayed = window.setTimeout(() => {
      if (!closed && !requested) setStatus('slow');
    }, 14000);
    const seek = () => {
      if (resume.time > 0) media.currentTime = resume.time;
    };
    const done = () => {
      clearTimeout(timer);
      clearTimeout(delayed);
      requested = true;
    };
    function manual() {
      done();
      setStatus(media.muted ? 'muted' : 'ready');
    }
    function failure() {
      done();
      setStatus('failed');
    }
    async function start() {
      if (closed || requested || media.seeking || media.readyState < 2 || media.error) return;
      if (!resume.play || document.hidden) {
        done();
        setStatus('gesture');
        return;
      }
      if (giveBufferTime && !hasBuffer(media, quality === '540' || quality === 'tall540' ? 4 : 2)) {
        if (!timer) timer = window.setTimeout(() => { giveBufferTime = false; start(); }, 4400);
        return;
      }
      done();
      try {
        await media.play();
      } catch {
        if (closed || media.error) return;
        media.muted = true;
        try {
          await media.play();
        } catch {
          if (!closed && !media.error) setStatus('gesture');
        }
      }
    }
    function pauseWhenHidden() {
      if (document.hidden) media.pause();
    }
    function syncScene() {
      setActiveScene(shotAt(media.currentTime).frame);
    }
    media.muted = resume.muted;
    media.addEventListener('loadedmetadata', seek);
    media.addEventListener('canplay', start);
    media.addEventListener('seeked', start);
    media.addEventListener('progress', start);
    media.addEventListener('suspend', start);
    media.addEventListener('play', manual);
    media.addEventListener('timeupdate', syncScene);
    media.addEventListener('error', failure);
    document.addEventListener('visibilitychange', pauseWhenHidden);
    media.src = sources[quality];
    media.load();
    return () => {
      closed = true;
      done();
      media.removeEventListener('loadedmetadata', seek);
      media.removeEventListener('canplay', start);
      media.removeEventListener('seeked', start);
      media.removeEventListener('progress', start);
      media.removeEventListener('suspend', start);
      media.removeEventListener('play', manual);
      media.removeEventListener('timeupdate', syncScene);
      media.removeEventListener('error', failure);
      document.removeEventListener('visibilitychange', pauseWhenHidden);
      media.pause();
      media.removeAttribute('src');
      media.load();
    };
  }, [quality, retry]);

  function changeSource(next: Quality) {
    const media = video.current!;
    previous.current = {
      time: media.currentTime,
      play: !media.paused || status === 'failed' || status === 'buffer' || status === 'slow',
      muted: media.muted,
    };
    setStatus('buffer');
    if (quality === next) setRetry(value => value + 1);
    else setQuality(next);
  }

  useEffect(() => {
    const orientation = matchMedia('(aspect-ratio < 1/1)');
    function reframe() {
      if (selected.current || document.fullscreenElement) return;
      const next = recommendedQuality();
      if (next !== quality) changeSource(next);
    }
    orientation.addEventListener('change', reframe);
    return () => orientation.removeEventListener('change', reframe);
  }, [quality, status]);

  function toggleSubtitles() {
    const track = video.current!.textTracks[0];
    track.mode = track.mode === 'showing' ? 'disabled' : 'showing';
    setCaptions(track.mode === 'showing');
  }

  function jumpTo(seconds: number) {
    const media = video.current;
    if (!media) return;
    media.currentTime = seconds;
    setActiveScene(shotAt(seconds).frame);
    media.play().catch(() => {});
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLSelectElement || event.target instanceof HTMLInputElement) return;
      if (event.key === 'c' || event.key === 'C') {
        toggleSubtitles();
      } else if (event.key === 'm' || event.key === 'M') {
        const media = video.current;
        if (media) media.muted = !media.muted;
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    <Modal label={title} locale={locale} close={close} className={vertical ? 'screening portrait-film' : 'screening'}>
      <header>
        <h3>
          {title}
          {zh && <em lang="en">{filmTitle.en}</em>}
        </h3>
        <button
          type="button"
          className="subtitle"
          aria-pressed={captions}
          title={ccLabel}
          aria-label={ccLabel}
          onClick={toggleSubtitles}
        >
          <Captions size={20} />
          <span>EN</span>
        </button>
        <select
          aria-label={zh ? '清晰度' : 'Quality'}
          value={quality}
          onChange={event => {
            selected.current = true;
            changeSource(event.target.value as Quality);
          }}
        >
          <option value="vertical">{zh ? '竖 1080p' : '9∶16 1080p'}</option>
          <option value="tall720">{zh ? '竖 720p' : '9∶16 720p'}</option>
          <option value="tall540">{zh ? '竖 540p' : '9∶16 540p'}</option>
          <option value="1080">1080p</option>
          <option value="720">720p</option>
          <option value="540">540p</option>
        </select>
      </header>
      <div className="projection">
        <video
          ref={video}
          controls
          playsInline
          preload="auto"
          poster={vertical ? filmAssets + 'sky-tall.webp' : filmAssets + 'sky.webp'}
          width={vertical ? 1080 : 1920}
          height={vertical ? 1920 : 1080}
          aria-label={title}
          aria-describedby="scene-list"
          onVolumeChange={event => {
            const muted = event.currentTarget.muted;
            setStatus(state => (state === 'muted' && !muted ? 'ready' : state));
          }}
        >
          <track src={filmAssets + 'en.vtt?v=6'} kind="subtitles" srcLang="en" label="English" default={!zh} />
        </video>
        {status === 'buffer' && <span role="status" className="preparing">{zh ? '正在缓冲…' : 'Buffering…'}</span>}
        {status === 'muted' && (
          <button type="button" className="listen" onClick={() => { video.current!.muted = false; }}>
            <Volume2 size={16} />
            {zh ? '开启原声' : 'Sound on'}
          </button>
        )}
        {(status === 'failed' || status === 'slow') && (
          <div className="film-failed" role="alert">
            <p>
              {status === 'slow'
                ? (zh ? '网络较慢，影片还在加载。' : 'This film is taking a while to load.')
                : (zh ? '影片暂时无法播放。' : 'Playback is unavailable.')}
            </p>
            <button type="button" onClick={() => changeSource(quality)}>{zh ? '重试' : 'Retry'}</button>
            <a href={vertical ? sources.tall720 : sources['720']} target="_blank" rel="noreferrer">
              {zh ? '打开 720p 文件' : 'Open 720p file'}
            </a>
          </div>
        )}
      </div>
      <div className="film-notes">
        <details>
          <summary>{zh ? '分镜跳转、文字版与片源' : 'Scenes, transcript & credits'}</summary>
          <div id="scene-list">
            {shots.map(shot => (
              <div key={shot.frame} className="scene" data-active={activeScene === shot.frame || undefined}>
                <button
                  type="button"
                  className="scene-jump"
                  onClick={() => jumpTo(shot.start)}
                  aria-label={(zh ? '跳转到 ' : 'Jump to ') + '00:' + String(shot.start).padStart(2, '0') + ' ' + shot[locale]}
                >
                  <b>{'00:' + String(shot.start).padStart(2, '0')}</b>
                  <span>{shot[locale]}</span>
                </button>
                <p>{shot.line[locale]}</p>
                <q>{cuesFor(shot).map(cue => cue[locale]).join(zh ? '' : ' ')}</q>
              </div>
            ))}
            <p>
              {zh ? '低温量子实验台照片由' : 'Quantum testbed photograph by'}{' '}
              <a href="https://www.nist.gov/image/formfactor-dilution-refrigerator" target="_blank" rel="noreferrer">NIST</a>
              {zh ? ' 提供。电子云由程序模拟，呈现氢原子 3dxy 轨道的概率密度。' : '. The electron cloud is a simulation of the probability density of the hydrogen 3dxy orbital.'}
            </p>
            <p>
              {zh ? '地月过境由' : 'The lunar transit was reconstructed from 14'}{' '}
              <a href="https://svs.gsfc.nasa.gov/11971/" target="_blank" rel="noreferrer">NASA/NOAA</a>
              {zh ? ' 的 14 张卫星影像重建。极光由国际空间站拍摄，影像来自 ' : ' satellite images. Aurora footage from the International Space Station courtesy of '}
              <a href="https://svs.gsfc.nasa.gov/31281/" target="_blank" rel="noreferrer">NASA</a>
              {zh ? '。' : '.'}
            </p>
            <p>
              {zh ? '鸟群模拟参考了 ' : 'The flock simulation draws on '}
              <a href="https://www.red3d.com/cwr/boids/" target="_blank" rel="noreferrer">Craig Reynolds · Boids</a>
              {zh ? '。实拍片段选自 ' : '. Additional footage from '}
              <a href="https://www.pexels.com/" target="_blank" rel="noreferrer">Pexels</a>
              {zh ? '。片尾摄影及许可见' : '. See photography credits and licenses in '}
              <a href={filmAssets + 'credits.txt'} target="_blank" rel="noreferrer">{zh ? '完整署名' : 'Film credits'}</a>
            </p>
            <p>
              {zh ? '原创器乐配乐，无对白。管弦乐采样选自' : 'Original instrumental score, no dialogue. Orchestral samples from'}{' '}
              <a href="https://github.com/sgossner/VSCO-2-CE" target="_blank" rel="noreferrer">VSCO 2 CE</a> (CC0).
            </p>
          </div>
        </details>
        <a className="download" href={sources[quality]} download>
          <Download size={16} />
          {zh ? '下载影片' : 'Download'}
        </a>
      </div>
    </Modal>
  );
}
