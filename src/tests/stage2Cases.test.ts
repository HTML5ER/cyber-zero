import { describe, it, expect } from 'vitest';
import { READY_MADE_PRACTICE_CASES } from '../data/incidentsData';
import { verifyHash } from '../utils/cryptoValidator';
import { generateCaseLogs } from '../utils/logGenerator';
import {
  evaluateIncidentReport,
  extractCandidateTokens,
  REPORT_RUBRICS
} from '../utils/reportEvaluator';

describe('Stage 2 Practical SOC Cases (ДЕЛО №05 & ДЕЛО №06)', () => {
  describe('Track tagging across all 6 ready-made cases', () => {
    it('assigns expected tracks to all 6 cases', () => {
      expect(READY_MADE_PRACTICE_CASES).toHaveLength(6);

      const byId = Object.fromEntries(READY_MADE_PRACTICE_CASES.map((c) => [c.id, c]));
      expect(byId.case_linux_suid_cron.tracks).toEqual(['blue', 'red']);
      expect(byId.case_windows_registry_persistence.tracks).toEqual(['blue', 'purple']);
      expect(byId.case_web_sqli_webshell.tracks).toEqual(['red', 'purple']);
      expect(byId.case_phishing_email_powershell.tracks).toEqual(['blue', 'purple']);
      expect(byId.case_ssh_cron_persistence.tracks).toEqual(['blue', 'red']);
      expect(byId.case_ad_kerberoasting.tracks).toEqual(['red', 'blue']);
    });
  });

  describe('ДЕЛО №05: case_ssh_cron_persistence', () => {
    const case5 = READY_MADE_PRACTICE_CASES.find((c) => c.id === 'case_ssh_cron_persistence');

    it('exists with 3 tasks and verifies all plaintext answers via verifyHash', () => {
      expect(case5).toBeDefined();
      expect(case5!.tasks).toHaveLength(3);

      const [t1, t2, t3] = case5!.tasks;
      expect(verifyHash('198.51.100.64', t1.expectedHash!)).toBe(true);
      expect(verifyHash('10.0.0.1', t1.expectedHash!)).toBe(false);

      expect(verifyHash('deploy_bot', t2.expectedHash!)).toBe(true);
      expect(verifyHash('root', t2.expectedHash!)).toBe(false);

      expect(verifyHash('/etc/cron.d/sys-telemetry', t3.expectedHash!)).toBe(true);
      expect(verifyHash('/etc/cron.d/sys-telemetry', t3.acceptedHashes!)).toBe(true);
      expect(verifyHash('sys-telemetry', t3.acceptedHashes!)).toBe(true);
    });

    it('generates Linux SIEM logs containing all target IoCs', () => {
      const logs = generateCaseLogs('case_ssh_cron_persistence');
      expect(logs.length).toBeGreaterThanOrEqual(150);

      const combined = logs.map((l) => `${l.source} ${l.message} ${l.raw}`).join('\n');
      expect(combined).toContain('198.51.100.64');
      expect(combined).toContain('deploy_bot');
      expect(combined).toContain('/home/deploy_bot/.ssh/authorized_keys');
      expect(combined).toContain('/etc/cron.d/sys-telemetry');
      expect(combined).not.toMatch(/Microsoft-Windows-Security-Auditing/i);
    });

    it('approves a valid incident report and rejects spam', () => {
      const rubric = REPORT_RUBRICS.case_ssh_cron_persistence;
      expect(rubric).toBeDefined();

      const validResult = evaluateIncidentReport(
        {
          caseId: 'case_ssh_cron_persistence',
          executiveSummary: 'Зафиксирована компрометация бастион-хоста prod-bastion-01 и несанкционированный доступ по SSH.',
          timelineIoCs: 'Атакующий с IP 198.51.100.64 скомпрометировал учетную запись deploy_bot, добавил ключ в /home/deploy_bot/.ssh/authorized_keys и создал задачу /etc/cron.d/sys-telemetry.',
          rootCauseAnalysis: 'Первопричиной стал успешный перебор пароля SSH для deploy_bot и последующее закрепление через authorized_keys и cron.',
          remediationPlan: 'Необходимо удалить вредоносное задание cron, очистить authorized_keys, выполнить ротацию паролей и настроить fail2ban с блокировкой IP.'
        },
        rubric
      );
      expect(validResult.sectionFeedback).toEqual({});
      expect(validResult.status).toBe('APPROVED');
      expect(validResult.score).toBe(100);

      const spamResult = evaluateIncidentReport(
        {
          caseId: 'case_ssh_cron_persistence',
          executiveSummary: 'test test test test',
          timelineIoCs: '--------',
          rootCauseAnalysis: 'aaaaaaa',
          remediationPlan: '123'
        },
        rubric
      );
      expect(spamResult.status).toBe('REJECTED');
    });
  });

  describe('ДЕЛО №06: case_ad_kerberoasting', () => {
    const case6 = READY_MADE_PRACTICE_CASES.find((c) => c.id === 'case_ad_kerberoasting');

    it('exists with 3 tasks and verifies all plaintext answers via verifyHash', () => {
      expect(case6).toBeDefined();
      expect(case6!.tasks).toHaveLength(3);

      const [t1, t2, t3] = case6!.tasks;
      expect(verifyHash('10.20.15.42', t1.expectedHash!)).toBe(true);
      expect(verifyHash('192.168.1.1', t1.expectedHash!)).toBe(false);

      expect(verifyHash('MSSQLSvc/sql01.corp.local:1433', t2.expectedHash!)).toBe(true);
      expect(verifyHash('MSSQLSvc/sql01.corp.local:1433', t2.acceptedHashes!)).toBe(true);
      expect(verifyHash('svc_mssql', t2.acceptedHashes!)).toBe(true);

      expect(verifyHash('0x17', t3.expectedHash!)).toBe(true);
      expect(verifyHash('0x17', t3.acceptedHashes!)).toBe(true);
      expect(verifyHash('rc4', t3.acceptedHashes!)).toBe(true);
      expect(verifyHash('rc4-hmac', t3.acceptedHashes!)).toBe(true);
    });

    it('generates pure Windows/AD SIEM logs with ZERO sshd entries and expected IoCs', () => {
      const logs = generateCaseLogs('case_ad_kerberoasting');
      expect(logs.length).toBeGreaterThanOrEqual(150);

      const combined = logs.map((l) => `${l.source} ${l.message} ${l.raw}`).join('\n');
      expect(combined).not.toMatch(/\bsshd\b/i);
      expect(combined).toContain('4769');
      expect(combined).toContain('0x17');
      expect(combined).toContain('MSSQLSvc/sql01.corp.local:1433');
      expect(combined).toContain('svc_mssql');
      expect(combined).toContain('10.20.15.42');
      expect(combined).toContain('j.miller');
    });

    it('extracts Kerberos SPNs intact in extractCandidateTokens', () => {
      const tokens = extractCandidateTokens(
        'Запрос TGS (4769) на SPN MSSQLSvc/sql01.corp.local:1433 с 10.20.15.42 (шифрование 0x17).'
      );
      expect(tokens).toContain('MSSQLSvc/sql01.corp.local:1433');
      expect(tokens).toContain('10.20.15.42');
      expect(tokens).toContain('0x17');
    });

    it('approves a valid incident report and rejects spam', () => {
      const rubric = REPORT_RUBRICS.case_ad_kerberoasting;
      expect(rubric).toBeDefined();

      const validResult = evaluateIncidentReport(
        {
          caseId: 'case_ad_kerberoasting',
          executiveSummary: 'Выявлена компрометация учетной записи сервиса в домене Active Directory методом Kerberoasting.',
          timelineIoCs: 'С рабочей станции 10.20.15.42 пользователь j.miller запросил TGS (Event ID 4769) для SPN MSSQLSvc/sql01.corp.local:1433 с шифрованием 0x17.',
          rootCauseAnalysis: 'Злоумышленник применил атаку Kerberoasting: запросил сервисный билет TGS (4769) с устаревшим шифрованием RC4 для офлайн-перебора пароля.',
          remediationPlan: 'Необходимо перевести сервисную учетную запись на gMSA и выполнить смену длинного пароля. Также следует отключить устаревший RC4 в пользу шифрования AES и настроить детектирование события 4769 в SIEM.'
        },
        rubric
      );
      expect(validResult.sectionFeedback).toEqual({});
      expect(validResult.status).toBe('APPROVED');
      expect(validResult.score).toBe(100);

      const spamResult = evaluateIncidentReport(
        {
          caseId: 'case_ad_kerberoasting',
          executiveSummary: 'spam spam spam spam',
          timelineIoCs: '0000000000',
          rootCauseAnalysis: 'bbbbbbb',
          remediationPlan: 'ok'
        },
        rubric
      );
      expect(spamResult.status).toBe('REJECTED');
    });
  });
});
