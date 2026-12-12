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
  description: Translation;
}

export const projects = [
  {
    slug: 'Companion-Space', name: text('伴学空间', 'Companion Space'), topic: 'learning',
    description: text('用自己的教材上一对一 AI 课。', 'One-to-one AI lessons built around your books.'),
  },
  {
    slug: 'ApexCluster', name: text('ApexCluster', 'ApexCluster'), topic: 'agents',
    description: text('编排智能体，在独立工作区完成开发与审查。', 'Coordinate coding and review in isolated worktrees.'),
  },
  {
    slug: 'law-exam-atlas', name: text('法硕真题关系网', 'Law Exam Atlas'), topic: 'learning',
    description: text('从一道法硕真题追踪相关考点与历年题目。', 'Trace legal concepts across past entrance exams.'),
  },
  {
    slug: 'QuantumVista-QShield', name: text('QuantumVista + QShield', 'QuantumVista + QShield'), topic: 'quantum',
    description: text('C++20 量子仿真与抗量子密码研究工具。', 'Quantum simulation and post-quantum cryptography in C++20.'),
  },
  {
    slug: 'Cognitive-Lagrange-Point', name: text('认知拉格朗日点', 'Cognitive Lagrange Point'), topic: 'personal',
    description: text('拆解两难选择，对比不同决定的后续行动。', 'Compare possible paths through a difficult decision.'),
  },
  {
    slug: 'tuiyanju', name: text('推演局', 'Tuiyanju'), topic: 'agents',
    description: text('让多个角色围绕同一问题分别推演，再上桌辩论。', 'Simulate a roundtable debate from opposing perspectives.'),
  },
  {
    slug: 'Meta-Dev-Agent', name: text('Meta-Dev-Agent', 'Meta-Dev-Agent'), topic: 'agents',
    description: text('模拟产品经理、开发与测试之间的交接。', 'Model handoffs between product, development and QA.'),
  },
  {
    slug: 'viralforge-ai', name: text('ViralForge AI', 'ViralForge AI'), topic: 'agents',
    description: text('由七个角色协作起草营销方案和渠道素材。', 'Seven agents draft a campaign and channel-specific materials.'),
  },
  {
    slug: 'heartfinding-2', name: text('7 步寻心', 'Heartfinding'), topic: 'personal',
    description: text('用七步对话设计角色，导出可复用的角色卡。', 'Design a character in seven steps and export a reusable card.'),
  },
] as const satisfies readonly Project[];

export const repoUrl = (project: Project) => profile + '/' + project.slug;

export const featured = [
  {
    ...projects[0], anchor: 'flagship-companion-space', media: 'companion',
    type: text('AI 教育', 'AI education'),
    story: text('把教材带进课堂，从 19 位 AI 导师中选一位。讲到热平衡时，试着调一调风阀，看看温度曲线怎么走。', 'Bring a textbook and choose from 19 AI tutors. In the heat lab, adjust a valve and watch the temperature change.'),
    demo: site + '/Companion-Space/demo/', action: text('进入示范课', 'Try a lesson'),
    extra: site + '/Companion-Space/film/?play=1', extraAction: text('看《一杯水里的物理课》', 'Watch the classroom film'),
    shot: text('纪明歌的热平衡实验', 'Thermal balance with Ji Mingge'),
    transcript: text('示范课使用预制内容。两次微调散热风阀，再两次开启恒温补偿，温度降到 56°C，连续三步保持在目标区间内。', 'In this prerecorded lesson, two cooling adjustments and two rounds of compensation lower the temperature to 56°C, holding it in the target band for three steps.'),
  },
  {
    ...projects[1], anchor: 'flagship-apex-cluster', media: 'apex',
    type: text('多智能体协作', 'Multi-agent systems'),
    story: text('把软件开发任务分给多个智能体。它们在独立工作区里编程，你可以沿着协作图查看分工，逐行审查改动。', 'Delegate a build to a team of agents. Follow the work across isolated worktrees and review the changes line by line.'),
    demo: site + '/ApexCluster/', action: text('打开指挥台', 'Open console'),
    extra: site + '/ApexCluster/demo-project/', extraAction: text('试用交付成果 RoomDesk', 'Try RoomDesk'),
    shot: text('RoomDesk 任务分派回放', 'Delegating the RoomDesk build'),
    transcript: text('指挥台回放会议室预约工具 RoomDesk 的开发记录。高亮连线展示任务如何从主节点分发到不同的执行角色。', 'The workspace replays a recorded build of RoomDesk, a room booking app. Highlighted paths show tasks moving from the lead to the other agents.'),
  },
  {
    ...projects[2], anchor: 'flagship-law-atlas', media: 'law',
    type: text('知识图谱', 'Knowledge graph'),
    story: text('把 1,579 道历年真题按科目与考点连起来。从一道错题出发，找到不同年份里同一个概念的其他问法。', 'Explore 1,579 exam questions by subject and concept. Start with a mistake and see how the same idea was tested in other years.'),
    demo: site + '/law-exam-atlas/', action: text('探索图谱', 'View graph'),
    extra: site + '/law-exam-atlas/study/', extraAction: text('进入学习工作台', 'Open study desk'),
    shot: text('从科目找到历年真题', 'Tracing a subject across past papers'),
    transcript: text('依次选中图谱中的科目节点，橙色连线标出相关真题，右侧显示当前科目的详情入口。', 'Selecting a subject highlights the corresponding questions in orange and reveals a link to the subject details.'),
  },
] as const;

export type Feature = typeof featured[number];
