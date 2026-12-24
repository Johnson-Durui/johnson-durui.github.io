import { profile, site } from './content';

export type Translation = { zh: string; en: string };
const text = (zh: string, en: string): Translation => ({ zh, en });
type Category = 'learning' | 'agents' | 'quantum' | 'personal';

export const categories = {
  all: text('全部', 'All'),
  learning: text('学习', 'Learning'),
  agents: text('智能体', 'Agents'),
  quantum: text('量子', 'Quantum'),
  personal: text('个人工具', 'Personal'),
};

interface Project {
  slug: string;
  name: Translation;
  topic: Category;
  language: string;
  description: Translation;
}

export const projects = [
  {
    slug: 'Companion-Space',
    name: text('伴学空间', 'Companion Space'),
    topic: 'learning',
    language: 'Python · React',
    description: text('哪一页看不懂，就交给老师。19 位导师里挑一位，先问你怎么想，再边画边讲，最后换你来讲。', 'Hand over the page you are stuck on and pick one of 19 teachers. They ask what you think, draw while they explain, and let you explain it back.'),
  },
  {
    slug: 'ApexCluster',
    name: text('ApexCluster', 'ApexCluster'),
    topic: 'agents',
    language: 'TypeScript',
    description: text('多智能体协作编程工作台：不同厂商的模型在隔离副本里分工写代码、换另一家交叉审查，并在干净环境重跑测试、打出收据。', 'Multi-agent coding workbench: models from different vendors split work in isolated worktrees, cross-review across vendors, and print a clean-room test receipt.'),
  },
  {
    slug: 'law-exam-atlas',
    name: text('法硕真题关系网', 'Law Exam Atlas'),
    topic: 'learning',
    language: 'JavaScript',
    description: text('从一道错题出发，找到历年考过的同类题。1,579 道真题、80 个考点，断网也能用。', 'Starts from one wrong answer and finds the similar questions of past years. 1,579 questions, 80 concepts, works offline.'),
  },
  {
    slug: 'QuantumVista-QShield',
    name: text('矛与盾', 'Spear & Shield'),
    topic: 'quantum',
    language: 'C++20 · Python',
    description: text('一边是会拆锁的量子仿真器，一边是它拆不开的新锁。都用 C++20 从头写成。', 'On one side a quantum simulator that picks locks, on the other the new locks it cannot pick. Both written from scratch in C++20.'),
  },
  {
    slug: 'Cognitive-Lagrange-Point',
    name: text('认知拉格朗日点', 'Cognitive Lagrange Point'),
    topic: 'personal',
    language: 'Python',
    description: text('把一个两难里还不知道的事一件件列出来，逐件假设一遍，看哪一件能让天平翻过来。', 'Lists what you do not know yet about a hard choice, supposes each thing both ways, and shows which one would tip the balance.'),
  },
  {
    slug: 'tuiyanju',
    name: text('推演局', 'Tuiyanju'),
    topic: 'agents',
    language: 'Python',
    description: text('把一件有争议的事交给几个各有得失的人：先关起门来各说各的，再坐到一张桌上说，散场后单独再问一遍。你会看见桌上缺了哪一块。', 'Puts a contested question to a few people who each stand to gain or lose: first behind closed doors, then at one table, then alone again. You see what the table never heard.'),
  },
  {
    slug: 'Meta-Dev-Agent',
    name: text('Meta-Dev-Agent', 'Meta-Dev-Agent'),
    topic: 'agents',
    language: 'Python',
    description: text('几个 AI 角色接力写代码，写完自己测，测出错自己改。', 'Several AI roles write code in relay, test it themselves and mend what fails.'),
  },
  {
    slug: 'viralforge-ai',
    name: text('智营指挥舱', 'ViralForge'),
    topic: 'agents',
    language: 'Python',
    description: text('给它一个卖点和一笔预算，七个角色接力写出各渠道文案、预算分配和投放日程。', 'Give it a selling point and a budget. Seven roles take turns writing the copy, splitting the budget and planning the launch.'),
  },
  {
    slug: 'heartfinding-2',
    name: text('寻心', 'HeartFinding'),
    topic: 'personal',
    language: 'Python',
    description: text('七个问题写出一个人，画成一朵七瓣的压花。图片里带着角色卡，别的软件也能打开。', 'Seven questions write a person and press a flower of seven petals. The picture carries a character card that other apps can open.'),
  },
] as const satisfies readonly Project[];

export const repoUrl = (project: Project) => profile + '/' + project.slug;

export interface Highlight {
  title: Translation;
  detail: Translation;
}

export const featured = [
  {
    ...projects[0],
    anchor: 'flagship-companion-space',
    media: 'companion',
    type: text('一对一课堂，装在自己的电脑上', 'One-to-one lessons on your own computer'),
    stack: 'Python · FastAPI · React · SQLite · Apache-2.0',
    story: text(
      '把看不懂的那一页交给老师，圈出卡住的地方。老师先不讲，先问你是怎么想的，再从你说错的那半句开始，一笔一笔画在白板上。最后换你来讲，讲得出来才算懂了。',
      'Hand the page you are stuck on to a teacher and mark the spot. The teacher asks what you think before explaining anything, starts from the half-sentence that went wrong, and draws it stroke by stroke on a whiteboard. At the end it is your turn to explain.',
    ),
    demo: site + '/Companion-Space/',
    action: text('旁听一堂真实的课', 'Sit in on a real lesson'),
    extra: site + '/Companion-Space/film/?play=1',
    extraAction: text('看短片《光的另一端》01:26', 'Watch The Other End of Light (01:26)'),
    shot: text('99% 准的检测，阳性怎么才 16.7%？', 'The test is 99% accurate. Why only 16.7%?'),
    transcript: text(
      '学生以为检测 99% 准，查出阳性就有 99% 的可能真有病。老师先接住这句话，再把一万个人画在白板上，看阳性的人都从哪儿来。课由 Claude Opus 5.6 在 2026 年 12 月 23 日讲，只录了一遍。学生也由同一个模型扮演，事先让他带着这个误会来，老师并不知道。画面是两倍速。',
      'The learner believes that a 99% accurate test means a 99% chance of being ill. The teacher takes up that very sentence, then draws ten thousand people on the board to see where the positives come from. Taught by Claude Opus 5.6 on 23 December 2026, in one take. The same model played the learner and was told to bring this mistake; the teacher did not know. Shown at double speed.',
    ),
    highlights: [
      {
        title: text('从你说的那句话开始', 'It starts from what you said'),
        detail: text('你答错了，老师先引用你的原话，再指出从哪半句开始岔开。', 'When you get it wrong, the teacher quotes your own words first, then shows where they part from the page.'),
      },
      {
        title: text('讲到哪里，画到哪里', 'Drawn while it is explained'),
        detail: text('光路、图形、算式一步一步出现在白板上，和话说到的地方对得上。', 'Rays, shapes and sums appear on the board step by step, in time with the words.'),
      },
      {
        title: text('记得你哪里没懂', 'It remembers what you did not get'),
        detail: text('你带来的误会、你自己的总结和没做的那道题都留着，明天接着来。', 'The mistake you came with, your own summary and the question left over are kept for tomorrow.'),
      },
    ] as readonly Highlight[],
  },
  {
    ...projects[1],
    anchor: 'flagship-apex-cluster',
    media: 'apex',
    type: text('多智能体协作编程工作台', 'Multi-agent coding workbench'),
    stack: 'TypeScript · Node.js · Git · MIT',
    story: text(
      '不同厂商的模型在各自隔离的副本里分工写代码，写的和审的不能是同一家。每次交活，ApexCluster 不听模型自己怎么说：把代码原样复制到干净地方重跑检查，再打印一张收据。跑了什么、结果怎样都在纸上，没过就退回去改。',
      'Models from different vendors split coding work in isolated worktrees, and the writer never checks its own code. On every handoff, ApexCluster does not take the AI\'s word for it: it copies the code to a clean place, runs the checks again, and prints a receipt. If a check fails, the work goes back.',
    ),
    demo: site + '/ApexCluster/',
    action: text('看它打印', 'Watch it print'),
    extra: site + '/ApexCluster/workbench.html',
    extraAction: text('试用工作台', 'Try the workbench'),
    shot: text('它说全部通过，收据盖上“退回”', '“All 30 tests pass.” Stamped: sent back'),
    transcript: text(
      '收据一行一行印出来：它说 30 项测试全部通过，实测 28 过、2 败，类型检查也没过，盖上“退回”。网页上接着会印出改好以后的第二张。这是写好的示例，没有调用模型。',
      'The receipt comes out line by line: the AI said that all 30 tests pass, yet 28 passed, 2 failed and the type check failed too, so it is stamped and sent back. On the page a second receipt follows after the repair. A scripted example, no model was called.',
    ),
    highlights: [
      {
        title: text('换个干净的地方重跑', 'Run again in a clean place'),
        detail: text('只有在你电脑上才跑得通的，在这里会露出来。', 'Whatever only works on your own machine shows up here.'),
      },
      {
        title: text('动过检查，也写在纸上', 'Changed checks are on the paper too'),
        detail: text('消失的、被跳过的、断言变少的测试，还有顺手改过的检查脚本，都会标出来。', 'Tests that vanished, were skipped or check less than before are marked, and so are edited check scripts.'),
      },
      {
        title: text('写的和查的不能是同一家', 'The writer does not check itself'),
        detail: text('在工作台里请另一家的模型来查。如果来自同一家，程序会直接拒绝。', 'In the workbench a model from another company does the checking. If both come from the same one, the program refuses.'),
      },
    ] as readonly Highlight[],
  },
  {
    ...projects[2],
    anchor: 'flagship-law-atlas',
    media: 'law',
    type: text('离线知识图谱', 'Offline knowledge graph'),
    stack: 'JavaScript · HTML5 Canvas · Zero Dependency',
    story: text(
      '用原生 HTML 与 Canvas 零外部依赖构建的法硕真题关系网，将 1,579 道历年真题、80 个核心考点与 5 条学科审题路线连成可缩放星图。从一道错题出发，立刻看清同一法理在不同年份的变式考法。',
      'A zero-dependency native HTML5 Canvas graph connecting 1,579 past legal exam questions, 80 core concepts, and five subject reasoning routes. Start from one missed question and trace every related variation across years.',
    ),
    demo: site + '/law-exam-atlas/',
    action: text('探索真题关系网', 'Explore exam graph'),
    extra: site + '/law-exam-atlas/study/',
    extraAction: text('进入冲刺工作台', 'Open study desk'),
    shot: text('沿学科与考点追踪历年真题', 'Tracing a subject across past papers'),
    transcript: text(
      '选中刑法等学科节点后，关联脉络高亮呈现出全部相关历年真题与考点簇，支持纯本地单文件离线检索与冲刺复盘。',
      'Selecting a subject node illuminates every linked question cluster and concept route, ready for instant offline filtering and exam drill sessions.',
    ),
    highlights: [
      {
        title: text('1,579 道真题 × 80 核心考点', '1,579 questions across 80 concepts'),
        detail: text('覆盖刑法、民法、法理、宪法与法制史五科真题脉络与 2027 备考考向。', 'Maps criminal, civil, jurisprudence, constitutional, and legal history questions with structured 2027 focus.'),
      },
      {
        title: text('零外部依赖纯离线运行', 'Zero-dependency offline design'),
        detail: text('原生 Canvas 流畅渲染 1,664 个节点与 2,865 条关系连线，打开即用。', 'Renders 1,664 nodes and 2,865 relationship edges smoothly in native Canvas without network dependencies.'),
      },
      {
        title: text('图谱浏览与冲刺工作台联动', 'Linked graph & study workbench'),
        detail: text('从宏观考点簇一键切入错题精练与五科审题路线复盘。', 'Jump directly from macro concept clusters into focused study drills and subject checklists.'),
      },
    ] as readonly Highlight[],
  },
] as const;

export type Feature = typeof featured[number];
