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
  { frame: 0, target: 'flagships', action: { zh: '探索作品', en: 'Explore work' }, start: 0, end: 8, zh: '初光', en: 'First Light',
    line: { zh: '我用代码探索量子世界，\n也为学习与协作设计 AI 工具。', en: 'I explore quantum systems and build AI tools for learning and collaboration.' } },
  { frame: 1, target: 'quantum', action: { zh: '动手做实验', en: 'Try the lab' }, start: 8, end: 16, zh: '叠加', en: 'Superposition',
    line: { zh: '我用 QuantumVista 模拟量子态，\n观察它如何变化。', en: 'With QuantumVista, I simulate how quantum states change.' } },
  { frame: 2, target: 'flagship-apex-cluster', action: { zh: '查看协作', en: 'See the team' }, start: 16, end: 24, zh: '群飞', en: 'In Concert',
    line: { zh: '在 ApexCluster 里，多个智能体\n分头写代码，交叉审查。', en: 'In ApexCluster, agents work in parallel and review each other’s code.' } },
  { frame: 3, target: 'flagship-companion-space', action: { zh: '走进课堂', en: 'See the class' }, start: 24, end: 36, zh: '绽放', en: 'In Bloom',
    line: { zh: '在伴学空间里，一页课本\n可以变成一场亲手做的实验。', en: 'Companion Space turns a page of your textbook into a hands-on experiment.' } },
] as const;
export const duration = 36;
export function shotAt(time: number) {
  return shots.find((shot) => time < shot.end) ?? shots[3];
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

// The 1080p cut averages 6.14 Mbps. A cold network estimate can be pessimistic,
// so also consider substantial, uncached transfers that this page already made.
export function canStreamFullHD(downlink: number | undefined, resources: readonly Transfer[]) {
  const requiredMbps = 7;
  if (downlink === undefined || downlink >= requiredMbps) return true;
  return resources.some(({ transferSize, encodedBodySize, responseStart, responseEnd }) => {
    if (!transferSize || encodedBodySize < 65536 || responseEnd <= responseStart) return false;
    return encodedBodySize * 8 / (responseEnd - responseStart) / 1000 >= requiredMbps;
  });
}

export function hasBuffer(video: HTMLVideoElement) {
  // Some browsers stop preloading until play() even when preload is set to auto.
  if (video.networkState === video.NETWORK_IDLE && video.readyState >= video.HAVE_FUTURE_DATA) return true;
  const end = Math.min(video.currentTime + 2, video.duration - .08);
  const ranges = video.buffered;
  for (let i = 0; i < ranges.length; i++) {
    if (ranges.start(i) <= video.currentTime && ranges.end(i) >= end) return true;
  }
  return false;
}
