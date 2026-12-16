import type { UserProfile, UserRank, RankDefinition, NextRankProgress, NextRankChecklistItem } from '../types';
import { CURRICULUM_MODULES_MAP } from './curriculumRegistry';

/**
 * CYBER//ZERO PROFESSIONAL QUALIFICATION RANKS REGISTRY
 * Replaces abstract XP farming with a competence-based educational qualification matrix.
 */
export const RANKS_REGISTRY: RankDefinition[] = [
  {
    id: 'trainee',
    legacyAlias: 'Lurker',
    level: 0,
    titleRu: 'Стажёр ИБ',
    titleEn: 'Security Trainee',
    shortTitle: 'Стажёр',
    description: 'Инициализация кибердеки. Изучение структуры сети, базового синтаксиса терминала и концепции периметра.',
    competencies: [
      'Linux CLI Basics',
      'Hardware Architecture',
      'Digital Footprint Awareness'
    ],
    color: 'text-[var(--text-secondary)]',
    borderColor: 'border-[var(--border-subtle)]',
    bgColor: 'bg-[var(--bg-elevated)]',
    requirements: {
      minXp: 0
    }
  },
  {
    id: 'junior_analyst',
    legacyAlias: 'Script Kiddie',
    level: 1,
    titleRu: 'Младший аналитик SOC L1',
    titleEn: 'Junior SOC Analyst',
    shortTitle: 'Мл. аналитик',
    description: 'Первая линия SOC. Анализ поверхности атаки, классификация субъектов угроз и аудит триады CIA.',
    competencies: [
      'CIA Triad (C-I-A)',
      'Attack Surface Management',
      'Threat Actor Profiling',
      'Port & Socket Inspection (ss/netstat)'
    ],
    color: 'text-[var(--accent)]',
    borderColor: 'border-[var(--border-strong)]',
    bgColor: 'bg-[var(--accent)]/10',
    requirements: {
      minXp: 250,
      requiredModules: ['mod_01_need_for_cybersecurity']
    }
  },
  {
    id: 'threat_hunter',
    legacyAlias: 'Packet Sniffer',
    level: 2,
    titleRu: 'Аналитик киберугроз L2',
    titleEn: 'Threat Hunter L2',
    shortTitle: 'Аналитик угроз',
    description: 'Анализ векторов компрометации: анатомия уязвимостей, классификация малвари, фишинг, соление хешей и атаки на цепочки поставок.',
    competencies: [
      'Malware Classification',
      'Buffer Overflow Mechanics',
      'Phishing & Social Engineering',
      'Password Salting',
      'ARP/DNS Spoofing',
      'Supply Chain Security'
    ],
    color: 'text-[var(--status-info)]',
    borderColor: 'border-[var(--status-info)]/50',
    bgColor: 'bg-[var(--status-info)]/10',
    requirements: {
      minXp: 700,
      requiredModules: ['mod_01_need_for_cybersecurity', 'mod_02_attacks_concepts_techniques'],
      minSolvedBlitz: 1
    }
  },
  {
    id: 'network_defender',
    legacyAlias: 'Byte Operator',
    level: 3,
    titleRu: 'Сетевой инженер защиты',
    titleEn: 'Network Defense Specialist',
    shortTitle: 'Сетевой инженер',
    description: 'Сетевой периметр: аудит слушающих служб, сегментация сетей, фильтрация сетевого трафика и противодействие DoS/DDoS.',
    competencies: [
      'Packet Inspection',
      'Network Traffic Filtering',
      'DDoS Mitigation',
      'Firewall Rules (iptables)',
      'Encrypted Tunneling'
    ],
    color: 'text-[var(--status-warn)]',
    borderColor: 'border-[var(--status-warn)]/50',
    bgColor: 'bg-[var(--status-warn)]/10',
    requirements: {
      minXp: 1600,
      requiredModules: ['mod_01_need_for_cybersecurity', 'mod_02_attacks_concepts_techniques'],
      minCompletedLessons: 6,
      minSolvedBlitz: 3
    }
  },
  {
    id: 'incident_responder',
    legacyAlias: 'Penetration Tester',
    level: 4,
    titleRu: 'Специалист по расследованию инцидентов',
    titleEn: 'Incident Responder',
    shortTitle: 'Реагирование ИБ',
    description: 'Реагирование на инциденты (DFIR): выявление IoC, криптографическая верификация артефактов и составление экспертных отчётов.',
    competencies: [
      'Incident Triage (DFIR)',
      'IoC Forensics',
      'System Log Auditing',
      'Privilege Escalation Detection (SUID)',
      'Forensic Reporting'
    ],
    color: 'text-purple-400',
    borderColor: 'border-purple-400/50',
    bgColor: 'bg-purple-400/10',
    requirements: {
      minXp: 3200,
      requiredModules: ['mod_01_need_for_cybersecurity', 'mod_02_attacks_concepts_techniques'],
      minCompletedCases: 2,
      minSavedReports: 1
    }
  },
  {
    id: 'security_architect',
    legacyAlias: 'Security Architect',
    level: 5,
    titleRu: 'Архитектор информационной безопасности',
    titleEn: 'Security Architect',
    shortTitle: 'Архитектор ИБ',
    description: 'Проектирование эшелонированной обороны (Defense-in-Depth), моделирование угроз и нейтрализация сложных цепочек компрометации.',
    competencies: [
      'Defense-in-Depth Architecture',
      'MITRE ATT&CK Matrix',
      'Privileged Access Auditing',
      'Threat Modeling',
      'Air-Gap Isolation'
    ],
    color: 'text-[var(--status-danger)]',
    borderColor: 'border-[var(--status-danger)]/50',
    bgColor: 'bg-[var(--status-danger)]/10',
    requirements: {
      minXp: 6000,
      requiredModules: ['mod_01_need_for_cybersecurity', 'mod_02_attacks_concepts_techniques'],
      minSavedReports: 1
    }
  },
  {
    id: 'secops_commander',
    legacyAlias: 'Ghost in the Shell',
    level: 6,
    titleRu: 'Командующий кибероперациями',
    titleEn: 'SecOps Commander',
    shortTitle: 'Кибер-коммандер',
    description: 'Стратегическое лидерство в ИБ, архитектура нулевого доверия (Zero Trust) и совершенное владение всем стеком киберзащиты.',
    competencies: [
      'Zero Trust Enterprise Architecture',
      'Strategic Threat Intelligence',
      'Incident Command Leadership',
      'Full-Spectrum Defense'
    ],
    color: 'text-[var(--accent-bright)]',
    borderColor: 'border-[var(--accent-bright)]/60 shadow-[0_0_15px_var(--accent-glow)]',
    bgColor: 'bg-[var(--accent-bright)]/15',
    requirements: {
      minXp: 10000,
      requiredModules: ['mod_01_need_for_cybersecurity', 'mod_02_attacks_concepts_techniques'],
      minCompletedCases: 2,
      minStreak: 3
    }
  }
];

/**
 * Returns rank metadata for any rank ID or legacy alias.
 */
export function getRankDefinition(rankId?: UserRank | string | null): RankDefinition {
  if (!rankId) return RANKS_REGISTRY[0];
  const found = RANKS_REGISTRY.find(
    (r) => r.id === rankId || r.legacyAlias === rankId
  );
  return found || RANKS_REGISTRY[0];
}

/**
 * Computes the real user qualification rank based on verified educational achievements.
 */
export function computeUserRank(user?: Partial<UserProfile> | null): RankDefinition {
  if (!user) return RANKS_REGISTRY[0];

  const xp = user.xp || 0;
  const completedNodes = user.completedNodes || [];
  const completedCasesCount = user.completedCases?.length || 0;
  const savedReportsCount = user.savedReports?.length || 0;
  const solvedBlitzCount = user.solvedBlitzCount || 0;
  const streak = user.streak || 0;

  const completedLessonsCount = completedNodes.filter(
    (id) => id.startsWith('les_') || id.startsWith('node_0_')
  ).length;

  // Evaluate candidate ranks from highest level (6) to lowest (0)
  for (let i = RANKS_REGISTRY.length - 1; i >= 0; i--) {
    const rank = RANKS_REGISTRY[i];
    const req = rank.requirements;

    // 1. XP check
    if (typeof req.minXp === 'number' && xp < req.minXp) {
      continue;
    }

    // 2. Required Modules check (educational gating)
    if (req.requiredModules && req.requiredModules.length > 0) {
      const allModulesCompleted = req.requiredModules.every((modId) =>
        completedNodes.includes(modId)
      );
      if (!allModulesCompleted) {
        continue;
      }
    }

    // 3. Completed lessons count check
    if (typeof req.minCompletedLessons === 'number' && completedLessonsCount < req.minCompletedLessons) {
      continue;
    }

    // 4. Completed cases count check
    if (typeof req.minCompletedCases === 'number' && completedCasesCount < req.minCompletedCases) {
      continue;
    }

    // 5. Saved incident reports check
    if (typeof req.minSavedReports === 'number' && savedReportsCount < req.minSavedReports) {
      continue;
    }

    // 6. Solved blitz count check
    if (typeof req.minSolvedBlitz === 'number' && solvedBlitzCount < req.minSolvedBlitz) {
      continue;
    }

    // 7. Streak check
    if (typeof req.minStreak === 'number' && streak < req.minStreak) {
      continue;
    }

    // All criteria satisfied!
    return rank;
  }

  return RANKS_REGISTRY[0];
}

/**
 * Generates transparent progress metrics and checklist for the next qualification rank.
 */
export function getNextRankProgress(user?: Partial<UserProfile> | null): NextRankProgress {
  const currentRank = computeUserRank(user);
  const nextRank = RANKS_REGISTRY.find((r) => r.level === currentRank.level + 1) || null;

  if (!nextRank) {
    return {
      currentRank,
      nextRank: null,
      overallPercentage: 100,
      checklist: []
    };
  }

  const xp = user?.xp || 0;
  const completedNodes = user?.completedNodes || [];
  const completedCasesCount = user?.completedCases?.length || 0;
  const savedReportsCount = user?.savedReports?.length || 0;
  const solvedBlitzCount = user?.solvedBlitzCount || 0;
  const streak = user?.streak || 0;

  const completedLessonsCount = completedNodes.filter(
    (id) => id.startsWith('les_') || id.startsWith('node_0_')
  ).length;

  const req = nextRank.requirements;
  const checklist: NextRankChecklistItem[] = [];

  // Required Modules checklist
  if (req.requiredModules && req.requiredModules.length > 0) {
    req.requiredModules.forEach((modId) => {
      const mod = CURRICULUM_MODULES_MAP[modId];
      const modName = mod ? `Модуль ${mod.moduleNumber} («${mod.title}»)` : modId;
      const done = completedNodes.includes(modId);
      checklist.push({
        label: `Сдать экзамен: ${modName}`,
        completed: done,
        currentValue: done ? 1 : 0,
        targetValue: 1
      });
    });
  }

  // Min Lessons checklist
  if (typeof req.minCompletedLessons === 'number') {
    const done = completedLessonsCount >= req.minCompletedLessons;
    checklist.push({
      label: `Завершить уроков модульной программы`,
      completed: done,
      currentValue: completedLessonsCount,
      targetValue: req.minCompletedLessons
    });
  }

  // Min Cases checklist
  if (typeof req.minCompletedCases === 'number') {
    const done = completedCasesCount >= req.minCompletedCases;
    checklist.push({
      label: `Закрыть кейсов в Incident Hub`,
      completed: done,
      currentValue: completedCasesCount,
      targetValue: req.minCompletedCases
    });
  }

  // Min Saved Reports checklist
  if (typeof req.minSavedReports === 'number') {
    const done = savedReportsCount >= req.minSavedReports;
    checklist.push({
      label: `Защитить отчёт об инциденте (Incident Report)`,
      completed: done,
      currentValue: savedReportsCount,
      targetValue: req.minSavedReports
    });
  }

  // Min Solved Blitz checklist
  if (typeof req.minSolvedBlitz === 'number') {
    const done = solvedBlitzCount >= req.minSolvedBlitz;
    checklist.push({
      label: `Решить задач в CLI Speed Assembly`,
      completed: done,
      currentValue: solvedBlitzCount,
      targetValue: req.minSolvedBlitz
    });
  }

  // Min Streak checklist
  if (typeof req.minStreak === 'number') {
    const done = streak >= req.minStreak;
    checklist.push({
      label: `Удерживать стрейк активности (дней)`,
      completed: done,
      currentValue: streak,
      targetValue: req.minStreak
    });
  }

  // XP checklist
  if (typeof req.minXp === 'number') {
    const done = xp >= req.minXp;
    checklist.push({
      label: `Набрать суммарный опыт`,
      completed: done,
      currentValue: xp,
      targetValue: req.minXp
    });
  }

  // Calculate overall percentage
  const completedCount = checklist.filter((item) => item.completed).length;
  const totalCount = checklist.length || 1;
  const overallPercentage = Math.round((completedCount / totalCount) * 100);

  return {
    currentRank,
    nextRank,
    overallPercentage,
    checklist
  };
}
