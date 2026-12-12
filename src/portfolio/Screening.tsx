import { useEffect, useRef, useState } from 'react';
import { Captions, Download, Volume2 } from 'lucide-react';
import type { Locale } from '../types/site';
import { Modal } from './Modal';
import { canStreamFullHD, hasBuffer, viewingConditions } from './content';
import './screening.css';

const sources = {
  vertical: './media/light/following-light-vertical.mp4',
  '1080': './media/light/following-light.mp4',
  '720': './media/light/following-light-720.mp4',
};
type Quality = keyof typeof sources;
function recommendedQuality(): Quality {
  const { tall, lean, downlink } = viewingConditions();
  if (tall) return 'vertical';
  if (lean || innerWidth < 980) return '720';
  const transfers = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
  return canStreamFullHD(downlink, transfers) ? '1080' : '720';
}

type Status = 'buffer' | 'ready' | 'muted' | 'gesture' | 'failed' | 'slow';

export default function Screening({ locale, close, direct }: { locale: Locale; close: () => void; direct: boolean }) {
  const zh = locale === 'zh';
  const video = useRef<HTMLVideoElement>(null);
  const previous = useRef({ time: 0, play: true, muted: direct });
  const [quality, setQuality] = useState<Quality>(recommendedQuality);
  const selected = useRef(false);
  const vertical = quality === 'vertical';
  const [status, setStatus] = useState<Status>('buffer');
  const [captions, setCaptions] = useState(!zh);
  const [retry, setRetry] = useState(0);
  const title = zh ? '循光' : 'Following Light';
  const ccLabel = zh ? '英文字幕' : 'English subtitles';

  useEffect(() => {
    const media = video.current!;
    const track = media.textTracks[0];
    function update() { setCaptions(track.mode === 'showing'); }
    media.textTracks.addEventListener('change', update);
    return () => media.textTracks.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const media = video.current!;
    let closed = false;
    let requested = false;
    let giveBufferTime = true;
    const resume = previous.current;
    const timer = window.setTimeout(() => { giveBufferTime = false; start(); }, 5000);
    const delayed = window.setTimeout(() => {
      if (!closed && !requested) setStatus('slow');
    }, 14000);
    const seek = () => { if (resume.time > 0) media.currentTime = resume.time; };
    const done = () => { clearTimeout(timer); clearTimeout(delayed); requested = true; };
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
      if (giveBufferTime && !hasBuffer(media)) return;
      done();
      try { await media.play(); }
      catch {
        if (closed || media.error) return;
        media.muted = true;
        try { await media.play(); }
        catch { if (!closed && !media.error) setStatus('gesture'); }
      }
    }
    function pauseWhenHidden() { if (document.hidden) media.pause(); }
    media.muted = resume.muted;
    media.addEventListener('loadedmetadata', seek);
    media.addEventListener('canplay', start);
    media.addEventListener('seeked', start);
    media.addEventListener('progress', start);
    media.addEventListener('suspend', start);
    media.addEventListener('play', manual);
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
      media.removeEventListener('error', failure);
      document.removeEventListener('visibilitychange', pauseWhenHidden);
      media.pause();
      media.removeAttribute('src');
      media.load();
    };
  }, [quality, retry]);

  function changeSource(next: Quality) {
    const media = video.current!;
    previous.current = { time: media.currentTime, play: !media.paused || status === 'failed' || status === 'buffer' || status === 'slow', muted: media.muted };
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

  return (
    <Modal label={title} locale={locale} close={close} className={vertical ? 'screening portrait-film' : 'screening'}>
      <header>
        <h3>{title}{zh && <em>Following Light</em>}</h3>
        <button type="button" className="subtitle" aria-pressed={captions} title={ccLabel} aria-label={ccLabel}
          onClick={toggleSubtitles}><Captions size={22} /><span>EN</span></button>
        <select aria-label={zh ? '清晰度' : 'Quality'} value={quality} onChange={event => {
          selected.current = true;
          changeSource(event.target.value as Quality);
        }}>
          <option value="vertical">{zh ? '竖版' : '9∶16'}</option>
          <option value="1080">1080p</option>
          <option value="720">720p</option>
        </select>
      </header>
      <div className="projection">
        <video ref={video} controls playsInline preload="auto" poster={vertical ? './media/light/dawn-tall.webp' : './media/light/dawn.webp'}
          width={vertical ? 720 : 1920} height={vertical ? 1280 : 1080} aria-label={title} aria-describedby="scene-list"
          onVolumeChange={event => {
            const muted = event.currentTarget.muted;
            setStatus(state => state === 'muted' && !muted ? 'ready' : state);
          }}>
          <track src="./media/light/en.vtt" kind="subtitles" srcLang="en" label="English" default={!zh} />
        </video>
        {status === 'buffer' && <span role="status" className="preparing">{zh ? '正在缓冲…' : 'Buffering…'}</span>}
        {status === 'muted' && <button type="button" className="listen" onClick={() => { video.current!.muted = false; }}>
          <Volume2 size={16} />{zh ? '开启原声' : 'Sound on'}</button>}
        {(status === 'failed' || status === 'slow') && <div className="film-failed" role="alert">
          <p>{status === 'slow' ? (zh ? '网络较慢，影片还在加载。' : 'This film is taking a while to load.')
            : (zh ? '影片暂时无法播放。' : 'Playback is unavailable.')}</p>
          <button type="button" onClick={() => changeSource(quality)}>{zh ? '重试' : 'Retry'}</button>
          <a href={sources['720']} target="_blank" rel="noreferrer">{zh ? '打开 720p 文件' : 'Open 720p file'}</a>
        </div>}
      </div>
      <div className="film-notes">
        <details>
          <summary>{zh ? '影片文字版与配乐' : 'Transcript and score'}</summary>
          <div id="scene-list">
            <p>{zh ? '晨光映上湖面，日蚀的边缘化作光点。代码能让我们看见什么？' : 'An eclipse above a lake dissolves into stars. What can code help us see?'}</p>
            <p>{zh ? '两束光相遇，一定会更亮吗？彩色粒子在透镜里叠加。QuantumVista 用模拟呈现相长与相消。' : 'Does light always get brighter when two beams meet? Colored particles overlap in a lens. QuantumVista explores constructive and destructive interference.'}</p>
            <p>{zh ? '一群飞鸟，如何一同转向？落日下的鸟群切入 ApexCluster 工作区，智能体分头接下 RoomDesk 的任务。' : 'How does a flock turn together? Birds turn above a city. In the ApexCluster workspace, several agents share the RoomDesk build.'}</p>
            <p>{zh ? '一页书，能变成一堂课吗？纸莲盛开，画面进入伴学空间。调节散热与恒温补偿，让温度回到安全区间。镜头回到日蚀下的湖岸。' : 'Can a page become a lesson? A paper lotus opens. In Companion Space, a student brings the temperature into the target range. The eclipse returns.'}</p>
            <p>{zh ? '原创器乐配乐，无对白。管弦乐采样选自' : 'Original instrumental score, no dialogue. Orchestral samples from'} <a href="https://github.com/sgossner/VSCO-2-CE" target="_blank" rel="noreferrer">VSCO 2 CE</a> (CC0).</p>
          </div>
        </details>
        <a className="download" href={sources[quality]} download><Download size={16} /> {zh ? '下载影片' : 'Download'}</a>
      </div>
    </Modal>
  );
}
