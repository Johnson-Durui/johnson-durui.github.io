import { profile, site } from './content';
import type { Translation } from './projects';

const text = (zh: string, en: string): Translation => ({ zh, en });

/** The order of the light layers. The night comes first, then one lamp per object. */
export const layers = ['night', 'glass', 'receipt', 'plate', 'rooms', 'saddle', 'flower'] as const;

/** The layers that show writing. They exist in two languages. */
export const written: ReadonlySet<string> = new Set(['night', 'receipt', 'flower']);

/** The brightest value of each layer, by which it was divided when it was saved. Written by the render script. */
export const scales = {
  wide: [1.094, 1.121, .813, .488, 2.2, 1.62, .908],
  tall: [1.096, .85, .814, .557, 2.2, 1.558, .907],
} as const;

interface Thing {
  slug: string;
  name: Translation;
  line: Translation;
  /** What lies on the table, for people who cannot see the picture. */
  thing: Translation;
  href: string;
}

export const things: readonly Thing[] = [
  {
    slug: 'Companion-Space',
    name: text('伴学空间', 'Companion Space'),
    line: text('把你看不懂的那一页，交给一位会画图、会追问、会记得你哪里没懂的老师。',
      'Hand the page you are stuck on to a teacher who draws, asks back, and remembers what you did not get.'),
    thing: text('一支铅笔斜插在水杯里，看上去折断了', 'a pencil that looks broken in a glass of water'),
    href: site + '/Companion-Space/',
  },
  {
    slug: 'ApexCluster',
    name: text('ApexCluster', 'ApexCluster'),
    line: text('多智能体协作编程工作台：不同厂商的模型在隔离副本里分工写代码、换另一家交叉审查，并在干净环境重跑测试、打出收据。',
      'Multi-agent coding workbench: models from different vendors split work in isolated worktrees, cross-review across vendors, and print a clean-room test receipt.'),
    thing: text('一张热敏纸收据', 'a till receipt'),
    href: site + '/ApexCluster/',
  },
  {
    slug: 'QuantumVista-QShield',
    name: text('矛与盾', 'Spear & Shield'),
    line: text('旧锁里藏着一条直线，量子计算机一眼就能看见。拿尺子量一量，再看新锁怎么把它藏起来。',
      'An old lock hides a straight line, and a quantum computer sees it at a glance. Measure it, then see how a new lock hides it.'),
    thing: text('一块照相底片，光点排成斜线', 'a photographic plate with points of light in slanted rows'),
    href: site + '/QuantumVista-QShield/',
  },
  {
    slug: 'tuiyanju',
    name: text('推演局', 'Tuiyanju'),
    line: text('有些话，上了桌就没人说了。先让每个人关起门来想，再请他们坐到一起。',
      'Some things go unsaid once everyone is at the table. So let each one think behind a closed door first.'),
    thing: text('纸模型：五个亮着灯的小房间围着一张圆桌', 'a card model of five lit rooms around one table'),
    href: site + '/tuiyanju/',
  },
  {
    slug: 'Cognitive-Lagrange-Point',
    name: text('认知拉格朗日点', 'Cognitive Lagrange Point'),
    line: text('拿不定主意的时候，问清一件事，答案就可能翻过来。它帮你找出该先问哪一件。',
      'One fact can turn a hard choice around. This finds out which one to ask about first.'),
    thing: text('一颗钢珠停在两个深坑之间的山脊上', 'a steel ball resting on the ridge between two wells'),
    href: site + '/Cognitive-Lagrange-Point/',
  },
  {
    slug: 'heartfinding-2',
    name: text('寻心', 'HeartFinding'),
    line: text('答七个问题，得到一张压花卡片。这张图里，住着一个人。',
      'Answer seven questions and get a pressed flower. Someone lives inside the picture.'),
    thing: text('一张压着七瓣花的纸', 'a sheet of paper with a pressed flower of seven petals'),
    href: site + '/heartfinding-2/',
  },
];

export const sourceOf = (thing: Thing) => profile + '/' + thing.slug;
