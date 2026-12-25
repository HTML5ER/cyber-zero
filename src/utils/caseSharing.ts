/**
 * CYBER//ZERO P2P Scenario Sharing Subsystem
 * Uses lz-string compression for offline peer-to-peer case exchange,
 * cipher tokens (CZ-CASE::...), web URLs, and Telegram Mini App deep links.
 */

import {
  compressToEncodedURIComponent,
  decompressFromEncodedURIComponent,
  compressToBase64,
  decompressFromBase64
} from 'lz-string';
import type { PracticeCase } from '../types';
import { hashWithSalt } from './cryptoValidator';

export interface ExportableCaseDraft {
  title: string;
  author: string;
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'ZeroDay';
  scenario: string;
  targetSystem: string;
  rawLogs: string;
  taskQuestion: string;
  taskAnswerPlain: string;
  taskHint: string;
}

export interface ExportedCasePayload {
  v: number;
  title: string;
  author: string;
  diff?: 'Easy' | 'Medium' | 'Hard' | 'ZeroDay';
  scen: string;
  sys: string;
  logs: { name?: string; src?: string; text: string }[];
  tasks: { id?: string; q: string; hash: string; hint: string }[];
}

export interface CaseSharePackage {
  cipherToken: string;
  webUrl: string;
  telegramUrl?: string;
  isTelegramSupported: boolean;
  telegramLength: number;
}

const TELEGRAM_STARTAPP_MAX_LENGTH = 512;
const TOKEN_PREFIX = 'CZ-CASE::';

/**
 * Converts standard Base64 string to URL-safe Base64url (A-Za-z0-9_-)
 */
function toBase64Url(base64Str: string): string {
  return base64Str.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Converts Base64url string back to standard Base64
 */
function fromBase64Url(base64UrlStr: string): string {
  let base64 = base64UrlStr.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4 !== 0) {
    base64 += '=';
  }
  return base64;
}

/**
 * Exports a user-authored case draft into sharing formats.
 */
export function exportCase(
  draft: ExportableCaseDraft,
  origin: string = '',
  options: { tgPrefix?: 'case_' | 'c_' } = {}
): CaseSharePackage {
  const answerHash = hashWithSalt(draft.taskAnswerPlain);

  const payload: ExportedCasePayload = {
    v: 1,
    title: draft.title.trim(),
    author: draft.author.trim() || 'Anonymous Operator',
    diff: draft.difficulty,
    scen: draft.scenario.trim(),
    sys: draft.targetSystem.trim() || 'Linux Target',
    logs: [
      {
        name: 'incident_evidence.log',
        src: 'incident_evidence.log',
        text: draft.rawLogs.trim()
      }
    ],
    tasks: [
      {
        id: 'user_t_1',
        q: draft.taskQuestion.trim(),
        hash: answerHash,
        hint: draft.taskHint.trim() || 'Изучите журнал расследования.'
      }
    ]
  };

  const jsonStr = JSON.stringify(payload);

  // 1. Full URI-encoded compression for Cipher Token and Web Fallback
  const compressedUri = compressToEncodedURIComponent(jsonStr);
  const cipherToken = `${TOKEN_PREFIX}${compressedUri}`;
  const webUrl = origin ? `${origin}/?case=${compressedUri}` : `/?case=${compressedUri}`;

  // 2. Base64url compression strictly for Telegram Mini App ?startapp=
  const base64Str = compressToBase64(jsonStr);
  const base64UrlStr = toBase64Url(base64Str);
  const prefix = options.tgPrefix || 'c_';
  const startAppParam = `${prefix}${base64UrlStr}`;
  const isTelegramSupported = startAppParam.length <= TELEGRAM_STARTAPP_MAX_LENGTH;

  const botBaseUrl = (
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_TELEGRAM_BOT_URL) ||
    'https://t.me/cyber_zerobot/cyberzeroDeck'
  ).replace(/\/+$/, '');
  const telegramUrl = isTelegramSupported
    ? `${botBaseUrl}?startapp=${startAppParam}`
    : undefined;

  return {
    cipherToken,
    webUrl,
    telegramUrl,
    isTelegramSupported,
    telegramLength: startAppParam.length
  };
}

/**
 * Imports a case from cipher token, web query param, or Telegram startapp param.
 */
export function importCase(rawInput: string): PracticeCase | null {
  if (!rawInput || typeof rawInput !== 'string') return null;

  let cleaned = rawInput.trim();

  // Extract payload from full URLs or query strings if present
  if (cleaned.includes('#case=')) {
    cleaned = cleaned.split('#case=')[1];
  } else if (cleaned.includes('?case=')) {
    cleaned = cleaned.split('?case=')[1];
  } else if (cleaned.includes('&case=')) {
    cleaned = cleaned.split('&case=')[1];
  } else if (cleaned.includes('#startapp=')) {
    cleaned = cleaned.split('#startapp=')[1];
  } else if (cleaned.includes('?startapp=')) {
    cleaned = cleaned.split('?startapp=')[1];
  } else if (cleaned.includes('&startapp=')) {
    cleaned = cleaned.split('&startapp=')[1];
  } else if (cleaned.includes('tgWebAppStartParam=')) {
    cleaned = cleaned.split('tgWebAppStartParam=')[1];
  } else if (cleaned.includes('start_param=')) {
    cleaned = cleaned.split('start_param=')[1];
  } else if (cleaned.startsWith('case=')) {
    cleaned = cleaned.slice(5);
  } else if (cleaned.startsWith('startapp=')) {
    cleaned = cleaned.slice(9);
  } else if (cleaned.startsWith('#')) {
    cleaned = cleaned.slice(1);
  }

  // Strip trailing query parameters or URL fragments if any (e.g. &tgWebAppVersion=..., #tgWebAppData=...)
  if (cleaned.includes('&')) {
    cleaned = cleaned.split('&')[0];
  }
  if (cleaned.includes('#')) {
    cleaned = cleaned.split('#')[0];
  }

  // Decode percent-encoded characters if present
  if (cleaned.includes('%')) {
    try {
      cleaned = decodeURIComponent(cleaned);
    } catch {
      // Fallback
    }
  }

  // Strip token prefix if present
  if (cleaned.startsWith(TOKEN_PREFIX)) {
    cleaned = cleaned.slice(TOKEN_PREFIX.length);
  }

  let jsonStr: string | null = null;

  // Case A: Telegram Mini App parameter (starts with case_ or c_ and uses Base64url)
  if (cleaned.startsWith('case_') || cleaned.startsWith('c_')) {
    try {
      const base64Url = cleaned.startsWith('case_') ? cleaned.slice(5) : cleaned.slice(2);
      const base64 = fromBase64Url(base64Url);
      jsonStr = decompressFromBase64(base64);
    } catch {
      // Fallback
    }
  }

  // Case B: Standard compressed URI component
  if (!jsonStr) {
    try {
      jsonStr = decompressFromEncodedURIComponent(cleaned);
    } catch {
      // Fallback
    }
  }

  // Case C: Standard Base64
  if (!jsonStr) {
    try {
      jsonStr = decompressFromBase64(cleaned);
    } catch {
      // Fail
    }
  }

  if (!jsonStr) return null;

  try {
    const payload = JSON.parse(jsonStr) as ExportedCasePayload;
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return null;
    }

    // Required string fields: title, author, scen, sys (each <= 20000 chars)
    if (typeof payload.title !== 'string' || payload.title.length > 20000 || !payload.title.trim()) {
      return null;
    }
    if (typeof payload.author !== 'string' || payload.author.length > 20000) {
      return null;
    }
    if (typeof payload.scen !== 'string' || payload.scen.length > 20000) {
      return null;
    }
    if (typeof payload.sys !== 'string' || payload.sys.length > 20000) {
      return null;
    }

    if (payload.v !== undefined && typeof payload.v !== 'number') {
      return null;
    }
    if (payload.diff !== undefined && !['Easy', 'Medium', 'Hard', 'ZeroDay'].includes(payload.diff)) {
      return null;
    }

    // Validate logs (must be array, <= 5 logs)
    if (!Array.isArray(payload.logs) || payload.logs.length > 5) {
      return null;
    }
    for (const log of payload.logs) {
      if (!log || typeof log !== 'object' || Array.isArray(log)) {
        return null;
      }
      if (typeof log.text !== 'string' || log.text.length > 20000) {
        return null;
      }
      const hasSrc = typeof log.src === 'string' && log.src.length <= 20000;
      const hasName = typeof log.name === 'string' && log.name.length <= 20000;
      if (!hasSrc && !hasName) {
        return null;
      }
      if (log.src !== undefined && !hasSrc) {
        return null;
      }
      if (log.name !== undefined && !hasName) {
        return null;
      }
    }

    // Validate tasks (must be array, 1..5 tasks)
    if (!Array.isArray(payload.tasks) || payload.tasks.length < 1 || payload.tasks.length > 5) {
      return null;
    }
    const HEX_64_REGEX = /^[0-9a-f]{64}$/i;
    for (const t of payload.tasks) {
      if (!t || typeof t !== 'object' || Array.isArray(t)) {
        return null;
      }
      if (typeof t.q !== 'string' || t.q.length > 20000) {
        return null;
      }
      if (typeof t.hint !== 'string' || t.hint.length > 20000) {
        return null;
      }
      if (typeof t.hash !== 'string' || !HEX_64_REGEX.test(t.hash)) {
        return null;
      }
      if (t.id !== undefined && (typeof t.id !== 'string' || t.id.length > 20000)) {
        return null;
      }
    }

    const practiceCase: PracticeCase = {
      id: `comm_${Math.random().toString(36).substring(2, 9)}`,
      title: `[COMMUNITY] ${payload.title.trim()}`,
      sectorId: 0,
      difficulty: payload.diff || 'Medium',
      scenario: payload.scen || 'Пользовательский сценарий расследования.',
      targetSystem: payload.sys || 'Isolated Target Node',
      isCommunity: true,
      author: payload.author || 'Anonymous',
      artifactsLogs: payload.logs.map((l) => ({
        filename: (typeof l.src === 'string' && l.src.trim()) || (typeof l.name === 'string' && l.name.trim()) || 'incident_evidence.log',
        content: l.text
      })),
      tasks: payload.tasks.map((t, idx) => ({
        id: typeof t.id === 'string' && t.id.trim() ? t.id : `user_t_${idx + 1}`,
        description: t.q,
        expectedHash: t.hash.toLowerCase(),
        hint: t.hint
      }))
    };

    return practiceCase;
  } catch {
    return null;
  }
}
