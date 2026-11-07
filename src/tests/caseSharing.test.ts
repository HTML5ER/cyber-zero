import { describe, it, expect } from 'vitest';
import { compressToEncodedURIComponent } from 'lz-string';
import { exportCase, importCase } from '../utils/caseSharing';

describe('caseSharing: importCase schema validation', () => {
  const VALID_HASH_64 = 'a'.repeat(64);

  const createValidPayload = () => ({
    v: 1,
    title: 'Valid Case Title',
    author: 'Test Author',
    diff: 'Medium' as const,
    scen: 'Investigation scenario text',
    sys: 'Ubuntu 24.04 Server',
    logs: [
      {
        src: 'auth.log',
        text: 'Apr 12 10:00:00 server sshd[123]: Accepted password for root'
      }
    ],
    tasks: [
      {
        id: 'task_1',
        q: 'Find the compromised service',
        hint: 'Inspect sshd log records',
        hash: VALID_HASH_64
      }
    ]
  });

  const encodePayload = (payload: unknown): string => {
    return compressToEncodedURIComponent(JSON.stringify(payload));
  };

  it('imports a valid case successfully', () => {
    const payload = createValidPayload();
    const token = encodePayload(payload);
    const result = importCase(token);

    expect(result).not.toBeNull();
    expect(result!.title).toBe('[COMMUNITY] Valid Case Title');
    expect(result!.author).toBe('Test Author');
    expect(result!.difficulty).toBe('Medium');
    expect(result!.artifactsLogs.length).toBe(1);
    expect(result!.artifactsLogs[0].filename).toBe('auth.log');
    expect(result!.tasks.length).toBe(1);
    expect(result!.tasks[0].expectedHash).toBe(VALID_HASH_64);
  });

  it('imports a case produced by exportCase', () => {
    const draft = {
      title: 'Incident X',
      author: 'CyberOp',
      difficulty: 'Hard' as const,
      scenario: 'Web shell detected on production gateway',
      targetSystem: 'Debian 12',
      rawLogs: 'POST /shell.php 200 OK',
      taskQuestion: 'What file was uploaded?',
      taskAnswerPlain: 'shell.php',
      taskHint: 'Check POST requests'
    };

    const pkg = exportCase(draft);
    const importedFromToken = importCase(pkg.cipherToken);
    expect(importedFromToken).not.toBeNull();
    expect(importedFromToken!.title).toBe('[COMMUNITY] Incident X');
    expect(importedFromToken!.artifactsLogs[0].filename).toBe('incident_evidence.log');

    const importedFromUrl = importCase(pkg.webUrl);
    expect(importedFromUrl).not.toBeNull();
    expect(importedFromUrl!.title).toBe('[COMMUNITY] Incident X');

    // Test import from #case= hash URL
    const hashUrl = `https://cyberzero.app/#case=${pkg.cipherToken}`;
    const importedFromHashUrl = importCase(hashUrl);
    expect(importedFromHashUrl).not.toBeNull();
    expect(importedFromHashUrl!.title).toBe('[COMMUNITY] Incident X');

    // Test import from percent-encoded token URL
    const encodedTokenUrl = `https://cyberzero.app/?case=${encodeURIComponent(pkg.cipherToken)}`;
    const importedFromEncoded = importCase(encodedTokenUrl);
    expect(importedFromEncoded).not.toBeNull();
    expect(importedFromEncoded!.title).toBe('[COMMUNITY] Incident X');
  });

  describe('Hash validation (strict 64 hex characters)', () => {
    it('accepts valid uppercase 64 hex characters and normalizes to lowercase', () => {
      const payload = createValidPayload();
      payload.tasks[0].hash = 'ABCDEF0123456789'.repeat(4);
      const res = importCase(encodePayload(payload));
      expect(res).not.toBeNull();
      expect(res!.tasks[0].expectedHash).toBe('abcdef0123456789'.repeat(4));
    });
    it('returns null when task hash is 63 characters long', () => {
      const payload = createValidPayload();
      payload.tasks[0].hash = 'a'.repeat(63);
      expect(importCase(encodePayload(payload))).toBeNull();
    });

    it('returns null when task hash is 65 characters long', () => {
      const payload = createValidPayload();
      payload.tasks[0].hash = 'a'.repeat(65);
      expect(importCase(encodePayload(payload))).toBeNull();
    });

    it('returns null when task hash contains non-hex characters', () => {
      const payload = createValidPayload();
      payload.tasks[0].hash = 'g'.repeat(64); // 'g' is not hex
      expect(importCase(encodePayload(payload))).toBeNull();

      payload.tasks[0].hash = 'a'.repeat(63) + 'Z';
      expect(importCase(encodePayload(payload))).toBeNull();
    });

    it('returns null when task hash is empty or not a string', () => {
      const payload = createValidPayload();
      (payload.tasks[0] as unknown as { hash: unknown }).hash = '';
      expect(importCase(encodePayload(payload))).toBeNull();

      (payload.tasks[0] as unknown as { hash: unknown }).hash = 12345;
      expect(importCase(encodePayload(payload))).toBeNull();
    });
  });

  describe('Logs count validation (<= 5 logs)', () => {
    it('accepts exactly 5 logs (boundary check)', () => {
      const payload = createValidPayload();
      payload.logs = Array.from({ length: 5 }, (_, i) => ({
        src: `log_${i}.log`,
        text: `Log entry ${i}`
      }));
      const res = importCase(encodePayload(payload));
      expect(res).not.toBeNull();
      expect(res!.artifactsLogs.length).toBe(5);
    });

    it('returns null when logs array exceeds 5 logs (e.g. 6 logs)', () => {
      const payload = createValidPayload();
      payload.logs = Array.from({ length: 6 }, (_, i) => ({
        src: `log_${i}.log`,
        text: `Log entry ${i}`
      }));
      expect(importCase(encodePayload(payload))).toBeNull();
    });

    it('accepts empty logs array (0 <= 5)', () => {
      const payload = createValidPayload();
      payload.logs = [];
      const res = importCase(encodePayload(payload));
      expect(res).not.toBeNull();
      expect(res!.artifactsLogs.length).toBe(0);
    });
  });

  describe('Tasks count validation (1..5 tasks)', () => {
    it('returns null when tasks array is empty (0 tasks)', () => {
      const payload = createValidPayload();
      payload.tasks = [];
      expect(importCase(encodePayload(payload))).toBeNull();
    });

    it('accepts boundary of 5 tasks', () => {
      const payload = createValidPayload();
      payload.tasks = Array.from({ length: 5 }, (_, i) => ({
        id: `t_${i}`,
        q: `Question ${i}`,
        hint: `Hint ${i}`,
        hash: VALID_HASH_64
      }));
      const res = importCase(encodePayload(payload));
      expect(res).not.toBeNull();
      expect(res!.tasks.length).toBe(5);
    });

    it('returns null when tasks count exceeds 5 (e.g. 6 tasks)', () => {
      const payload = createValidPayload();
      payload.tasks = Array.from({ length: 6 }, (_, i) => ({
        id: `t_${i}`,
        q: `Question ${i}`,
        hint: `Hint ${i}`,
        hash: VALID_HASH_64
      }));
      expect(importCase(encodePayload(payload))).toBeNull();
    });
  });

  describe('String length limits (<= 20000 characters)', () => {
    it('returns null when title exceeds 20000 characters', () => {
      const payload = createValidPayload();
      payload.title = 'A'.repeat(20001);
      expect(importCase(encodePayload(payload))).toBeNull();
    });

    it('returns null when author exceeds 20000 characters', () => {
      const payload = createValidPayload();
      payload.author = 'B'.repeat(20001);
      expect(importCase(encodePayload(payload))).toBeNull();
    });

    it('returns null when scenario exceeds 20000 characters', () => {
      const payload = createValidPayload();
      payload.scen = 'C'.repeat(20001);
      expect(importCase(encodePayload(payload))).toBeNull();
    });

    it('returns null when targetSystem exceeds 20000 characters', () => {
      const payload = createValidPayload();
      payload.sys = 'D'.repeat(20001);
      expect(importCase(encodePayload(payload))).toBeNull();
    });

    it('returns null when a log text exceeds 20000 characters', () => {
      const payload = createValidPayload();
      payload.logs[0].text = 'L'.repeat(20001);
      expect(importCase(encodePayload(payload))).toBeNull();
    });

    it('returns null when a task question exceeds 20000 characters', () => {
      const payload = createValidPayload();
      payload.tasks[0].q = 'Q'.repeat(20001);
      expect(importCase(encodePayload(payload))).toBeNull();
    });

    it('returns null when a task hint exceeds 20000 characters', () => {
      const payload = createValidPayload();
      payload.tasks[0].hint = 'H'.repeat(20001);
      expect(importCase(encodePayload(payload))).toBeNull();
    });

    it('accepts fields with exactly 20000 characters', () => {
      const payload = createValidPayload();
      payload.title = 'T'.repeat(20000);
      payload.author = 'A'.repeat(20000);
      payload.scen = 'S'.repeat(20000);
      payload.sys = 'X'.repeat(20000);
      payload.logs[0].text = 'Log'.repeat(5000); // 15000 chars <= 20000
      payload.tasks[0].q = 'Q'.repeat(20000);
      payload.tasks[0].hint = 'H'.repeat(20000);

      const res = importCase(encodePayload(payload));
      expect(res).not.toBeNull();
    });
  });

  describe('Corrupted payloads and type integrity', () => {
    it('returns null for empty string or non-string inputs', () => {
      expect(importCase('')).toBeNull();
      expect(importCase('   ')).toBeNull();
      expect(importCase(null as unknown as string)).toBeNull();
      expect(importCase(undefined as unknown as string)).toBeNull();
    });

    it('returns null for unparseable compressed string', () => {
      expect(importCase('CZ-CASE::NOT_A_VALID_LZ_STRING_@@@@#')).toBeNull();
      expect(importCase('garbage_token_string_here')).toBeNull();
    });

    it('returns null when JSON is not an object (e.g. primitive or array)', () => {
      expect(importCase(encodePayload('just a plain string'))).toBeNull();
      expect(importCase(encodePayload(42))).toBeNull();
      expect(importCase(encodePayload(true))).toBeNull();
      expect(importCase(encodePayload([1, 2, 3]))).toBeNull();
    });

    it('returns null when required fields are missing or wrong type', () => {
      const missingTitle = createValidPayload();
      delete (missingTitle as Partial<typeof missingTitle>).title;
      expect(importCase(encodePayload(missingTitle))).toBeNull();

      const emptyTitle = createValidPayload();
      emptyTitle.title = '   ';
      expect(importCase(encodePayload(emptyTitle))).toBeNull();

      const missingAuthor = createValidPayload();
      delete (missingAuthor as Partial<typeof missingAuthor>).author;
      expect(importCase(encodePayload(missingAuthor))).toBeNull();

      const missingScen = createValidPayload();
      delete (missingScen as Partial<typeof missingScen>).scen;
      expect(importCase(encodePayload(missingScen))).toBeNull();

      const missingSys = createValidPayload();
      delete (missingSys as Partial<typeof missingSys>).sys;
      expect(importCase(encodePayload(missingSys))).toBeNull();

      const invalidLogs = createValidPayload();
      (invalidLogs as unknown as { logs: unknown }).logs = 'not an array';
      expect(importCase(encodePayload(invalidLogs))).toBeNull();

      const invalidTasks = createValidPayload();
      (invalidTasks as unknown as { tasks: unknown }).tasks = 'not an array';
      expect(importCase(encodePayload(invalidTasks))).toBeNull();
    });

    it('returns null when log item lacks both src and name', () => {
      const payload = createValidPayload();
      payload.logs = [{ text: 'Log text without filename or src' } as unknown as { src: string; text: string }];
      expect(importCase(encodePayload(payload))).toBeNull();
    });

    it('returns null when log src exceeds 20000 characters or is not a string', () => {
      const payload = createValidPayload();
      payload.logs = [{ src: 's'.repeat(20001), text: 'ok' }];
      expect(importCase(encodePayload(payload))).toBeNull();

      const invalidSrcType = createValidPayload();
      (invalidSrcType.logs[0] as unknown as { src: unknown }).src = 99999;
      expect(importCase(encodePayload(invalidSrcType))).toBeNull();
    });

    it('returns null when log text is not a string', () => {
      const payload = createValidPayload();
      (payload.logs[0] as unknown as { text: unknown }).text = 12345;
      expect(importCase(encodePayload(payload))).toBeNull();
    });

    it('returns null when task id exceeds 20000 characters or is not a string', () => {
      const payload = createValidPayload();
      payload.tasks[0].id = 'i'.repeat(20001);
      expect(importCase(encodePayload(payload))).toBeNull();

      const invalidIdType = createValidPayload();
      (invalidIdType.tasks[0] as unknown as { id: unknown }).id = false;
      expect(importCase(encodePayload(invalidIdType))).toBeNull();
    });

    it('returns null when task q or hint is not a string', () => {
      const payloadQ = createValidPayload();
      (payloadQ.tasks[0] as unknown as { q: unknown }).q = null;
      expect(importCase(encodePayload(payloadQ))).toBeNull();

      const payloadHint = createValidPayload();
      (payloadHint.tasks[0] as unknown as { hint: unknown }).hint = ['not', 'string'];
      expect(importCase(encodePayload(payloadHint))).toBeNull();
    });

    it('returns null when diff or v is invalid', () => {
      const payloadDiff = createValidPayload();
      (payloadDiff as unknown as { diff: unknown }).diff = 'Impossible';
      expect(importCase(encodePayload(payloadDiff))).toBeNull();

      const payloadV = createValidPayload();
      (payloadV as unknown as { v: unknown }).v = 'one';
      expect(importCase(encodePayload(payloadV))).toBeNull();
    });

    it('prioritizes log.src over log.name in imported artifactsLogs', () => {
      const payload = createValidPayload();
      payload.logs = [{ src: 'from_src.log', name: 'from_name.log', text: 'evidence content' }] as unknown as { src: string; text: string }[];
      const res = importCase(encodePayload(payload));
      expect(res).not.toBeNull();
      expect(res!.artifactsLogs[0].filename).toBe('from_src.log');
    });
  });
});
