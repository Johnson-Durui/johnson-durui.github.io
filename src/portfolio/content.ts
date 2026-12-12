import type { Locale } from '../types/site';

export const profile = 'https://github.com/Johnson-Durui';
export const site = 'https://johnson-durui.github.io';

export const nav = [
  { id: 'flagships', zh: '精选作品', en: 'Work' },
  { id: 'quantum', zh: '互动实验室', en: 'Lab' },
  { id: 'projects', zh: '项目索引', en: 'Projects' },
  { id: 'method', zh: '关于我', en: 'About' },
] as const;

export const shots = [
  { frame: 0, start: 0, end: 8, zh: '眨眼', en: 'Blink',
    line: { zh: '观星的人伸手指向海上的光圈。眼睛睁开，水滴落下，涟漪里泛起颜色。',
      en: 'A stargazer reaches for a ring of light above the sea. An eye opens. A drop falls, sending ripples through a wash of color.' } },
  { frame: 1, start: 8, end: 18, zh: '花开', en: 'Bloom',
    line: { zh: '九道玻璃环彼此穿过。光点聚成花苞，花瓣展开，水母舒展身体。',
      en: 'Nine glass rings turn through each other. Points of light form a bud. Its petals open into the bell of a jellyfish.' } },
  { frame: 2, start: 18, end: 28, zh: '同梦', en: 'Drift',
    line: { zh: '鱼群转向，鲸游向水面。冲浪者穿过浪花。海面一闪，月亮从地球前方经过。',
      en: 'A school of fish turns. A whale rises, a surfer glides through a wave, and sunlight scatters on the sea. The Moon crosses the face of Earth.' } },
  { frame: 3, start: 28, end: 44, zh: '回望', en: 'Return',
    line: { zh: '鸟群、花心、镜头和唱片围绕同一个圆心接连闪过。手指离开水面，海上的光圈再次出现。画面落在 Johnson Du 的名字上。',
      en: 'Birds, flowers, a lens and a spinning record share a center. A hand lifts out of the water. The ring of light returns over the sea beside the name Johnson Du.' } },
] as const;
export const duration = 44;
export const signatureAt = 40.6;

export function shotAt(time: number) {
  return shots.find((shot) => time < shot.end) ?? shots[3];
}

// Frame boundaries keep the two languages in sync with the 30 fps master.
export const cues = [
  { start: 55, end: 103, zh: '眨一下眼。', en: 'Blink.' },
  { start: 108, end: 176, zh: '你错过了什么？', en: 'What did you miss?' },
  { start: 195, end: 275, zh: '一滴水', en: 'A drop of water' },
  { start: 325, end: 412, zh: '开出了花。', en: 'came into bloom.' },
  { start: 538, end: 595, zh: '一群鱼', en: 'A school of fish' },
  { start: 600, end: 653, zh: '做了同一个梦。', en: 'shared a single dream.' },
  { start: 1087, end: 1145, zh: '有些瞬间，', en: 'There are moments' },
  { start: 1149, end: 1218, zh: '我想再看一遍。', en: 'I want to see again.' },
] as const;

export function cueAt(seconds: number) {
  const frame = Math.floor(seconds * 30 + 0.0001);
  return cues.find(({ start, end }) => frame >= start && frame < end);
}

export function initialLocale(): Locale {
  const selected = new URLSearchParams(location.search).get('lang');
  if (selected === 'en' || selected === 'zh') return selected;
  try { return localStorage.getItem('jd.language') === 'en' ? 'en' : 'zh'; }
  catch { return 'zh'; }
}

interface Network { saveData?: boolean; effectiveType?: string; downlink?: number }
export function viewingConditions() {
  const network = (navigator as Navigator & { connection?: Network }).connection;
  const conserve = network?.saveData || /2g/.test(network?.effectiveType || '');
  const lean = conserve || network?.effectiveType === '3g' || (network?.downlink ?? 10) < 1.35;
  return { conserve, lean, downlink: network?.downlink, tall: matchMedia('(aspect-ratio < 1/1)').matches };
}

type Transfer = Pick<PerformanceResourceTiming, 'transferSize' | 'encodedBodySize' | 'responseStart' | 'responseEnd'>;

// Fall back to observed transfers on a cold connection. Tiny or cached files
// are not representative of the bandwidth available for continuous playback.
function availableMbps(downlink: number | undefined, resources: readonly Transfer[]) {
  let rate = downlink ?? 10;
  for (const { transferSize, encodedBodySize, responseStart, responseEnd } of resources) {
    if (!transferSize || encodedBodySize < 65536 || responseEnd <= responseStart) continue;
    rate = Math.max(rate, encodedBodySize * .008 / (responseEnd - responseStart));
  }
  return rate;
}

type Conditions = Pick<ReturnType<typeof viewingConditions>, 'tall' | 'lean' | 'downlink' | 'conserve'>;

export function introFile({ tall, lean, conserve, downlink }: Conditions, width: number, resources: readonly Transfer[]) {
  const rate = availableMbps(downlink, resources);
  const lite = conserve || rate < (tall ? 3 : 2.65);
  if (tall) return lite ? 'intro-540-tall.mp4' : 'intro-tall.mp4';
  if (lite) return 'intro-540.mp4';
  return !lean && width >= 960 && rate >= 7 ? 'intro.mp4' : 'intro-small.mp4';
}

export function filmQuality({ tall, lean, downlink }: Conditions, width: number, resources: readonly Transfer[]) {
  const rate = availableMbps(downlink, resources);
  if (tall) {
    if (lean || rate < 3.1) return 'tall540';
    return rate >= 5.8 ? 'vertical' : 'tall720';
  }
  if (lean || rate < 3.5) return '540';
  return width >= 980 && rate >= 7 ? '1080' : '720';
}

export function hasBuffer(video: HTMLVideoElement, seconds = 2) {
  // Some browsers stop preloading until play() even when preload is set to auto.
  if (video.networkState === video.NETWORK_IDLE && video.readyState >= video.HAVE_FUTURE_DATA) return true;
  const end = Math.min(video.currentTime + seconds, video.duration - .08);
  const ranges = video.buffered;
  for (let i = 0; i < ranges.length; i++) {
    if (ranges.start(i) <= video.currentTime && ranges.end(i) >= end) return true;
  }
  return false;
}
