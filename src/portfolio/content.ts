import type { Locale } from '../types/site';

export const profile = 'https://github.com/Johnson-Durui';
export const site = 'https://johnson-durui.github.io';
export const filmAssets = './media/blink/72/';
/** What search engines show. index.html starts with the Chinese one. */
export const summary = {
  zh: 'Johnson Du 的个人站。桌上放着六件东西，点哪件就打开哪件：会画图、会追问的老师，AI 写代码的收据，量子计算机打不开的锁，先关门想、再上桌谈的圆桌，一道推一下就可能翻过来的难题，还有一朵住着人的压花。72 秒短片《瞬息之间》从一次眨眼开始。',
  en: 'The personal site of Johnson Du. Six things lie on a table, and each one opens: a teacher who draws and asks back, a receipt for code an AI wrote, a lock a quantum computer cannot pick, five closed rooms round a table, a hard choice that one fact can turn around, and a pressed flower with someone living in it.',
} as const;
export const filmTitle = { zh: '瞬息之间', en: 'In an Instant' } as const;

export const nav = [
  { id: 'flagships', zh: '精选作品', en: 'Work' },
  { id: 'quantum', zh: '互动实验室', en: 'Lab' },
  { id: 'projects', zh: '项目索引', en: 'Projects' },
  { id: 'method', zh: '关于我', en: 'About' },
] as const;

export const shots = [
  { frame: 0, firstCue: 0, start: 0, end: 8, zh: '眨眼', en: 'Blink',
    line: { zh: '观星的人伸手指向海上的光圈。眼睛睁开，水滴落下，涟漪里泛起颜色。',
      en: 'A stargazer reaches for a ring of light above the sea. An eye opens. A drop falls, sending ripples through a wash of color.' } },
  { frame: 1, firstCue: 3, start: 8, end: 18, zh: '花开', en: 'Bloom',
    line: { zh: '低温量子实验台的金色线缆逐渐清晰。氢原子的电子云展开四瓣，光点汇成一朵花，花瓣化作水母的伞。',
      en: 'Golden wires come into focus on a cryogenic quantum testbed. The four lobes of a hydrogen orbital echo the petals of a flower, then the bell of a jellyfish.' } },
  { frame: 2, firstCue: 5, start: 18, end: 28, zh: '逐浪', en: 'Drift',
    line: { zh: '鱼群转向，鲸游向水面。冲浪者穿过浪花。海浪涌向冰岛的雪山，几块浮冰在蓝绿色的湖水中漂过。海面一闪，月亮从地球前方经过。',
      en: 'A school of fish turns. A whale rises and a surfer slips through a wave. Beyond the surf lie the snowy peaks of Iceland. Ice drifts on a turquoise lagoon. The sea flashes gold and the Moon crosses the face of Earth.' } },
  { frame: 3, firstCue: 6, start: 28, end: 52, zh: '转弯', en: 'The Turn',
    line: { zh: '极光掠过地球边缘，又在树梢上空铺开。大片雪花飘过路灯。车灯划过桥面，烟火照亮江面，灯笼下满街都是人。鸟群转弯，铅笔把飞行的弧线描在纸上。纸上的小箭头标出鸟如何让开一点空间，跟着身边的鸟一起转向。指尖落到键盘上，模拟的 2,048 只鸟迎风升起，转向远山。',
      en: 'An aurora curls around Earth and ripples above the treetops. Large snowflakes drift past a streetlight. Cars cross a bridge. Fireworks spread over the water and crowds fill a lantern-lit street. As a flock turns, a pencil traces its flight path. Small arrows show how birds leave room for their neighbors and turn together. Fingers press the keys. In a simulation, 2,048 birds rise and turn toward the mountains.' } },
  { frame: 4, firstCue: 13, start: 52, end: 72, zh: '交给你', en: 'Yours',
    line: { zh: '手离开水面，一滴水升起，又落下。眼睛闭上，18 张照片与 9 个实拍片段随着弦乐加速闪过。三角洲的河道接上叶脉，旋转的唱片接上陶轮，手掌贴上雨中的玻璃，画面切到水里的泳者。眼睛睁开，蓝色和金色的浪头向上卷起，在天空汇成虹膜。Johnson Du 的名字和片名《' + filmTitle.zh + '》浮现。',
      en: 'A hand lifts from the surface. A drop rises and falls. The eye closes. Eighteen photographs and nine live-action glimpses flick past as the strings accelerate. The branches of a river delta match the veins of a leaf. A spinning record gives way to a potter’s wheel, and a hand against wet glass gives way to a swimmer. The eye opens. Blue and gold waves curl up into an iris in the sky. The name Johnson Du appears above the title, ' + filmTitle.en + '.' } },
] as const;
export const duration = shots[shots.length - 1].end;
export const flockAt = 47.7;
export const blinkAt = 57.4;
export const irisAt = 65.8;
export const signatureAt = 69;

export function shotAt(time: number) {
  return shots.find(shot => time < shot.end) ?? shots[shots.length - 1];
}

// Title and credit times use 30 ticks per second, shared by both frame rates.
export const cues = [
  { start: 55, end: 103, zh: '眨一下眼。', en: 'Blink.' },
  { start: 108, end: 181, zh: '我把这一瞬放慢了。', en: 'I slowed that instant down.' },
  { start: 190, end: 237, zh: '你看，光在流动。', en: 'See how the light flows.' },
  { start: 288, end: 360, zh: '点越密，越可能找到电子。', en: 'Look for the electron where the dots cluster.' },
  { start: 369, end: 447, zh: '我看见了花瓣。', en: 'I see petals.' },
  { start: 544, end: 615, zh: '我爱看鱼群转弯。', en: 'I love watching a school of fish turn.' },
  { start: 942, end: 1015, zh: '天黑了，人间亮了。', en: 'Night falls. The streets light up.' },
  { start: 1028, end: 1116, zh: '鸟群转弯，像水里的鱼。', en: 'Above me, birds turn just like fish.' },
  { start: 1125, end: 1209, zh: '我画下几只鸟的航线。', en: 'I sketch a few flight paths.' },
  { start: 1214, end: 1284, zh: '靠得太近，就让一让。', en: 'Leave a little room.' },
  { start: 1289, end: 1363, zh: '跟着身边的鸟转向。', en: 'Turn with the birds nearby.' },
  { start: 1370, end: 1430, zh: '我把它写成代码。', en: 'I put that into code.' },
  { start: 1463, end: 1547, zh: '整片天空，转了个弯。', en: 'The whole sky turns.' },
  { start: 1563, end: 1622, zh: '我轻轻碰了一下水。', en: 'I touch the water.' },
  { start: 1625, end: 1717, zh: '下一圈涟漪，等你来画。', en: 'The next ripple is yours.' },
] as const;

export const credits = [
  { start: 240, end: 285, zh: '低温量子实验台 · NIST', en: 'Cryogenic quantum testbed · NIST' },
  { start: 285, end: 360, zh: '氢原子 3dxy · 概率模拟', en: 'Hydrogen 3dxy · Simulation' },
  { start: 722, end: 840, zh: 'NASA/NOAA', en: 'NASA/NOAA' },
  { start: 840, end: 870, zh: '国际空间站 · NASA', en: 'ISS · NASA' },
  { start: 1431, end: 1560, zh: '2,048 只鸟 · 群集模拟', en: '2,048 birds · Flocking simulation' },
] as const;

function lineAt<T extends { start: number; end: number }>(lines: readonly T[], seconds: number) {
  const frame = Math.floor(seconds * 30 + 0.0001);
  return lines.find(({ start, end }) => frame >= start && frame < end);
}

// A sentence can lead a cut. Keep complete sentences together in the transcript.
export function cuesFor(shot: typeof shots[number]) {
  return cues.slice(shot.firstCue, shots[shot.frame + 1]?.firstCue);
}

export const cueAt = (seconds: number) => lineAt(cues, seconds);
export const creditAt = (seconds: number) => lineAt(credits, seconds);

export function initialLocale(): Locale {
  const selected = new URLSearchParams(location.search).get('lang');
  if (selected === 'en' || selected === 'zh') return selected;
  try {
    const saved = localStorage.getItem('jd.language');
    if (saved === 'en' || saved === 'zh') return saved;
  } catch { /* Private browsing */ }
  return navigator.languages.some(tag => /^zh\b/i.test(tag)) ? 'zh' : 'en';
}

// Every visit opens on the 72-second film. It asks for sound, plays muted where the
// browser refuses, and hands over to the live sea. Set this to false to open on the sea, with the film behind its button.
// index.html paints the first frame before scripts load, so swap its sky plates
// for the return plates to match.
export const filmFirst: boolean = true;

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
  const seen = resources.filter(r => r.transferSize && r.encodedBodySize >= 65536 && r.responseEnd > r.responseStart);
  if (!seen.length) return downlink ?? 10;
  // What was just measured beats the hint. Safari and Firefox give none, and Chrome's is an old average capped at 10.
  // Files fetched side by side share the line, so also count them together.
  const span = Math.max(...seen.map(r => r.responseEnd)) - Math.min(...seen.map(r => r.responseStart));
  const together = seen.reduce((sum, r) => sum + r.encodedBodySize, 0) * .008 / span;
  return Math.max(together, ...seen.map(r => r.encodedBodySize * .008 / (r.responseEnd - r.responseStart)));
}

type Conditions = Pick<ReturnType<typeof viewingConditions>, 'tall' | 'lean' | 'downlink' | 'conserve'>;

export function introFile({ tall, lean, conserve, downlink }: Conditions, width: number, resources: readonly Transfer[]) {
  const rate = availableMbps(downlink, resources);
  const lite = conserve || rate < (tall ? 3 : 2.65);
  if (tall) return lite ? 'intro-540-tall.mp4' : 'intro-tall.mp4';
  if (lite) return 'intro-540.mp4';
  return !lean && width >= 960 && rate >= 7 ? 'intro.mp4' : 'intro-small.mp4';
}

/** The next smaller file with the same framing, for a line that turns out slower than it looked. */
export const lighterIntro: Readonly<Record<string, string>> = {
  'intro.mp4': 'intro-small.mp4',
  'intro-small.mp4': 'intro-540.mp4',
  'intro-tall.mp4': 'intro-540-tall.mp4',
};

export function is4kQuality(value: unknown): value is '4k120' | '4k120-lite' {
  return value === '4k120' || value === '4k120-lite';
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
