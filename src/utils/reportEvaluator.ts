/**
 * CYBER//ZERO Zero-Knowledge Incident Report Evaluator
 * Evaluates incident reports using heuristic rubrics and salted hashes of IoCs.
 * Strictly avoids leaking plaintext IoCs or answers into client code or feedback.
 */

import { hashWithSalt, legacyHashWithSalt, normalizeInput } from './cryptoValidator';

export interface ReportSubmission {
  caseId: string;
  executiveSummary: string;
  timelineIoCs: string;
  rootCauseAnalysis: string;
  remediationPlan: string;
}

export interface IocCheckItem {
  description: string; // e.g. "Внешний сетевой адрес (IP) атакующего или C2"
  acceptedHashes: string[]; // Salted hashes of acceptable answers
}

export interface ReportRubric {
  caseId: string;
  executiveSummary: {
    minLength: number;
    requiredRoots: string[]; // Russian/English stems for business impact
  };
  timelineAndIocs: {
    iocChecks: IocCheckItem[];
    minIocMatches: number;
    genericHint: string;
  };
  rootCauseAnalysis: {
    minLength: number;
    requiredRoots: string[]; // Stems for attack vector
    genericHint: string;
  };
  remediationPlan: {
    minLength: number;
    requiredRoots: string[]; // Stems for mitigation actions
    minRootMatches: number;
    genericHint: string;
  };
}

export interface ReportEvaluationResult {
  status: 'APPROVED' | 'REJECTED';
  score: number;
  maxScore: number;
  percentage: number;
  sectionFeedback: {
    executiveSummary?: string;
    timelineIoCs?: string;
    rootCauseAnalysis?: string;
    remediationPlan?: string;
  };
  zeroComment: string;
}

/**
 * Detects spam or low-effort filler input.
 */
function isSpamOrGibberish(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length < 10) return true;

  // Repetitive identical characters (e.g. "aaaaaaa", "......")
  if (/(.)\1{5,}/i.test(trimmed)) return true;

  // Repetitive words (e.g. "test test test test")
  const words = trimmed.toLowerCase().split(/\s+/);
  if (words.length >= 4) {
    const unique = new Set(words);
    if (unique.size <= 2) return true;
  }

  return false;
}

/**
 * Extracts candidate tokens from text (IPs, Unix paths, Windows paths, identifiers).
 */
export function extractCandidateTokens(text: string): string[] {
  const candidates = new Set<string>();

  // 1. IPv4 addresses
  const ipMatches = text.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g);
  if (ipMatches) {
    ipMatches.forEach((ip) => candidates.add(ip.trim()));
  }

  // 2. Unix paths (e.g. /usr/local/bin/backup_agent)
  const unixPathMatches = text.match(/(?:\/[a-zA-Z0-9_.-]+)+/g);
  if (unixPathMatches) {
    unixPathMatches.forEach((p) => {
      candidates.add(p.trim());
      // Also add basename
      const parts = p.split('/').filter(Boolean);
      if (parts.length > 0) candidates.add(parts[parts.length - 1]);
    });
  }

  // 3. Windows paths (e.g. C:\Users\Public\updater_helper.exe)
  const winPathMatches = text.match(/[a-zA-Z]:\\(?:[a-zA-Z0-9_.-]+\\)*[a-zA-Z0-9_.-]+/g);
  if (winPathMatches) {
    winPathMatches.forEach((p) => {
      candidates.add(p.trim());
      candidates.add(p.replace(/\\/g, '/').trim());
      const parts = p.split('\\').filter(Boolean);
      if (parts.length > 0) candidates.add(parts[parts.length - 1]);
    });
  }

  // 4. Words, filenames, and service identifiers
  const wordMatches = text.match(/[a-zA-Z0-9_.-]{3,}/g);
  if (wordMatches) {
    wordMatches.forEach((w) => candidates.add(w.trim()));
  }

  return Array.from(candidates);
}

/**
 * Checks how many required IoCs are matched by candidate tokens via salted hashing.
 */
function evaluateIocMatches(
  text: string,
  iocChecks: IocCheckItem[]
): { matchedCount: number; missingDescriptions: string[] } {
  const candidateTokens = extractCandidateTokens(text);
  const tokenHashes = new Set<string>();

  candidateTokens.forEach((token) => {
    tokenHashes.add(hashWithSalt(token, undefined, false));
    tokenHashes.add(hashWithSalt(token, undefined, true));
    tokenHashes.add(legacyHashWithSalt(token, undefined, false));
    tokenHashes.add(legacyHashWithSalt(token, undefined, true));
  });

  let matchedCount = 0;
  const missingDescriptions: string[] = [];

  iocChecks.forEach((check) => {
    const hasMatch = check.acceptedHashes.some((expectedHash) =>
      tokenHashes.has(expectedHash.toLowerCase())
    );

    if (hasMatch) {
      matchedCount++;
    } else {
      missingDescriptions.push(check.description);
    }
  });

  return { matchedCount, missingDescriptions };
}

/**
 * Built-in Rubrics for Sectors and Cases.
 * Note: Zero plaintext IoCs. Only salted SHA-256 hashes!
 */
export const REPORT_RUBRICS: Record<string, ReportRubric> = {
  // Sector 0 Boss Fight: Host Compromise
  boss_fight_0: {
    caseId: 'boss_fight_0',
    executiveSummary: {
      minLength: 40,
      requiredRoots: ['компромет', 'сервер', 'узел', 'доступ', 'взлом', 'утечк', 'хост', 'breach', 'compromis', 'host']
    },
    timelineAndIocs: {
      minIocMatches: 2,
      genericHint: 'В таймлайне не зафиксированы ключевые IoC: внешний IP-адрес злоумышленника, скомпрометированный пользователь, или путь к SUID-бинарнику.',
      iocChecks: [
        {
          description: 'Внешний сетевой адрес (IP) атакующего',
          acceptedHashes: ['efe6e199b3fd7799a4291c107bb051a652937a9b11741f4716b38c59017cef82'] // 198.51.100.23
        },
        {
          description: 'Скомпрометированная учетная запись SSH',
          acceptedHashes: ['bc36353b0785288a51dfccba8761520c2b87cfe320af049267ce88d518dbc845'] // developer
        },
        {
          description: 'Артефакт закрепления с правами SUID (4755)',
          acceptedHashes: [
            '9e14fc714db42ee06118772c9adcf246aed3a1c17c29cadcb80adcb2dcdf43f4', // /usr/local/bin/backup_agent
            '3cb6797dee315d1e4495bbd7942881c1b523b607a5a5b81448b96b98f8e52e10'  // backup_agent
          ]
        },
        {
          description: 'Утилита для повышения привилегий через sudo',
          acceptedHashes: [
            '3f84ef35f1a0e5b0e7adb5a7cb0e8e533866e95217b4b299d59dd6367f525d74', // /usr/bin/find
            'dcd9bf5d6f7a21405099beb4ea34afbca61e679b8d0130ff275733e86d3fae06'  // find
          ]
        }
      ]
    },
    rootCauseAnalysis: {
      minLength: 35,
      requiredRoots: ['ssh', 'sudo', 'find', 'gtfobins', 'suid', 'ключ', 'привилег'],
      genericHint: 'Анализ первопричины неполон: необходимо отразить слабый SSH-ключ и метод повышения привилегий через sudo/SUID.'
    },
    remediationPlan: {
      minLength: 35,
      requiredRoots: ['ключ', 'sudoers', 'chmod', 'удален', 'ротац', 'парол', 'suid', 'revok', 'rotat', 'remov'],
      minRootMatches: 2,
      genericHint: 'План устранения должен включать минимум 2 конкретных шага: ротацию ключей, очистку sudoers или удаление SUID-бита/бэкдора.'
    }
  },

  // Case 01: Linux SUID & Cron
  case_linux_suid_cron: {
    caseId: 'case_linux_suid_cron',
    executiveSummary: {
      minLength: 40,
      requiredRoots: ['баз', 'реплик', 'компромет', 'нагрузк', 'сервер', 'проникновен', 'доступ', 'cron']
    },
    timelineAndIocs: {
      minIocMatches: 2,
      genericHint: 'В таймлайне пропущены IoC: внешний адрес C2-сервера, затронутая системная учетная запись, путь к бэкдору или вредоносному cron-скрипту.',
      iocChecks: [
        {
          description: 'C2 IP-адрес злоумышленника',
          acceptedHashes: ['c90a8314331746a0d3d3836bd78d75815dfb29dd2d5f3cda1458131a99028cbb'] // 185.220.101.5
        },
        {
          description: 'Скомпрометированная системная учетная запись',
          acceptedHashes: ['c2315c7c15066ee76ef3c135d3afeeafc907d225f1b4b4fa98caec597b84a2d9'] // backup_svc
        },
        {
          description: 'SUID-бинарник закрепления',
          acceptedHashes: [
            '5322bf29d7a4921b3bf2e14d0541a9e6b5d56d19c25b85d4e5ef4c66888938d8', // /usr/local/bin/net_diagnostic
            'cf12cfa6be94ec68b1782c4844b6521afaf57ca4ca65a0c6e72998834a290eb3'  // net_diagnostic
          ]
        },
        {
          description: 'Скрипт планировщика cron',
          acceptedHashes: [
            '096ecc9c1840264d53a5336bd326b5faa908157ecb59b71a8db334fe428c0e1b', // /tmp/.hidden_daemon/syncer.sh
            '9234958a33f152fe226f7d2a731acbe8b7c40a6f0a237c5e760513fdc12984ca'  // syncer.sh
          ]
        }
      ]
    },
    rootCauseAnalysis: {
      minLength: 35,
      requiredRoots: ['парол', 'cron', 'suid', 'su', 'root', 'привилег', 'бэкдор'],
      genericHint: 'Первопричина должна раскрывать компрометацию учетных данных, повышение до root и закрепление в cron.'
    },
    remediationPlan: {
      minLength: 35,
      requiredRoots: ['парол', 'cron', 'chmod', 'удален', 'сегмент', 'файрвол', 'блокиров'],
      minRootMatches: 2,
      genericHint: 'Укажите конкретные меры реагирования: сброс паролей, очистка /etc/crontab, снятие прав SUID и сетевая блокировка C2 IP.'
    }
  },

  // Case 02: Windows Registry & Hidden Service
  case_windows_registry_persistence: {
    caseId: 'case_windows_registry_persistence',
    executiveSummary: {
      minLength: 40,
      requiredRoots: ['фишинг', 'макрос', 'служб', 'реестр', 'windows', 'алер', 'service', 'phish']
    },
    timelineAndIocs: {
      minIocMatches: 2,
      genericHint: 'В таймлайне отсутствуют ключевые IoC: Event ID создания службы, имя вредоносного сервиса или путь к пейлоаду.',
      iocChecks: [
        {
          description: 'Имя вредоносной службы',
          acceptedHashes: ['2a3e8c777effb8074e36292dce9e2eb7fa2fa58dd9f61b9ba76204a9a337d4a6'] // WindowsDefenderUpdateAgent_Helper
        },
        {
          description: 'Путь к вредоносному исполняемому файлу',
          acceptedHashes: [
            '0107661230dba1c284a5267d4356e91701edb499b96cc3f120de4e0eec365337', // C:\Users\Public\updater_helper.exe
            '3fd16f22e72a7ee16670f3399abaf91561bce98f11d0db1f53a1c16245c55b0c', // c:/users/public/updater_helper.exe
            'ab0f7be103bf1a8edbf4cad72841181a13a295fd09d4cb646a0a9d5631b13c7b'  // updater_helper.exe
          ]
        },
        {
          description: 'Event ID создания новой службы в Windows Event Log',
          acceptedHashes: ['bf2f9c3b1285073974a994db1a016a63f8fa7badd8f6d69dc433494d3bb948e0'] // 7045
        }
      ]
    },
    rootCauseAnalysis: {
      minLength: 35,
      requiredRoots: ['макрос', 'excel', 'фишинг', 'реестр', 'run', 'powershell', 'служб'],
      genericHint: 'Опишите вектор фишинга с макросом и механизм автозапуска через ключ Run реестра Windows.'
    },
    remediationPlan: {
      minLength: 35,
      requiredRoots: ['отключ', 'удален', 'gpo', 'реестр', 'edr', 'макрос', 'служб', 'политик'],
      minRootMatches: 2,
      genericHint: 'Укажите шаги реагирования: остановка службы, удаление файла из Public, очистка ключа Run и запрет макросов через GPO.'
    }
  }
};

/**
 * Evaluates an incident report submission against rubric.
 */
export function evaluateIncidentReport(
  submission: ReportSubmission,
  rubric: ReportRubric
): ReportEvaluationResult {
  const sectionFeedback: {
    executiveSummary?: string;
    timelineIoCs?: string;
    rootCauseAnalysis?: string;
    remediationPlan?: string;
  } = {};

  let totalPoints = 0;
  const maxPoints = 100;

  // 1. Executive Summary (25 points)
  const execText = submission.executiveSummary.trim();
  if (isSpamOrGibberish(execText) || execText.length < rubric.executiveSummary.minLength) {
    sectionFeedback.executiveSummary = `Резюме инцидента слишком краткое или содержит бессмысленный спам. Опиши масштаб компрометации и затронутые системы (минимум ${rubric.executiveSummary.minLength} символов).`;
  } else {
    const norm = normalizeInput(execText);
    const hasConcept = rubric.executiveSummary.requiredRoots.some((root) => norm.includes(root));
    if (!hasConcept) {
      sectionFeedback.executiveSummary = 'В резюме не отражен импакт инцидента: укажите факт компрометации, затронутые узлы/серверы или характер полученного доступа.';
      totalPoints += 10;
    } else {
      totalPoints += 25;
    }
  }

  // 2. Timeline and IoCs (30 points)
  const timelineText = submission.timelineIoCs.trim();
  if (isSpamOrGibberish(timelineText)) {
    sectionFeedback.timelineIoCs = 'Секция таймлайна и IoC не может быть пустой или содержать спам.';
  } else {
    const { matchedCount, missingDescriptions } = evaluateIocMatches(
      timelineText,
      rubric.timelineAndIocs.iocChecks
    );

    if (matchedCount >= rubric.timelineAndIocs.minIocMatches) {
      totalPoints += 30;
    } else if (matchedCount > 0) {
      totalPoints += 15;
      sectionFeedback.timelineIoCs = `${rubric.timelineAndIocs.genericHint} Пропущено: ${missingDescriptions.join(', ')}.`;
    } else {
      sectionFeedback.timelineIoCs = rubric.timelineAndIocs.genericHint;
    }
  }

  // 3. Root Cause Analysis (25 points)
  const rootText = submission.rootCauseAnalysis.trim();
  if (isSpamOrGibberish(rootText) || rootText.length < rubric.rootCauseAnalysis.minLength) {
    sectionFeedback.rootCauseAnalysis = `Анализ первопричины слишком краток. Опишите конкретный вектор атаки (минимум ${rubric.rootCauseAnalysis.minLength} символов).`;
  } else {
    const norm = normalizeInput(rootText);
    const matchesRoot = rubric.rootCauseAnalysis.requiredRoots.some((root) => norm.includes(root));
    if (!matchesRoot) {
      sectionFeedback.rootCauseAnalysis = rubric.rootCauseAnalysis.genericHint;
      totalPoints += 10;
    } else {
      totalPoints += 25;
    }
  }

  // 4. Remediation Plan (20 points)
  const remedText = submission.remediationPlan.trim();
  if (isSpamOrGibberish(remedText) || remedText.length < rubric.remediationPlan.minLength) {
    sectionFeedback.remediationPlan = `План реагирования слишком краток. Опишите технические шаги изоляции и восстановления (минимум ${rubric.remediationPlan.minLength} символов).`;
  } else {
    const norm = normalizeInput(remedText);
    let matchedSteps = 0;
    rubric.remediationPlan.requiredRoots.forEach((root) => {
      if (norm.includes(root)) matchedSteps++;
    });

    if (matchedSteps >= rubric.remediationPlan.minRootMatches) {
      totalPoints += 20;
    } else if (matchedSteps > 0) {
      totalPoints += 10;
      sectionFeedback.remediationPlan = rubric.remediationPlan.genericHint;
    } else {
      sectionFeedback.remediationPlan = rubric.remediationPlan.genericHint;
    }
  }

  const percentage = Math.round((totalPoints / maxPoints) * 100);
  const status = percentage >= 75 ? 'APPROVED' : 'REJECTED';

  let zeroComment = '';
  if (status === 'APPROVED') {
    zeroComment = 'Отчет принят. Фактура криминалистики собрана четко, ключевые IoC зафиксированы, вектор подтвержден. Зачисляю опыт в деку.';
  } else {
    zeroComment = 'Этот отчет в SOC даже стажер не примет. Часть секций завалена, ключевые индикаторы атаки пропущены. Исправляй подсвеченные блоки, самурай.';
  }

  return {
    status,
    score: totalPoints,
    maxScore: maxPoints,
    percentage,
    sectionFeedback,
    zeroComment
  };
}
