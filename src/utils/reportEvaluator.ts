/**
 * CYBER//ZERO Incident Report Evaluator
 * Evaluates incident reports using heuristic rubrics and salted SHA-256 hashes of IoCs.
 * Note: Plaintext IoCs are documented in inline comments for maintenance, while runtime validation
 * compares candidate tokens against salted SHA-256 hashes to prevent leaking answers in feedback.
 */

import { hashWithSalt, normalizeInput } from './cryptoValidator';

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

  // Purely separator/zero filler with no real content (e.g. "----------", "==========", "0000000000")
  if (/^[-=_*#.\s0]+$/.test(trimmed)) return true;

  // Repetitive identical letters (e.g. "aaaaaaa", "бббббб"), allowing legitimate log separators (------, ======, 000000)
  if (/([a-zA-Zа-яА-ЯёЁ])\1{5,}/i.test(trimmed)) return true;

  // Repetitive words (e.g. "test test test test")
  const words = trimmed.toLowerCase().split(/\s+/);
  if (words.length >= 4) {
    const unique = new Set(words);
    if (unique.size <= 2) return true;
  }

  return false;
}

export interface CoherenceValidationResult {
  isValid: boolean;
  reason?: string;
}

/**
 * Extracts normalized words from a sentence, stripping leading and trailing punctuation.
 */
export function extractWordsFromSentence(sentence: string): string[] {
  return sentence
    .split(/[\s,]+/)
    .map((w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''))
    .filter((w) => w.length > 0);
}

/**
 * Checks whether a word matches any of the required rubric roots.
 */
export function isRubricWord(word: string, requiredRoots: string[]): boolean {
  const lower = word.toLowerCase();
  return requiredRoots.some((root) => lower.includes(root.toLowerCase()));
}

/**
 * Splits text into sentences by punctuation /[.!?;\n]+/, while preserving internal dots
 * within IP addresses (198.51.100.23), file names (backup.sh), abbreviations (т.к., т.е.),
 * and numbered list prefixes (1. , 2. ).
 */
export function splitIntoSentences(text: string): string[] {
  const protectedText = text
    .replace(/(^|[\n!?;\s]|\.(?=\s))(\d+)\.\s+/gu, (_m, p1, p2) => `${p1}${p2}\u2024 `)
    .replace(/(?<=\d)\.(?=\d)/g, '\u2024')
    .replace(/(?<=[\p{L}\p{N}_])\.(?=[\p{L}\p{N}_])/gu, '\u2024')
    .replace(/(^|[^\p{L}\p{N}])(т\u2024[кедп]|др|e\u2024g|i\u2024e)\.(?=\s|,|$)/giu, (_m, p1, p2) => `${p1}${p2}\u2024`);

  return protectedText
    .split(/[.!?;\n]+/)
    .map((s) => s.replace(/\u2024/g, '.').trim())
    .filter((s) => s.length > 0);
}

/**
 * Validates text coherence in report sections (executiveSummary, rootCauseAnalysis, remediationPlan).
 * Enforces:
 * 1. Sentence splitting via /[.!?;\n]+/
 * 2. Sentences containing rubric terms must contain >= 3 words.
 * 3. Rubric terms must appear either in >= 2 valid sentences (>= 3 words each) OR in 1 sentence >= 5 words.
 * 4. Keyword Stacking prohibition: no more than 3 rubric roots in a row without intermediate words.
 * 5. Rubric word density: <= 50% for >= 10 words text, <= 75% for < 10 words text.
 */
export function validateSectionCoherence(
  text: string,
  requiredRoots: string[]
): CoherenceValidationResult {
  if (!text || !text.trim()) {
    return {
      isValid: false,
      reason: 'Секция должна содержать связные предложения.'
    };
  }

  const sentences = splitIntoSentences(text);

  if (sentences.length === 0) {
    return {
      isValid: false,
      reason: 'Секция должна содержать связные предложения.'
    };
  }

  const singleRoots = requiredRoots.filter((r) => !/\s/.test(r.trim()));
  const multiRoots = requiredRoots
    .filter((r) => /\s/.test(r.trim()))
    .map((r) => r.trim().toLowerCase().split(/\s+/));

  const analyzedSentences = sentences.map((sentence) => {
    const words = extractWordsFromSentence(sentence);
    const isRubricIdx = words.map((w) => isRubricWord(w, singleRoots));

    for (const parts of multiRoots) {
      if (parts.length === 0 || words.length < parts.length) continue;
      for (let i = 0; i <= words.length - parts.length; i++) {
        const matchesPhrase = parts.every((part, offset) =>
          words[i + offset].toLowerCase().includes(part)
        );
        if (matchesPhrase) {
          for (let offset = 0; offset < parts.length; offset++) {
            isRubricIdx[i + offset] = true;
          }
        }
      }
    }

    const rubricWords = words.filter((_, idx) => isRubricIdx[idx]);
    return {
      sentence,
      words,
      isRubricIdx,
      hasRubricTerms: rubricWords.length > 0,
      rubricWords
    };
  });

  const allWords = analyzedSentences.flatMap((s) => s.words);
  const totalSectionWords = allWords.length;
  if (totalSectionWords === 0) {
    return {
      isValid: false,
      reason: 'Секция должна содержать связные предложения.'
    };
  }

  const totalRubricWords = analyzedSentences.reduce(
    (acc, s) => acc + s.rubricWords.length,
    0
  );

  // If section does not contain any rubric roots, rubric concept evaluation handles it
  if (totalRubricWords === 0) {
    return { isValid: true };
  }

  // Rule 2: Sentences containing rubric terms must contain >= 3 words
  const sentencesWithRubric = analyzedSentences.filter((s) => s.hasRubricTerms);
  for (const s of sentencesWithRubric) {
    if (s.words.length < 3) {
      return {
        isValid: false,
        reason: 'Предложения, содержащие ключевые термины рубрики, должны содержать не менее 3 слов.'
      };
    }
  }

  // Rule 3: Rubric terms must appear either in >= 2 valid sentences (>= 3 words each) OR in 1 sentence >= 5 words
  const hasSentenceWith5Words = sentencesWithRubric.some((s) => s.words.length >= 5);
  const hasAtLeastTwoValidSentences =
    sentencesWithRubric.length >= 2 &&
    sentencesWithRubric.every((s) => s.words.length >= 3);

  if (!hasSentenceWith5Words && !hasAtLeastTwoValidSentences) {
    return {
      isValid: false,
      reason: 'Ключевые термины рубрики должны встречаться не менее чем в 2 разных предложениях (от 3 слов) либо в одном развернутом предложении длиной от 5 слов.'
    };
  }

  // Rule 4: Prohibition of Keyword Stacking (no more than 3 rubric roots in a row without intermediate words)
  for (const s of analyzedSentences) {
    let consecutive = 0;
    for (let i = 0; i < s.words.length; i++) {
      if (s.isRubricIdx[i]) {
        consecutive++;
        if (consecutive > 3) {
          return {
            isValid: false,
            reason: 'Обнаружен сброс корней рубрики подряд (Keyword Stacking): допускается не более 3 терминов рубрики подряд без промежуточных связующих слов.'
          };
        }
      } else {
        consecutive = 0;
      }
    }
  }

  // Rule 5: Density of rubric words
  // - >= 10 words: <= 50%
  // - < 10 words: <= 75%
  if (totalSectionWords > 0) {
    const rubricRatio = totalRubricWords / totalSectionWords;
    const maxAllowedRatio = totalSectionWords < 10 ? 0.75 : 0.5;

    if (rubricRatio > maxAllowedRatio + 1e-4) {
      const currentPct = Math.round(rubricRatio * 100);
      const maxPct = Math.round(maxAllowedRatio * 100);
      return {
        isValid: false,
        reason: `Слишком высокая доля терминов рубрики (${currentPct}% при допустимом максимуме ${maxPct}%). Добавьте контекст связным текстом.`
      };
    }
  }

  return { isValid: true };
}

/**
 * Extracts candidate tokens from text (IPs, Unix paths, Windows paths, identifiers).
 */
export function extractCandidateTokens(text: string): string[] {
  const candidates = new Set<string>();
  const stripPunct = (s: string) =>
    s.replace(/^[.,;:!?"'`()[\]{}<>«»]+|[.,;:!?"'`()[\]{}<>«»]+$/g, '');
  const stripTrailingPunct = (s: string) =>
    s.replace(/[.,;:!?"'`()[\]{}<>«»]+$/g, '');

  // 1. IPv4 addresses
  const ipMatches = text.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g);
  if (ipMatches) {
    ipMatches.forEach((ip) => candidates.add(ip.trim()));
  }

  // 2. Unix paths (e.g. /usr/local/bin/backup_agent)
  const unixPathMatches = text.match(/(?:\/[a-zA-Z0-9_.-]+)+/g);
  if (unixPathMatches) {
    unixPathMatches.forEach((p) => {
      const cleanedPath = stripTrailingPunct(p.trim());
      if (!cleanedPath) return;
      candidates.add(cleanedPath);
      // Also add basename
      const parts = cleanedPath.split('/').filter(Boolean);
      if (parts.length > 0) {
        const base = stripTrailingPunct(parts[parts.length - 1]);
        if (base) candidates.add(base);
      }
    });
  }

  // 3. Windows paths (e.g. C:\Users\Public\updater_helper.exe)
  const winPathMatches = text.match(/[a-zA-Z]:\\(?:[a-zA-Z0-9_.-]+\\)*[a-zA-Z0-9_.-]+/g);
  if (winPathMatches) {
    winPathMatches.forEach((p) => {
      const cleanedPath = stripTrailingPunct(p.trim());
      if (!cleanedPath) return;
      candidates.add(cleanedPath);
      candidates.add(cleanedPath.replace(/\\/g, '/'));
      const parts = cleanedPath.split('\\').filter(Boolean);
      if (parts.length > 0) {
        const base = stripTrailingPunct(parts[parts.length - 1]);
        if (base) candidates.add(base);
      }
    });
  }

  // 4. Words, filenames, Cyrillic terms, short (1-2 char) and service identifiers
  const wordMatches = text.match(/[\p{L}\p{N}_.-]+/gu);
  const cleanedWords: string[] = [];
  if (wordMatches) {
    wordMatches.forEach((w) => {
      const trimmed = w.trim();
      const cleaned = stripPunct(trimmed);
      if (cleaned.length > 0) {
        candidates.add(cleaned);
        cleanedWords.push(cleaned);
      }
      // Preserve dotfiles (e.g. .hidden_daemon) with only trailing punctuation stripped
      const trailingStripped = stripTrailingPunct(trimmed);
      if (trailingStripped.startsWith('.') && trailingStripped.length > 1) {
        candidates.add(trailingStripped);
      }
    });
  }

  // 5. Multi-word n-grams (2 to 4 words) for community cases with multi-word IoCs
  const maxWordsForNgrams = Math.min(cleanedWords.length, 400);
  for (let i = 0; i < maxWordsForNgrams; i++) {
    for (let n = 2; n <= 4 && i + n <= maxWordsForNgrams; n++) {
      candidates.add(cleanedWords.slice(i, i + n).join(' '));
    }
  }

  // 6. MAC addresses (e.g. 00:0c:29:ab:cd:ef or 00-0c-29-ab-cd-ef)
  const macMatches = text.match(/\b(?:[0-9a-fA-F]{2}[:-]){5}[0-9a-fA-F]{2}\b/g);
  if (macMatches) {
    macMatches.forEach((mac) => {
      const lower = mac.toLowerCase().trim();
      candidates.add(lower);
      candidates.add(lower.replace(/-/g, ':'));
      candidates.add(lower.replace(/:/g, '-'));
    });
  }

  // 7. Kerberos SPNs (e.g. MSSQLSvc/sql01.corp.local:1433)
  const spnMatches = text.match(/\b[a-zA-Z][a-zA-Z0-9_-]*\/[a-zA-Z0-9._-]+(?::\d{1,5})?\b/g);
  if (spnMatches) {
    spnMatches.forEach((spn) => {
      const cleaned = stripTrailingPunct(spn.trim());
      if (cleaned) candidates.add(cleaned);
    });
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
 * Salted SHA-256 hashes of IoCs (with plaintext documented in developer comments).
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
          acceptedHashes: ['58c37387d15495dcdcfa8427b79b4d8f304aec95792cc115060400a8fddaebb4'] // 198.51.100.23
        },
        {
          description: 'Скомпрометированная учетная запись SSH',
          acceptedHashes: ['6fe526017f5cb5222a1499b9f3c20d595bfb6d41b6f9a7b3242e99fe1af237ca'] // developer
        },
        {
          description: 'Артефакт закрепления с правами SUID (4755)',
          acceptedHashes: [
            'c6f320d767428ee50660047fb3c1fbdd87fa72265e0675acf302c0b37a8ecc8e', // /usr/local/bin/backup_agent
            '0c455d28e746a39b7161b62479297fe9d9e8d227546f447efd03e2dbe568e8f9'  // backup_agent
          ]
        },
        {
          description: 'Утилита для повышения привилегий через sudo',
          acceptedHashes: [
            '4910cf75a79a6a4ffcf3ef55f6782089e7be9489b2ccc09a69e347af787bcc2d', // /usr/bin/find
            '8833ff83e83053de81a5e03cfeecb284935c745013190383048fad01b2738713'  // find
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
      requiredRoots: ['ключ', 'sudoers', 'chmod', 'удал', 'ротац', 'парол', 'suid', 'revok', 'rotat', 'remov'],
      minRootMatches: 2,
      genericHint: 'План устранения должен включать минимум 2 конкретных шага: ротацию ключей, очистку sudoers или удаление SUID-бита/бэкдора.'
    }
  },

  // Sector 1 Boss Fight: Network Traffic PCAP & ARP Spoofing
  boss_fight_1: {
    caseId: 'boss_fight_1',
    executiveSummary: {
      minLength: 40,
      requiredRoots: ['перехват', 'компромет', 'утечк', 'доступ', 'arp', 'mitm', 'spoof']
    },
    timelineAndIocs: {
      minIocMatches: 2,
      genericHint: 'В таймлайне не зафиксированы ключевые IoC: сетевой IP-адрес узла, поддельный MAC-адрес атакующего (ARP spoofing) или скомпрометированная учетная запись.',
      iocChecks: [
        {
          description: 'Сетевой IP-адрес узла',
          acceptedHashes: [hashWithSalt('192.168.1.100')] // 192.168.1.100
        },
        {
          description: 'Поддельный MAC-адрес атакующего (ARP Spoofing)',
          acceptedHashes: [
            hashWithSalt('00:0c:29:ab:cd:ef'), // 00:0c:29:ab:cd:ef
            hashWithSalt('00-0c-29-ab-cd-ef') // 00-0c-29-ab-cd-ef
          ]
        },
        {
          description: 'Скомпрометированная учетная запись администратора',
          acceptedHashes: [hashWithSalt('admin')] // admin
        }
      ]
    },
    rootCauseAnalysis: {
      minLength: 35,
      requiredRoots: ['arp', 'spoof', 'poison', 'http', 'шифрован', 'tls', 'открыт', 'перехват', 'pcap'],
      genericHint: 'Анализ первопричины должен раскрывать атаку ARP Spoofing / Cache Poisoning и передачу учетных данных в открытом виде по незашифрованному протоколу HTTP.'
    },
    remediationPlan: {
      minLength: 35,
      requiredRoots: ['https', 'tls', 'dai', 'dynamic arp', 'snooping', 'сегмент', 'сертификат', 'шифрован', 'защит', 'порт'],
      minRootMatches: 2,
      genericHint: 'План устранения должен включать перевод веб-сервисов на HTTPS/TLS и внедрение Dynamic ARP Inspection (DAI) / DHCP Snooping на сетевых коммутаторах.'
    }
  },

  // Sector 2 Boss Fight: Lateral Movement & Pass-the-Hash
  boss_fight_2: {
    caseId: 'boss_fight_2',
    executiveSummary: {
      minLength: 40,
      requiredRoots: ['pass-the-hash', 'mimikatz', 'lsass', 'дамп', 'компромет', 'хеш', 'парол', 'pth', 'аккаунт', 'вторжен', 'lateral']
    },
    timelineAndIocs: {
      minIocMatches: 2,
      genericHint: 'В таймлайне пропущены ключевые IoC: IP-адрес атакующего хоста / C2, утилита сброса учетных данных mimikatz или целевой процесс lsass.exe.',
      iocChecks: [
        {
          description: 'IP-адрес атакующего хоста / C2',
          acceptedHashes: [hashWithSalt('10.10.14.5')] // 10.10.14.5
        },
        {
          description: 'Утилита извлечения учетных данных из памяти',
          acceptedHashes: [
            hashWithSalt('mimikatz'), // mimikatz
            hashWithSalt('mimikatz.exe'), // mimikatz.exe
            hashWithSalt('invoke-mimikatz') // invoke-mimikatz
          ]
        },
        {
          description: 'Целевой процесс дампа памяти учетных данных',
          acceptedHashes: [
            hashWithSalt('lsass.exe'), // lsass.exe
            hashWithSalt('lsass') // lsass
          ]
        }
      ]
    },
    rootCauseAnalysis: {
      minLength: 35,
      requiredRoots: ['mimikatz', 'lsass', 'powershell', 'iex', 'pass-the-hash', 'памят', 'дамп', 'ntlm', 'хеш', 'hash'],
      genericHint: 'Первопричина должна раскрывать загрузку вредоносного PowerShell-скрипта через IEX, дамп памяти процесса lsass.exe утилитой Mimikatz и атаку Pass-the-Hash.'
    },
    remediationPlan: {
      minLength: 35,
      requiredRoots: ['lsa', 'credential guard', 'edr', 'блокиров', 'сегмент', 'powershell', 'огранич', 'парол', 'laps', 'ротац'],
      minRootMatches: 2,
      genericHint: 'Укажите конкретные меры защиты: включение LSA Protection / Credential Guard, внедрение LAPS, ограничение ScriptBlock execution в PowerShell и сетевая изоляция компрометированного сегмента.'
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
          acceptedHashes: ['902d1f2abee32c44c79c56f71c4e4f0c88187be53ce2844dbbdfd57c10e6f57b'] // 185.220.101.5
        },
        {
          description: 'Скомпрометированная системная учетная запись',
          acceptedHashes: ['f91e0420ad2a538afeac602017127c990e291b40fc0f74c9e39aee59e701e423'] // backup_svc
        },
        {
          description: 'SUID-бинарник закрепления',
          acceptedHashes: [
            '916eaa68bde02d493096d6fde63d7110e4019a3350999c0fd4606d91f165f9ea', // /usr/local/bin/net_diagnostic
            'c36b75d0f99a5f24c26b39dc3955be0196638ecb631f77b4291250faebd827a9'  // net_diagnostic
          ]
        },
        {
          description: 'Скрипт планировщика cron',
          acceptedHashes: [
            'c084405eddafd6c3d6ab83e3673cca187e01b6bd7ddec0a8f53b2c6b76984118', // /tmp/.hidden_daemon/syncer.sh
            '6663e6ce48b3c5f7da7ea4550fe5ce621c09b0cefbe3375640e44e3be888b026'  // syncer.sh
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
      requiredRoots: ['парол', 'cron', 'chmod', 'удал', 'сегмент', 'файрвол', 'блокиров'],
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
          acceptedHashes: ['a751702d22df0f48ca2a23be1b0b8bbc66ce8a3d8a15c8f4583b2dcc38e0ca50'] // WindowsDefenderUpdateAgent_Helper
        },
        {
          description: 'Путь к вредоносному исполняемому файлу',
          acceptedHashes: [
            'de2b29779b74d40b12c386568cb3885d28a3f98fd5ae82bcd74bdbeee549af23', // C:\Users\Public\updater_helper.exe
            '4c06500b42e0854c5fc68c8fb2e3330e1dadf6146f27dddbc37a8ed99fd392a6', // c:/users/public/updater_helper.exe
            '43163171462792abe1bbdb4ec9b4d19a8319e6b6780266ebce7f7e60fe8d0b55'  // updater_helper.exe
          ]
        },
        {
          description: 'Event ID создания новой службы в Windows Event Log',
          acceptedHashes: ['10abd214196efb53ef32dfe1f8acbe6c38c51be83771bd4d82aa6141488b0d8c'] // 7045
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
      requiredRoots: ['отключ', 'удал', 'gpo', 'реестр', 'edr', 'макрос', 'служб', 'политик'],
      minRootMatches: 2,
      genericHint: 'Укажите шаги реагирования: остановка службы, удаление файла из Public, очистка ключа Run и запрет макросов через GPO.'
    }
  },

  // Case 03: Web SQLi & Webshell
  case_web_sqli_webshell: {
    caseId: 'case_web_sqli_webshell',
    executiveSummary: {
      minLength: 40,
      requiredRoots: [
        'веб', 'сайт', 'сервер', 'sql', 'инъекц', 'шелл', 'webshell', 'компромет',
        'утечк', 'магазин', 'баз', 'web', 'breach', 'compromis'
      ]
    },
    timelineAndIocs: {
      minIocMatches: 2,
      genericHint: 'В таймлайне не зафиксированы ключевые IoC: IP-адрес атакующего, уязвимый эндпоинт API или путь к веб-шеллу.',
      iocChecks: [
        {
          description: 'IP-адрес атакующего',
          acceptedHashes: [hashWithSalt('203.0.113.77')] // 203.0.113.77
        },
        {
          description: 'Уязвимый к SQLi эндпоинт API',
          acceptedHashes: [
            hashWithSalt('/api/v1/products'), // /api/v1/products
            hashWithSalt('api/v1/products')
          ]
        },
        {
          description: 'Путь к загруженному веб-шеллу',
          acceptedHashes: [
            hashWithSalt('/var/www/html/uploads/cache_img.php'), // /var/www/html/uploads/cache_img.php
            hashWithSalt('/uploads/cache_img.php'), // /uploads/cache_img.php
            hashWithSalt('cache_img.php') // cache_img.php
          ]
        }
      ]
    },
    rootCauseAnalysis: {
      minLength: 35,
      requiredRoots: [
        'sql', 'инъекц', 'sqli', 'union', 'валидац', 'фильтрац', 'загрузк',
        'upload', 'php', 'шелл', 'webshell', 'параметр', 'prepared', 'sanitiz'
      ],
      genericHint: 'Анализ первопричины должен отражать SQL-инъекцию (UNION SELECT) в API и небезопасную загрузку PHP-файла (веб-шелла) в каталог uploads.'
    },
    remediationPlan: {
      minLength: 35,
      requiredRoots: [
        'удал', 'waf', 'блокиров', 'prepared', 'параметр', 'запрет', 'php',
        'uploads', 'прав', 'патч', 'обнов', 'изол', 'remov', 'block', 'patch'
      ],
      minRootMatches: 2,
      genericHint: 'Укажите минимум 2 шага реагирования: удаление веб-шелла, блокировку IP на WAF/фаерволе, параметризацию SQL-запросов (prepared statements) и запрет исполнения PHP в uploads.'
    }
  },

  // Case 04: Phishing Headers & Sysmon PowerShell
  case_phishing_email_powershell: {
    caseId: 'case_phishing_email_powershell',
    executiveSummary: {
      minLength: 40,
      requiredRoots: [
        'фишинг', 'письм', 'бухгалтер', 'станц', 'хост', 'powershell', 'компромет',
        'атак', 'вложен', 'sysmon', 'phish', 'compromis', 'endpoint'
      ]
    },
    timelineAndIocs: {
      minIocMatches: 2,
      genericHint: 'В таймлайне пропущены ключевые IoC: реальный IP отправителя письма, фишинговый домен Return-Path или C2-домен из Sysmon.',
      iocChecks: [
        {
          description: 'Реальный IP-адрес отправителя фишинга',
          acceptedHashes: [hashWithSalt('198.51.100.88')] // 198.51.100.88
        },
        {
          description: 'Фишинговый домен отправителя (Return-Path)',
          acceptedHashes: [
            hashWithSalt('mail-verify-corp.ru'), // mail-verify-corp.ru
            hashWithSalt('mail.mail-verify-corp.ru')
          ]
        },
        {
          description: 'Внешний C2-домен полезной нагрузки',
          acceptedHashes: [hashWithSalt('cdn-update-sync.ru')] // cdn-update-sync.ru
        }
      ]
    },
    rootCauseAnalysis: {
      minLength: 35,
      requiredRoots: [
        'фишинг', 'spf', 'dmarc', 'dkim', 'спуфинг', 'spoof', 'макрос',
        'winword', 'powershell', 'sysmon', 'docm', 'вложен', 'phish'
      ],
      genericHint: 'Первопричина должна раскрывать спуфинг отправителя (spf=fail, dmarc=fail) и запуск скрытого PowerShell из процесса WINWORD.EXE.'
    },
    remediationPlan: {
      minLength: 35,
      requiredRoots: [
        'dmarc', 'spf', 'блокиров', 'изол', 'edr', 'макрос', 'gpo', 'удал',
        'карантин', 'dns', 'прокси', 'парол', 'ротац', 'block', 'isolat'
      ],
      minRootMatches: 2,
      genericHint: 'Укажите конкретные меры: изоляцию хоста, блокировку C2-домена и IP отправителя, настройку карантина при dmarc=fail и запрет макросов через GPO.'
    }
  },

  // Sector 2 Case 5: SSH Brute-Force & Cron Persistence
  case_ssh_cron_persistence: {
    caseId: 'case_ssh_cron_persistence',
    executiveSummary: {
      minLength: 40,
      requiredRoots: [
        'компромет', 'сервер', 'хост', 'бастион', 'доступ', 'узел', 'взлом', 'ssh', 'compromis', 'host'
      ]
    },
    timelineAndIocs: {
      minIocMatches: 2,
      genericHint: 'В таймлайне должны быть зафиксированы минимум 2 IoC: IP атакующего, скомпрометированная УЗ, файл authorized_keys или cron-задание.',
      iocChecks: [
        {
          description: 'Внешний IP-адрес атакующего',
          acceptedHashes: [hashWithSalt('198.51.100.64')] // 198.51.100.64
        },
        {
          description: 'Скомпрометированная учетная запись SSH',
          acceptedHashes: [hashWithSalt('deploy_bot')] // deploy_bot
        },
        {
          description: 'Файл cron для закрепления',
          acceptedHashes: [
            hashWithSalt('/etc/cron.d/sys-telemetry'), // /etc/cron.d/sys-telemetry
            hashWithSalt('sys-telemetry')
          ]
        },
        {
          description: 'Файл авторизованных SSH-ключей с бэкдором',
          acceptedHashes: [
            hashWithSalt('/home/deploy_bot/.ssh/authorized_keys'), // /home/deploy_bot/.ssh/authorized_keys
            hashWithSalt('authorized_keys')
          ]
        }
      ]
    },
    rootCauseAnalysis: {
      minLength: 35,
      requiredRoots: [
        'ssh', 'брутфорс', 'перебор', 'парол', 'authorized_keys', 'ключ', 'cron', 'закреплен', 'brute', 'persist'
      ],
      genericHint: 'Первопричина должна описывать перебор пароля SSH, добавление постороннего ключа в authorized_keys и закрепление через cron.'
    },
    remediationPlan: {
      minLength: 35,
      requiredRoots: [
        'удал', 'очист', 'ротац', 'парол', 'ключ', 'cron', 'fail2ban', 'блокиров', 'отключ', 'passwordauthentication', 'remov', 'rotat'
      ],
      minRootMatches: 2,
      genericHint: 'Укажите минимум 2 шага реагирования: удаление вредоносного cron-задания, очистку authorized_keys, ротацию пароля, блокировку IP или настройку fail2ban / запрета парольного входа.'
    }
  },

  // Sector 2 Case 6: Active Directory Kerberoasting
  case_ad_kerberoasting: {
    caseId: 'case_ad_kerberoasting',
    executiveSummary: {
      minLength: 40,
      requiredRoots: [
        'компромет', 'домен', 'kerberoast', 'билет', 'учетн', 'доступ', 'сервис', 'хост', 'атак', 'compromis'
      ]
    },
    timelineAndIocs: {
      minIocMatches: 2,
      genericHint: 'В таймлайне должны быть указаны ключевые IoC: IP рабочей станции, SPN/учетная запись сервиса, код шифрования 0x17 (RC4) или Event ID 4769.',
      iocChecks: [
        {
          description: 'IP-адрес рабочей станции-источника',
          acceptedHashes: [hashWithSalt('10.20.15.42')] // 10.20.15.42
        },
        {
          description: 'Целевой SPN или сервисная учетная запись',
          acceptedHashes: [
            hashWithSalt('MSSQLSvc/sql01.corp.local:1433'), // MSSQLSvc/sql01.corp.local:1433
            hashWithSalt('svc_mssql')
          ]
        },
        {
          description: 'Тип шифрования RC4 (0x17)',
          acceptedHashes: [
            hashWithSalt('0x17'), // 0x17
            hashWithSalt('rc4'),
            hashWithSalt('rc4-hmac')
          ]
        },
        {
          description: 'Событие запроса TGS (Event ID 4769) или инициатор',
          acceptedHashes: [
            hashWithSalt('4769'),
            hashWithSalt('j.miller')
          ]
        }
      ]
    },
    rootCauseAnalysis: {
      minLength: 35,
      requiredRoots: [
        'kerberoast', 'tgs', 'rc4', 'spn', '4769', 'офлайн', 'перебор', 'шифрован', 'билет', 'kerberos'
      ],
      genericHint: 'Первопричина должна раскрывать технику Kerberoasting: запрос TGS-билета (4769) для SPN с шифрованием RC4 (0x17) для последующего офлайн-взлома пароля сервисной УЗ.'
    },
    remediationPlan: {
      minLength: 35,
      requiredRoots: [
        'gmsa', 'aes', 'ротац', 'смен', 'парол', 'отключ', 'rc4', 'мониторинг', 'алерт', '4769', 'изол', 'rotat'
      ],
      minRootMatches: 2,
      genericHint: 'Укажите минимум 2 меры: перевод сервисной УЗ на gMSA или ротацию длинного пароля, включение только AES-шифрования Kerberos (отказ от RC4) и настройку детекта Event ID 4769 (0x17).'
    }
  },

  // Sector 3 Boss Fight (Red Team): Web -> Host -> AD Chain
  boss_fight_3: {
    caseId: 'boss_fight_3',
    executiveSummary: {
      minLength: 40,
      requiredRoots: [
        'компромет', 'цепочк', 'атак', 'api', 'веб', 'хост', 'домен', 'утечк', 'эскалац', 'compromis'
      ]
    },
    timelineAndIocs: {
      minIocMatches: 2,
      genericHint: 'В таймлайне укажите минимум 2 ключевых IoC из логов: внешний IP (203.0.113.77), адрес метаданных (169.254.169.254), SUID-бинарник (/usr/bin/find), SPN (MSSQLSvc/db01.corp.local:1433) или Event ID 4769 / 0x17.',
      iocChecks: [
        {
          description: 'Внешний IP-адрес атакующего',
          acceptedHashes: [hashWithSalt('203.0.113.77')] // 203.0.113.77
        },
        {
          description: 'Адрес облачной службы метаданных (SSRF)',
          acceptedHashes: [hashWithSalt('169.254.169.254')] // 169.254.169.254
        },
        {
          description: 'SUID-бинарник для эскалации привилегий на хосте',
          acceptedHashes: [
            hashWithSalt('/usr/bin/find'), // /usr/bin/find
            hashWithSalt('web-app-01')
          ]
        },
        {
          description: 'Индикатор Kerberoasting в AD (SPN, 4769 или 0x17)',
          acceptedHashes: [
            hashWithSalt('MSSQLSvc/db01.corp.local:1433'), // MSSQLSvc/db01.corp.local:1433
            hashWithSalt('4769'),
            hashWithSalt('0x17')
          ]
        }
      ]
    },
    rootCauseAnalysis: {
      minLength: 35,
      requiredRoots: [
        'bola', 'idor', 'sqli', 'union', 'ssrf', 'imds', 'suid', 'kerberoast', 'rc4', 'параметр', 'авторизац'
      ],
      genericHint: 'Первопричина должна описывать звенья цепочки: BOLA/SQLi в API, SSRF к метаданным (169.254.169.254), SUID root на /usr/bin/find и Kerberoasting (4769/RC4) в AD.'
    },
    remediationPlan: {
      minLength: 35,
      requiredRoots: [
        'параметр', 'prepared', 'tenant', 'авторизац', 'imdsv2', 'egress', 'suid', 'gmsa', 'aes', 'ротац', 'rc4', 'блокиров'
      ],
      minRootMatches: 2,
      genericHint: 'Укажите минимум 2 системные меры: параметризованные запросы и проверка tenantId, IMDSv2 и блокировка приватных IP для SSRF, снятие SUID с find, перевод сервисной УЗ на gMSA/AES и ротация токенов.'
    }
  },

  // Sector 4 Boss Fight (Blue Team): APT Containment & NIST SP 800-61 IR
  boss_fight_4: {
    caseId: 'boss_fight_4',
    executiveSummary: {
      minLength: 40,
      requiredRoots: [
        'инцидент', 'компромет', 'эксфильтрац', 'утечк', 'apt', 'фишинг', 'сдерживан', 'хост', 'сервер', 'compromis'
      ]
    },
    timelineAndIocs: {
      minIocMatches: 2,
      genericHint: 'В таймлайне укажите минимум 2 ключевых IoC: C2 IP (198.51.100.91) или домен (cdn-fin-sync.example), заражённые хосты (WS-FIN-08 / FS-CORP-02), файл (sync_agent.exe / finance_q4_archive.7z) или УЗ (svc_backup_fin).',
      iocChecks: [
        {
          description: 'Инфраструктура C2 (IP или домен)',
          acceptedHashes: [
            hashWithSalt('198.51.100.91'), // 198.51.100.91
            hashWithSalt('cdn-fin-sync.example')
          ]
        },
        {
          description: 'Затронутый хост или рабочая станция',
          acceptedHashes: [
            hashWithSalt('WS-FIN-08'), // WS-FIN-08
            hashWithSalt('FS-CORP-02'),
            hashWithSalt('10.30.12.18')
          ]
        },
        {
          description: 'Артефакт закрепления или эксфильтрации',
          acceptedHashes: [
            hashWithSalt('sync_agent.exe'), // sync_agent.exe
            hashWithSalt('finance_q4_archive.7z'),
            hashWithSalt('invoice_q4.hta')
          ]
        },
        {
          description: 'Скомпрометированная учётная запись или процесс',
          acceptedHashes: [
            hashWithSalt('svc_backup_fin'), // svc_backup_fin
            hashWithSalt('mshta.exe'),
            hashWithSalt('m.sokolova')
          ]
        }
      ]
    },
    rootCauseAnalysis: {
      minLength: 35,
      requiredRoots: [
        'фишинг', 'excel', 'mshta', 'маяк', 'beacon', 'c2', 'латеральн', 'перемещен', 'schtasks', 'закреплен', 'эксфильтрац'
      ],
      genericHint: 'Первопричина должна описывать цепочку: фишинг Excel -> mshta.exe, C2-маяк к cdn-fin-sync.example, боковое перемещение под svc_backup_fin, закрепление через schtasks и выгрузку архива.'
    },
    remediationPlan: {
      minLength: 35,
      requiredRoots: [
        'изол', 'edr', 'блокиров', 'отзыв', 'ротац', 'удал', 'schtasks', 'sigma', 'сегментац', 'zero trust', 'сдерживан', 'парол'
      ],
      minRootMatches: 2,
      genericHint: 'Укажите минимум 2 меры по NIST SP 800-61: EDR-изоляция хостов с сохранением RAM, блокировка C2 IP/домена, отзыв/ротация УЗ, удаление задачи планировщика, добавление Sigma-правила и микросегментация.'
    }
  },

  // Sector 5 Boss Fight (Purple Master): End-to-End AppSec + CI/CD + Cloud IAM + GRC
  boss_fight_5: {
    caseId: 'boss_fight_5',
    executiveSummary: {
      minLength: 40,
      requiredRoots: [
        'инцидент', 'компромет', 'утечк', 'эксфильтрац', 'облак', 'ci/cd', 'github', 's3', 'пдн', 'клиент', 'finpay', 'аудит'
      ]
    },
    timelineAndIocs: {
      minIocMatches: 2,
      genericHint: 'В таймлайне укажите минимум 2 ключевых IoC: IP эксфильтрации (203.0.113.77), бакет/файл (finpay-prod-backups / customers_2026.sql.gz), роль IAM (ci-deploy-admin), PR/актора (ext-fork-user / release.yml) или файл кода (ordersRepo.ts).',
      iocChecks: [
        {
          description: 'IP-адрес эксфильтрации или актор CI/CD',
          acceptedHashes: [
            hashWithSalt('203.0.113.77'),
            hashWithSalt('ext-fork-user')
          ]
        },
        {
          description: 'Скомпрометированная облачная роль или workflow',
          acceptedHashes: [
            hashWithSalt('ci-deploy-admin'),
            hashWithSalt('release.yml')
          ]
        },
        {
          description: 'Затронутый S3-бакет или утекший дамп БД',
          acceptedHashes: [
            hashWithSalt('finpay-prod-backups'),
            hashWithSalt('customers_2026.sql.gz')
          ]
        },
        {
          description: 'Уязвимый файл исходного кода API',
          acceptedHashes: [
            hashWithSalt('ordersRepo.ts'),
            hashWithSalt('finpay-dev-secret')
          ]
        }
      ]
    },
    rootCauseAnalysis: {
      minLength: 35,
      requiredRoots: [
        'pull_request_target', 'script injection', 'инъекц', 'wildcard', 'iam', 's3', 'public', 'jwt', 'order by', 'permissions', 'write-all'
      ],
      genericHint: 'Первопричина должна описывать цепочку: уязвимый код (дефолтный JWT_SECRET и ORDER BY), Script Injection в pull_request_target с write-all, избыточная роль IAM (wildcard) и открытый S3-бакет.'
    },
    remediationPlan: {
      minLength: 35,
      requiredRoots: [
        'отзыв', 'ротац', 'oidc', 'block public', 'iam', 'allowlist', 'бел', 'kms', 'semgrep', 'trivy', 'уведом', '152-фз', 'gdpr', 'iso'
      ],
      minRootMatches: 2,
      genericHint: 'Укажите минимум 2 комплексные меры (AppSec + DevSecOps + GRC): отзыв/ротация IAM-ключей и S3 Block Public Access, OIDC и permissions: read в CI, allowlist для ORDER BY и KMS для JWT, уведомление по ПДн (152-ФЗ/GDPR) и пересмотр прав по ISO 27001.'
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
  let hasCoherenceViolation = false;

  // 1. Executive Summary (25 points)
  const execText = (submission?.executiveSummary ?? '').trim();
  if (isSpamOrGibberish(execText) || execText.length < rubric.executiveSummary.minLength) {
    sectionFeedback.executiveSummary = `Резюме инцидента слишком краткое или содержит бессмысленный спам. Опиши масштаб компрометации и затронутые системы (минимум ${rubric.executiveSummary.minLength} символов).`;
  } else {
    const coherence = validateSectionCoherence(execText, rubric.executiveSummary.requiredRoots);
    if (!coherence.isValid) {
      hasCoherenceViolation = true;
      sectionFeedback.executiveSummary = coherence.reason || 'В резюме инцидента нарушены требования к связности текста.';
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
  }

  // 2. Timeline and IoCs (30 points)
  const timelineText = (submission?.timelineIoCs ?? '').trim();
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
  const rootText = (submission?.rootCauseAnalysis ?? '').trim();
  if (isSpamOrGibberish(rootText) || rootText.length < rubric.rootCauseAnalysis.minLength) {
    sectionFeedback.rootCauseAnalysis = `Анализ первопричины слишком краток. Опишите конкретный вектор атаки (минимум ${rubric.rootCauseAnalysis.minLength} символов).`;
  } else {
    const coherence = validateSectionCoherence(rootText, rubric.rootCauseAnalysis.requiredRoots);
    if (!coherence.isValid) {
      hasCoherenceViolation = true;
      sectionFeedback.rootCauseAnalysis = coherence.reason || 'В анализе первопричины нарушены требования к связности текста.';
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
  }

  // 4. Remediation Plan (20 points)
  const remedText = (submission?.remediationPlan ?? '').trim();
  if (isSpamOrGibberish(remedText) || remedText.length < rubric.remediationPlan.minLength) {
    sectionFeedback.remediationPlan = `План реагирования слишком краток. Опишите технические шаги изоляции и восстановления (минимум ${rubric.remediationPlan.minLength} символов).`;
  } else {
    const coherence = validateSectionCoherence(remedText, rubric.remediationPlan.requiredRoots);
    if (!coherence.isValid) {
      hasCoherenceViolation = true;
      sectionFeedback.remediationPlan = coherence.reason || 'В плане реагирования нарушены требования к связности текста.';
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
  }

  const rawPercentage = Math.round((totalPoints / maxPoints) * 100);
  const status = (!hasCoherenceViolation && rawPercentage >= 75) ? 'APPROVED' : 'REJECTED';
  const percentage = hasCoherenceViolation ? Math.min(rawPercentage, 70) : rawPercentage;
  const score = hasCoherenceViolation ? Math.min(totalPoints, 70) : totalPoints;

  let zeroComment = '';
  if (status === 'APPROVED') {
    zeroComment = 'Отчет принят. Фактура криминалистики собрана четко, ключевые IoC зафиксированы, вектор подтвержден. Зачисляю опыт в деку.';
  } else {
    zeroComment = 'Этот отчет в SOC даже стажер не примет. Часть секций завалена, ключевые индикаторы атаки пропущены. Исправляй подсвеченные блоки и пересдавай.';
  }

  return {
    status,
    score,
    maxScore: maxPoints,
    percentage,
    sectionFeedback,
    zeroComment
  };
}
