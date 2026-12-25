export type ThemeType = 'matrix' | 'amber' | 'cyan';

export type SpecializationTrack = 'core' | 'blue' | 'red' | 'purple';
export type ModuleTrack = 'core' | 'shared' | 'blue' | 'red' | 'purple';
export type CaseTrack = 'blue' | 'red' | 'purple';

export type UserRank = 
  | 'trainee' | 'Lurker'
  | 'junior_analyst' | 'Script Kiddie'
  | 'threat_hunter' | 'Packet Sniffer'
  | 'network_defender' | 'Byte Operator'
  | 'incident_responder' | 'Penetration Tester'
  | 'security_architect' | 'Security Architect'
  | 'secops_commander' | 'Ghost in the Shell';

export interface RankRequirements {
  minXp?: number;
  requiredModules?: string[]; // IDs of curriculum modules, e.g. ['mod_01_need_for_cybersecurity']
  minCompletedLessons?: number;
  minCompletedCases?: number;
  minSavedReports?: number;
  minSolvedBlitz?: number;
  minStreak?: number;
}

export interface RankDefinition {
  id: UserRank;
  legacyAlias: UserRank;
  level: number;
  titleRu: string;
  titleEn: string;
  shortTitle: string;
  description: string;
  competencies: string[];
  color: string;
  borderColor: string;
  bgColor: string;
  requirements: RankRequirements;
}

export interface NextRankChecklistItem {
  label: string;
  completed: boolean;
  currentValue?: number | string;
  targetValue?: number | string;
}

export interface NextRankProgress {
  currentRank: RankDefinition;
  nextRank: RankDefinition | null;
  overallPercentage: number;
  checklist: NextRankChecklistItem[];
}

export interface SkillStat {
  errors: number;
  streak: number;
  lastSeen: number;
  weight: number;
}

export interface UserProfile {
  id: string;
  username: string;
  rank: UserRank;
  xp: number;
  lives: number; // max 5
  maxLives: number;
  lastLifeLostTimestamp?: number;
  streak: number;
  lastActiveDate: string; // YYYY-MM-DD
  completedNodes: string[];
  completedCases: string[];
  claimedRewards: string[];
  solvedBlitzCount: number;
  savedReports: IncidentReport[];
  unlockedBadges: string[];
  soundEnabled: boolean;
  theme: ThemeType;
  selectedTrack?: SpecializationTrack;
  skillTelemetry?: Record<string, SkillStat>;
  affinityStats?: {
    redScore: number;
    blueScore: number;
    redAttempts: number;
    blueAttempts: number;
  };
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topicTags?: string[];
}

export interface MicroPractice {
  task: string;
  hint: string;
  initialCommand?: string;
  expectedCommandRegex: string; // regex or validator
  successOutput: string;
}

export interface CtfChallenge {
  platform: 'TryHackMe' | 'HackTheBox' | 'OverTheWire' | 'PicoCTF' | 'PortSwigger' | 'Internal';
  roomName: string;
  url: string;
  objective: string;
  isFree: boolean;
  validationType: 'flag_hash' | 'artifact_verification';
  promptHint: string;
  acceptedHashes: string[];
  requiredFlag?: string; // Optional legacy compatibility
  flagFormatHelp?: string;
}

export type ExternalLab = CtfChallenge;

export interface LearningNode {
  id: string;
  sectorId: number;
  code: string; // e.g. [0.1]
  title: string;
  description: string;
  authoritativeSource: string;
  theoryContent: string; // Markdown / formatted text
  microPractice: MicroPractice;
  externalLab: CtfChallenge;
  quiz: QuizQuestion[];
  certificationRef?: {
    name: string;
    code: string;
    relevance: string;
  };
  isBossFight?: boolean;
}

export interface Sector {
  id: number;
  code: string;
  title: string;
  description: string;
  color: string;
  track?: ModuleTrack;
  nodes: LearningNode[];
  bossChallenge: {
    title: string;
    scenario: string;
    logs: string;
    questions: QuizQuestion[];
    requiredReport: boolean;
  };
}

export interface IncidentDossier {
  id: string;
  title: string;
  year: number;
  target: string;
  threatActor: string;
  impact: string;
  dossierSummary: string;
  rootCause: string;
  killChainSteps: string[];
  postMortemLessons: string[];
  verdictQuestion: QuizQuestion;
}

export interface PracticeTask {
  id: string;
  description: string;
  expectedHash: string;
  acceptedHashes?: string[];
  flagOrAnswer?: string; // Legacy fallback
  hint: string;
}

export interface PracticeCase {
  id: string;
  title: string;
  sectorId: number;
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'ZeroDay';
  tracks?: CaseTrack[];
  scenario: string;
  targetSystem: string;
  artifactsLogs: {
    filename: string;
    content: string;
  }[];
  tasks: PracticeTask[];
  isCommunity?: boolean;
  author?: string;
}

export interface IncidentReport {
  id: string;
  caseId: string;
  caseTitle: string;
  author: string;
  createdAt: string;
  executiveSummary: string;
  timelineIoCs: string;
  rootCauseAnalysis: string;
  remediationPlan: string;
  grade: 'APPROVED' | 'REQUIRES_REVISION' | 'PERFECT';
  scoreXp: number;
}

export interface BlitzCommandTask {
  id: string;
  minSector?: number; // legacy minimum sector required to unlock
  minModule?: number; // minimum curriculum module required to unlock (1 = M01, 2 = M02)
  scenario: string;
  targetCommand: string;
  tokens: string[]; // tokens to assemble (including distractors)
  topicTags?: string[];
}

export interface BlitzTriviaQuestion {
  id: string;
  minSector?: number; // legacy minimum sector required to unlock
  minModule?: number; // minimum curriculum module required to unlock (1 = M01, 2 = M02)
  question: string;
  options: string[];
  correctIndex: number;
  topicTags?: string[];
}

// ----------------------------------------------------
// Modular Curriculum System (roadmap.sh Fundamentals)
// ----------------------------------------------------

export interface CiaTriadCard {
  pillar: string;
  meaning: string;
  defenses: string;
  attacks: string;
}

export interface CurriculumScreen {
  screenId: string;
  title: string;
  content: string;
  bullets?: string[];
  ciaTriadCards?: CiaTriadCard[];
  callout?: string;
}

export interface MediaSpec {
  durationSec: number;
  visualDescription: string;
  voiceoverText: string;
}

export interface RoleMatcherCase {
  caseId: string;
  scenario: string;
  correctAnswer: string;
  explanation: string;
}

export interface RoleMatcherInteractive {
  type: 'role_matcher';
  title: string;
  optionsPool: string[];
  cases: RoleMatcherCase[];
}

export interface PracticalLabStep {
  stepNumber: number;
  title: string;
  instruction: string;
  command: string | null;
  os: string | null;
}

export interface PracticalLabInteractive {
  type: 'practical_lab';
  title: string;
  steps: PracticalLabStep[];
}

export interface IncidentTriageCase {
  incidentId: string;
  title: string;
  description: string;
  violatedPillar: 'Confidentiality' | 'Integrity' | 'Availability';
  missingControl: string;
}

export interface IncidentTriageInteractive {
  type: 'incident_triage';
  title: string;
  incidents: IncidentTriageCase[];
}

export interface CliBuilderRound {
  roundId: string;
  title: string;
  scenario: string;
  affinityTag: 'red' | 'blue';
  terminalContext: string; // Предшествующий лог или вывод (например, порт 2121 с задержкой 15 сек)
  targetCommand: string; // Точная эталонная команда
  acceptedVariants?: string[]; // Допустимые эквивалентные перестановки флагов
  tokensPool: string[]; // Плашки для сборки (включая ложные флаги-ловушки)
  successOutput: string;
  explanation: string;
}

export interface CliBuilderInteractive {
  type: 'cli_builder';
  title: string;
  rounds: CliBuilderRound[];
}

export interface LogInspectorCase {
  caseId: string;
  title: string;
  briefing: string;
  affinityTag: 'red' | 'blue';
  artifactName: string; // Например, "capture_arp_mitm.log" или "searchcode_dump.nix"
  lines: string[]; // 8-14 строк лога/кода/HTTP-пакета
  targetLineIndex: number; // 0-indexed правильная строка
  explanation: string;
}

export interface LogInspectorInteractive {
  type: 'log_inspector';
  title: string;
  cases: LogInspectorCase[];
}

export interface VectorTriageOption {
  optionId: string;
  label: string;
  metricsBadge: string; // Например: "Успех: 10 | Сложность: +4 | Ущерб: 0 (Итого: 14)" или "Системный фикс vs Костыль"
  isOptimal: boolean;
  consequenceLog: string; // Что произошло на сервере после выбора
  explanation: string;
}

export interface VectorTriageScenario {
  scenarioId: string;
  title: string;
  roleBadge: 'RED TEAM // EXPLOIT PLAN' | 'BLUE TEAM // REMEDIATION';
  affinityTag: 'red' | 'blue';
  context: string;
  options: VectorTriageOption[];
}

export interface VectorTriageInteractive {
  type: 'vector_triage';
  title: string;
  scenarios: VectorTriageScenario[];
}

export interface HttpInspectPatchOption {
  patchId: string;
  label: string;
  codeDiff: string;
  isSecure: boolean;
  responsePreview: string;
  explanation: string;
}

export interface HttpInspectCase {
  caseId: string;
  title: string;
  briefing: string;
  affinityTag: 'red' | 'blue';
  mode: 'http_request' | 'http_response' | 'code_snippet';
  artifactName: string;
  standardRef?: string;
  lines: string[];
  vulnerableLineIndex: number;
  vulnerabilityHint: string;
  patches: HttpInspectPatchOption[];
}

export interface HttpInspectInteractive {
  type: 'http_inspect';
  title: string;
  cases: HttpInspectCase[];
}

export interface ModuleExternalLab {
  platform: 'PortSwigger' | 'CyberDefenders' | 'LetsDefend' | 'OverTheWire' | 'TryHackMe';
  title: string;
  url: string;
  objective: string;
  isFree: true;
}

export type LessonInteractive =
  | RoleMatcherInteractive
  | PracticalLabInteractive
  | IncidentTriageInteractive
  | CliBuilderInteractive
  | LogInspectorInteractive
  | VectorTriageInteractive
  | HttpInspectInteractive
  | null;

export interface CurriculumLesson {
  lessonId: string;
  title: string;
  screens: CurriculumScreen[];
  mediaSpec?: MediaSpec;
  interactive: LessonInteractive;
}

export interface CurriculumModule {
  moduleId: string;
  moduleNumber: number;
  moduleCode?: string;
  shortTitle?: string;
  sectorId?: number;
  track?: ModuleTrack;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  examXp?: number;
  completionMessage?: string;
  externalLab?: ModuleExternalLab;
  lessons: CurriculumLesson[];
  quiz: QuizQuestion[];
}


