export type Locale = 'zh' | 'en';

export interface LocalizedText {
  zh: string;
  en: string;
}

export type StageMode = 'bloch' | 'interferometry' | 'lattice';

export type FlowSlotId =
  | 'hero-quantum-core'
  | 'flagship-companion-space'
  | 'flagship-apex-cluster'
  | 'flagship-law-atlas'
  | 'quantum-vista-sim'
  | 'quantum-pqc-shield'
  | 'agent-lagrange-field'
  | 'method-studio-reel';

export type ProjectCategory =
  | 'quantum'
  | 'multi-agent'
  | 'ai-systems'
  | 'knowledge-systems';

export type VerificationStatus =
  | 'in-rd'
  | 'verified-public';

export interface QuantumTelemetryState {
  mode: StageMode;
  thetaRad: number;
  phiRad: number;
  coherence: number;
  latticeRank: number;
}

export interface LanguageShare {
  name: string;
  sharePct: number;
  color: string;
}

export interface SpecMetricBar {
  id: string;
  label: LocalizedText;
  valueDisplay: string;
  fillPct: number;
  unitNote: LocalizedText;
  accent: 'cyan' | 'gold';
}

export interface FlagshipArchTab {
  id: string;
  label: LocalizedText;
  headline: LocalizedText;
  summary: LocalizedText;
  bullets: LocalizedText[];
  metrics: SpecMetricBar[];
}

export interface CompanionBoardPreset {
  id: string;
  label: LocalizedText;
  expression: string;
  formulaKind: 'damped-wave' | 'parabola-shift' | 'fsrs-retention';
  paramName: string;
  paramRange: [number, number];
  paramStep: number;
  defaultValue: number;
  unit: string;
  tutorName: LocalizedText;
  tutorPhase: LocalizedText;
  boardNote: LocalizedText;
}

export interface ApexVelocityPoint {
  dayLabel: LocalizedText;
  dayIndex: number;
  stars: number;
  verifiedMilestone: boolean;
  annotation?: LocalizedText;
}

export interface ApexSeatAssignment {
  seat: string;
  weight: 'W4' | 'W3' | 'W2' | 'W1';
  model: string;
  vendor: string;
  role: LocalizedText;
  active: boolean;
}

export interface ApexRouterPreset {
  id: string;
  label: LocalizedText;
  promptSample: LocalizedText;
  routeBadge: string;
  gateFlow: LocalizedText[];
  seats: ApexSeatAssignment[];
  workerPool: string;
  verificationNote: LocalizedText;
}

export interface LawQueryPreset {
  id: string;
  query: string;
  matchedTitle: LocalizedText;
  matchMode: LocalizedText;
  subject: LocalizedText;
  reasoningPath: LocalizedText;
  deepLinkUrl: string;
}

export interface LawGraphCorpusStats {
  questions: number;
  topics: number;
  edges: number;
  routes: number;
  stages: number;
  subgraphs: number;
}

export interface FlagshipSpotlight {
  id: 'companion-space' | 'apex-cluster' | 'law-exam-atlas';
  projectId: string;
  rank: 1 | 2 | 3;
  tier: 'twin-titan' | 'featured-live';
  interactiveKind: 'companion-board' | 'apex-router' | 'law-search';
  flowSlotId: FlowSlotId;
  posterPath: string;
  accent: 'cyan' | 'gold';
  stars: number;
  forks: number;
  license: string;
  release?: string;
  lastPush: string;
  repoUrl: string;
  liveUrl: string;
  secondaryLiveUrl?: string;
  secondaryLiveLabel?: LocalizedText;
  languages: LanguageShare[];
  rankTag: LocalizedText;
  title: LocalizedText;
  headline: LocalizedText;
  summary: LocalizedText;
  synergyBadge?: LocalizedText;
  tabs: FlagshipArchTab[];
  factualBoundary: LocalizedText;
  boardPresets?: CompanionBoardPreset[];
  velocityCurve?: ApexVelocityPoint[];
  peakVelocityLabel?: LocalizedText;
  routerPresets?: ApexRouterPreset[];
  gateChecklist?: LocalizedText[];
  lawQueryPresets?: LawQueryPreset[];
  graphStats?: LawGraphCorpusStats;
}

export interface HeroFlagshipRibbonItem {
  id: string;
  projectId: string;
  title: LocalizedText;
  stars: number;
  forks: number;
  badge: LocalizedText;
  highlight: LocalizedText;
  repoUrl: string;
  liveUrl?: string;
  anchorHref: string;
  flowSlotId: FlowSlotId;
  accent: 'cyan' | 'gold';
}

export interface HeroFlagshipRibbon {
  totalStars: number;
  totalForks: number;
  originalRepoCount: number;
  flagshipStarSharePct: number;
  liveDemoCount: number;
  verifiedDate: string;
  summary: LocalizedText;
  items: HeroFlagshipRibbonItem[];
}

export interface ProjectItem {
  id: string;
  slug: string;
  category: ProjectCategory;
  status: VerificationStatus;
  title: LocalizedText;
  summary: LocalizedText;
  architectureHighlight: LocalizedText;
  repoUrl?: string;
  liveUrl?: string;
  mediaPath?: string;
  flowSlotId?: FlowSlotId;
  techStack: string[];
  updatedYear?: number;
}

export interface NavigationItem {
  id: string;
  href: string;
  label: LocalizedText;
}

export interface ProfileMetadata {
  handle: string;
  realName: LocalizedText;
  roleTitle: LocalizedText;
  heroHeadline: LocalizedText;
  heroSupporting: LocalizedText;
  githubUrl: string;
}
