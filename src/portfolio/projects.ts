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
    description: text('装在自己电脑上的一对一课堂。交给它一份教材，19 位导师里挑一位，一页一页讲给你听。', 'A one-to-one classroom on your own computer. Hand it a textbook, pick one of 19 tutors, and go through it page by page.'),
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
    name: text('推演局', 'Deduction Room'),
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
    type: text('本地优先 AI 教育', 'Local-first AI education'),
    stack: 'React · FastAPI · SQLite · Apache-2.0',
    story: text(
      '把自己的 PDF 与课件带进一对一 AI 课堂，从 19 位原创导师中任选一位同行。读到热平衡时直接拨动散热风阀观察曲线变化，更有 86 秒双语宣传片《光的另一端》串联 19 位导师与交互光学实验。',
      'Bring your own PDFs and slides into a one-to-one AI classroom guided by 19 original tutors. Adjust valves live inside playable physics worlds, and watch the 86-second bilingual film The Other End of Light featuring all 19 tutors.',
    ),
    demo: site + '/Companion-Space/demo/',
    action: text('进入零密钥示范课', 'Try zero-key demo'),
    extra: site + '/Companion-Space/film/?play=1',
    extraAction: text('观看《光的另一端》01:26', 'Watch The Other End of Light (01:26)'),
    shot: text('纪明歌的热平衡交互课堂', 'Thermal balance lab with Ji Mingge'),
    transcript: text(
      '零密钥示范课无需安装即可在浏览器运行。两次微调散热风阀、两次开启恒温补偿后，核心温度稳定在 56°C 目标区间内，并支持自由切换 5 套游戏画风与 7 位试演导师。',
      'This zero-API-key demo runs directly in the browser. Two cooling adjustments and two compensation steps hold the thermal core at 56°C inside the target band across switchable visual styles and tutors.',
    ),
    highlights: [
      {
        title: text('《光的另一端》86 秒双语短片', 'The Other End of Light (86s film)'),
        detail: text('从水中的折断铅笔走到天文台与海底光缆，片尾集结全部 19 位原创导师，附折射与光谱交互实验。', 'Follows a single question from desk to observatory and subsea fiber, ending with all 19 tutors plus two interactive optics labs.'),
      },
      {
        title: text('19 位导师与 5 类可玩白板世界', '19 tutors & 5 playable whiteboard worlds'),
        detail: text('逐页讲解自带教材，将公式转成动态平衡台、流路节点网等可操作实验，配合 FSRS 间隔复习。', 'Slide-by-slide teaching paired with five interactive simulation archetypes, five visual themes, and FSRS spaced repetition.'),
      },
      {
        title: text('本地优先与零遥测隐私架构', 'Local-first privacy architecture'),
        detail: text('React + FastAPI + SQLite 全量运行在 127.0.0.1，加密存储密钥，支持本地模型与可选语音驱动。', 'Runs locally via React, FastAPI, and SQLite with an encrypted vault, supporting Ollama, cloud APIs, and optional local TTS.'),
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
