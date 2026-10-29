export type ThemeType = 'matrix' | 'amber' | 'cyan';

export type UserRank = 
  | 'Lurker'
  | 'Script Kiddie'
  | 'Packet Sniffer'
  | 'Byte Operator'
  | 'Penetration Tester'
  | 'Security Architect'
  | 'Ghost in the Shell';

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
  solvedBlitzCount: number;
  savedReports: IncidentReport[];
  unlockedBadges: string[];
  soundEnabled: boolean;
  theme: ThemeType;
  skillTelemetry?: Record<string, SkillStat>;
  tamperDetected?: boolean;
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
  minSector: number; // minimum sector required to unlock
  scenario: string;
  targetCommand: string;
  tokens: string[]; // shuffled tokens to assemble
  topicTags?: string[];
}

export interface BlitzTriviaQuestion {
  id: string;
  minSector: number;
  question: string;
  options: string[];
  correctIndex: number;
  topicTags?: string[];
}
