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
    description: text('给 AI 写的代码打一张收据，再让没写代码的那一个来验收。', 'Prints a receipt for code written by an AI, and lets another one that did not write it do the checking.'),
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
    description: text('几位 AI 成员先各自写下判断，谁也看不见谁，再上桌辩论。谁改了主意、为什么改，都记下来。', 'Several AI members write down their view before seeing anyone else’s, then debate. Who changed their mind, and why, stays on record.'),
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
    type: text('多智能体指挥系统', 'Multi-agent command OS'),
    stack: 'TypeScript · Fabel DAG · Git Worktrees',
    story: text(
      '面向 6 大前沿实验室与 18 个模型的本地优先指挥操作系统。智能体在各自独立的 Git Worktree 中并行开发，你可以沿 Fabel 协作拓扑追踪每条分派、在流式终端与分栏 Diff 中逐行把关。',
      'A local-first command OS coordinating 18 models across six frontier labs. Agents build in isolated Git worktrees while you trace task topology on a Fabel DAG, monitor streaming terminals, and review split diffs line by line.',
    ),
    demo: site + '/ApexCluster/',
    action: text('打开在线指挥台', 'Open live console'),
    extra: site + '/ApexCluster/demo-project/',
    extraAction: text('试用交付成果 RoomDesk', 'Try RoomDesk build'),
    shot: text('RoomDesk 多角色任务分派回放', 'Delegating the RoomDesk build'),
    transcript: text(
      '指挥台完整回放会议室预约工具 RoomDesk 的协作构建过程。高亮连线展示主控节点如何并行分派架构、实现、独立验收与审查，并汇总到可交互预览。',
      'Replays a recorded multi-agent build of RoomDesk. Highlighted graph paths trace parallel dispatch from lead orchestration through implementation, independent verification, and review.',
    ),
    highlights: [
      {
        title: text('6 大实验室与 18 模型统一调度', '6 frontier labs, 18 models'),
        detail: text('跨模型编排不同专长席位，按任务复杂度分配思考档位，零云端锁定。', 'Assign specialized roles across six frontier providers with per-seat reasoning levels and zero cloud lock-in.'),
      },
      {
        title: text('Git Worktree 物理隔离与分栏审查', 'Isolated Git worktrees & split diffs'),
        detail: text('每个执行席位在独立分支工作区编写与测试，改动一目了然、随时回滚。', 'Each seat edits and tests inside its own Git worktree with side-by-side diff inspection before merge.'),
      },
      {
        title: text('五维融合工作台', 'Five-pane unified workbench'),
        detail: text('整合协作拓扑、代码 Diff、流式终端、实时预览与 6-Lab 共享记忆矩阵。', 'Unifies live DAG topology, diff review, streaming terminals, live preview, and a shared memory matrix.'),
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
