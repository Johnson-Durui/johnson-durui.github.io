import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Captions, Download, Volume2, VolumeX } from 'lucide-react';
import type { Locale } from '../types/site';
import { Modal } from './Modal';
import { cuesFor, filmAssets, filmQuality, filmTitle, is4kQuality, shotAt, shots, viewingConditions } from './content';
import './screening.css';

const sources = {
  vertical: filmAssets + 'in-an-instant-vertical.mp4?v=7',
  tall540: filmAssets + 'in-an-instant-vertical-540.mp4?v=7',
  tall720: filmAssets + 'in-an-instant-vertical-720.mp4?v=7',
  '540': filmAssets + 'in-an-instant-540.mp4?v=7',
  '4k120': filmAssets + 'in-an-instant-4k120.mp4',
  '4k120-lite': filmAssets + 'in-an-instant-4k120-lite.mp4',
  '1080': filmAssets + 'in-an-instant.mp4?v=7',
  '720': filmAssets + 'in-an-instant-720.mp4?v=7',
};
type Quality = keyof typeof sources;
function recommendedQuality(): Quality {
  return filmQuality(viewingConditions(), innerWidth, performance.getEntriesByType('resource') as PerformanceResourceTiming[]);
}

type Status = 'buffer' | 'lagging' | 'ready' | 'muted' | 'gesture' | 'failed' | 'slow';

export default function Screening({ locale, close, direct }: { locale: Locale; close: () => void; direct: boolean }) {
  const zh = locale === 'zh';
  const video = useRef<HTMLVideoElement>(null);
  const previous = useRef({ time: 0, play: true, muted: direct, volume: 1 });
  const [quality, setQuality] = useState<Quality>(() => {
    const requested = direct && new URLSearchParams(location.search).get('quality');
    return is4kQuality(requested) ? requested : recommendedQuality();
  });
  const ultraHD = is4kQuality(quality);
  const selected = useRef(ultraHD);
  const vertical = quality === 'vertical' || quality === 'tall720' || quality === 'tall540';
  const [status, setStatus] = useState<Status>('buffer');
  const [captions, setCaptions] = useState(!zh);
  const [muted, setMuted] = useState(direct);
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

  // Use layout effect so unmuted play() executes synchronously inside the user's click
  // activation window (preventing browsers from expiring the gesture across async load/canplay).
  useLayoutEffect(() => {
    const media = video.current!;
    let closed = false;
    let settled = false;
    const resume = previous.current;
    const delayed = window.setTimeout(() => {
      if (!closed && !settled) setStatus('slow');
    }, 14000);

    let rebuffer = 0;
    function onWaiting() {
      // A slow connection can stall after a successful start. Let the viewer
      // keep 4K and 120 fps without silently changing their quality choice.
      if (!settled || quality !== '4k120' || rebuffer || media.paused) return;
      rebuffer = window.setTimeout(() => {
        rebuffer = 0;
        if (!closed && !media.paused && !media.error && media.readyState < media.HAVE_FUTURE_DATA) {
          setStatus('lagging');
        }
      }, 2500);
    }
    const done = () => {
      clearTimeout(rebuffer);
      rebuffer = 0;
      clearTimeout(delayed);
      settled = true;
    };
    const seek = () => {
      if (resume.time > 0) media.currentTime = resume.time;
    };
    function onPlaying() {
      done();
      resume.play = true;
      setMuted(media.muted);
      setStatus(media.muted ? 'muted' : 'ready');
    }
    function onPause() {
      clearTimeout(rebuffer);
      rebuffer = 0;
      setStatus(current => current === 'lagging' ? 'gesture' : current);
      if (!media.error) resume.play = false;
    }
    function failure() {
      done();
      setStatus('failed');
    }
    function pauseWhenHidden() {
      if (document.hidden) media.pause();
    }
    function syncScene() {
      if (media.readyState >= media.HAVE_METADATA && !media.error) resume.time = media.currentTime;
      setActiveScene(shotAt(media.currentTime).frame);
    }

    media.addEventListener('loadedmetadata', seek);
    media.addEventListener('playing', onPlaying);
    media.addEventListener('waiting', onWaiting);
    media.addEventListener('pause', onPause);
    media.addEventListener('timeupdate', syncScene);
    media.addEventListener('error', failure);
    document.addEventListener('visibilitychange', pauseWhenHidden);

    media.src = sources[quality];
    media.volume = resume.volume;
    media.muted = resume.muted;
    setMuted(media.muted);

    if (resume.play && !document.hidden) {
      // Call play() immediately while user gesture is active; fall back to muted only if rejected.
      const attempt = media.play();
      if (attempt) {
        attempt.catch(() => {
          if (closed || media.error) return;
          if (!media.muted) {
            media.muted = true;
            setMuted(true);
            media.play().then(() => {
              if (!closed) setStatus('muted');
            }).catch(() => {
              if (!closed && !media.error) setStatus('gesture');
            });
          } else {
            setStatus('gesture');
          }
        });
      }
    } else {
      done();
      setStatus('gesture');
    }

    return () => {
      closed = true;
      done();
      media.removeEventListener('loadedmetadata', seek);
      media.removeEventListener('playing', onPlaying);
      media.removeEventListener('waiting', onWaiting);
      media.removeEventListener('pause', onPause);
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
    // A failed decoder or a second switch before metadata can reset currentTime to zero.
    const pending = media.readyState < media.HAVE_METADATA || !!media.error;
    previous.current = {
      time: pending ? previous.current.time : media.currentTime,
      play: pending ? previous.current.play : !media.paused,
      muted: media.muted,
      volume: media.volume,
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

  function toggleAudio() {
    const media = video.current;
    if (!media) return;
    media.muted = !media.muted;
    if (!media.muted) media.volume = 1;
    setMuted(media.muted);
    if (!media.muted && status === 'muted') setStatus('ready');
    if (media.paused && !media.ended) media.play().catch(() => {});
  }

  function unmuteNow() {
    const media = video.current;
    if (!media) return;
    media.muted = false;
    media.volume = 1;
    setMuted(false);
    setStatus('ready');
    if (media.paused && !media.ended) media.play().catch(() => {});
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
        toggleAudio();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [status]);

  return (
    <Modal label={title} locale={locale} close={close} className={vertical ? 'screening portrait-film' : 'screening'}>
      <header>
        <h3>
          {title}
          {zh && <em lang="en">{filmTitle.en}</em>}
        </h3>
        <button
          type="button"
          className="subtitle audio-btn"
          aria-pressed={!muted}
          title={muted ? (zh ? '开启原声' : 'Sound on') : (zh ? '静音' : 'Mute')}
          aria-label={muted ? (zh ? '开启原声' : 'Sound on') : (zh ? '静音' : 'Mute')}
          onClick={toggleAudio}
        >
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          <span>{muted ? (zh ? '静音' : 'Muted') : (zh ? '原声' : 'Sound')}</span>
        </button>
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
          <option value="4k120">{zh ? '4K · 120 帧' : '4K · 120 fps'}</option>
          <option value="4k120-lite">{zh ? '4K 120 · 流畅' : '4K 120 · Lite'}</option>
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
          width={vertical ? 1080 : quality === '4k120' ? 3840 : 1920}
          height={vertical ? 1920 : quality === '4k120' ? 2160 : 1080}
          aria-label={title}
          aria-describedby="scene-list"
          onVolumeChange={event => {
            const isMuted = event.currentTarget.muted || event.currentTarget.volume === 0;
            setMuted(isMuted);
            setStatus(state => (state === 'muted' && !isMuted ? 'ready' : state));
          }}
        >
          <track src={filmAssets + 'en.vtt?v=7'} kind="subtitles" srcLang="en" label="English" default={!zh} />
        </video>
        {status === 'buffer' && <span role="status" className="preparing">{zh ? '正在缓冲…' : 'Buffering…'}</span>}
        {status === 'lagging' && (
          <button type="button" className="listen" onClick={() => changeSource('4k120-lite')}>
            {zh ? '切换到流畅 4K' : 'Switch to 4K Lite'}
          </button>
        )}
        {status === 'muted' && (
          <button type="button" className="listen" onClick={unmuteNow}>
            <Volume2 size={16} />
            {zh ? '点击开启原声' : 'Tap for sound'}
          </button>
        )}
        {(status === 'failed' || status === 'slow') && (
          <div className="film-failed" role="alert">
            <p>
              {status === 'slow'
                ? (zh ? '网络较慢，影片还在加载。' : 'This film is taking a while to load.')
                : ultraHD
                  ? (zh ? '4K 版暂时无法播放，需支持 AV1 解码。' : '4K playback unavailable. AV1 decoding is required.')
                  : (zh ? '影片暂时无法播放。' : 'Playback is unavailable.')}
            </p>
            {quality === '4k120' && status === 'slow' && (
              <button type="button" onClick={() => changeSource('4k120-lite')}>{zh ? '切换到流畅 4K' : 'Switch to 4K Lite'}</button>
            )}
            {ultraHD && (
              <button type="button" onClick={() => changeSource('1080')}>{zh ? '切换到 1080p' : 'Switch to 1080p'}</button>
            )}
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
              {zh ? ' 的 14 张卫星影像重建。从太空俯瞰极光的画面由国际空间站拍摄，影像来自 ' : ' satellite images. The view of the aurora from orbit was filmed aboard the ISS, courtesy of '}
              <a href="https://svs.gsfc.nasa.gov/31281/" target="_blank" rel="noreferrer">NASA</a>
              {zh ? '。' : '.'}
            </p>
            <p>
              {zh ? '鸟群模拟参考了 ' : 'The flock simulation draws on '}
              <a href="https://www.red3d.com/cwr/boids/" target="_blank" rel="noreferrer">Craig Reynolds · Boids</a>
              {zh ? '。实拍片段选自 ' : '. Additional footage from '}
              <a href="https://www.pexels.com/" target="_blank" rel="noreferrer">Pexels</a>
              {zh ? '。灯街与片尾摄影的作者和许可见' : '. See photography credits and licenses in '}
              <a href={filmAssets + 'credits.txt?v=7'} target="_blank" rel="noreferrer">{zh ? '完整署名' : 'Film credits'}</a>
            </p>
            <p>
              {zh ? '两档 4K 均为每秒 120 帧，需支持 AV1 解码。流畅版约 139 MB，高码率版约 445 MB。动画和字幕逐帧渲染，部分实拍镜头用光流补帧。' : 'Both 4K editions run at 120 fps and require AV1 decoding. Lite is about 139 MB. The higher bitrate edition is about 445 MB. Animation and titles were rendered frame by frame. Live footage uses motion interpolation where needed.'}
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
