import { describe, it, expect } from 'vitest';
import { CURRICULUM_MODULES_LIST } from '../data/curriculumRegistry';
import { MODULE_04_DATA } from '../data/module04Data';
import { MODULE_05_DATA } from '../data/module05Data';
import { MODULE_08_DATA } from '../data/module08Data';
import { MODULE_15_DATA } from '../data/module15Data';
import { READY_MADE_PRACTICE_CASES } from '../data/incidentsData';
import { verifyHash } from '../utils/cryptoValidator';
import { evaluateIncidentReport, REPORT_RUBRICS } from '../utils/reportEvaluator';

describe('Phase 3 Modernization & SOC Cases Regression Suite', () => {
  describe('Curriculum Modernization & Brand Cleanup', () => {
    it('contains zero legacy HTB CPTS or Cisco course/exam strings across module01Data..module15Data', () => {
      const forbiddenPatterns = [
        /HTB CPTS/i,
        /в курсе Cisco/i,
        /на экзамене Cisco/i,
        /из программы Cisco/i,
        /тестах Cisco/i
      ];

      for (const mod of CURRICULUM_MODULES_LIST) {
        const serialized = JSON.stringify(mod);
        for (const pattern of forbiddenPatterns) {
          expect(
            serialized,
            `Module ${mod.moduleId} matched forbidden pattern ${pattern}`
          ).not.toMatch(pattern);
        }
      }
    });

    it('contains zero crackmapexec references in MODULE_08_DATA (replaced by NetExec/nxc)', () => {
      const serialized = JSON.stringify(MODULE_08_DATA);
      expect(serialized).not.toMatch(/crackmapexec/i);
    });

    it('MODULE_04_DATA includes all 6 NIST CSF 2.0 functions (including Govern) and ISO/IEC 27001:2022', () => {
      const serialized = JSON.stringify(MODULE_04_DATA);
      for (const fn of ['Govern', 'Identify', 'Protect', 'Detect', 'Respond', 'Recover']) {
        expect(serialized).toContain(fn);
      }
      expect(serialized).toContain('ISO/IEC 27001:2022');
    });

    it('MODULE_05_DATA includes PCI DSS v4.0 and Russian Bug Bounty platforms (Standoff 365 / BI.ZONE Bug Bounty)', () => {
      const serialized = JSON.stringify(MODULE_05_DATA);
      expect(serialized).toContain('PCI DSS v4.0');
      expect(serialized).toContain('Standoff 365');
      expect(serialized).toContain('BI.ZONE Bug Bounty');
    });

    it('MODULE_15_DATA references NIST SP 800-61 Rev. 3, SANS PICERL, and MaxPatrol SIEM', () => {
      const serialized = JSON.stringify(MODULE_15_DATA);
      expect(serialized).toContain('NIST SP 800-61 Rev. 3');
      expect(serialized).toContain('SANS PICERL');
      expect(serialized).toContain('MaxPatrol SIEM');
    });
  });

  describe('New IncidentHub Cases (Case 03 & Case 04)', () => {
    it('case_web_sqli_webshell verifies every task hash via verifyHash and evaluates valid vs empty/spam reports', () => {
      const c = READY_MADE_PRACTICE_CASES.find((item) => item.id === 'case_web_sqli_webshell');
      expect(c).toBeDefined();
      expect(c!.tasks.length).toBe(3);

      const answers: Record<string, string[]> = {
        task_c3_1: ['203.0.113.77'],
        task_c3_2: ['/api/v1/products', 'api/v1/products'],
        task_c3_3: ['/var/www/html/uploads/cache_img.php', '/uploads/cache_img.php', 'cache_img.php']
      };

      for (const task of c!.tasks) {
        const expected = task.acceptedHashes ?? [task.expectedHash];
        for (const ans of answers[task.id]) {
          expect(verifyHash(ans, expected)).toBe(true);
        }
        expect(verifyHash('wrong_answer_value', expected)).toBe(false);
      }

      const rubric = REPORT_RUBRICS.case_web_sqli_webshell;
      expect(rubric).toBeDefined();

      const validResult = evaluateIncidentReport(
        {
          caseId: 'case_web_sqli_webshell',
          executiveSummary:
            'Произошел критический инцидент безопасности: злоумышленник получил удаленный доступ к серверу электронной коммерции через уязвимость базы данных.',
          timelineIoCs:
            '14:05:44 атакующий с IP 203.0.113.77 проэксплуатировал /api/v1/products и в 14:06:30 вызвал /uploads/cache_img.php',
          rootCauseAnalysis:
            'Отсутствие параметризованных запросов (prepared statements) вызвало SQLi (UNION SELECT), а небезопасная загрузка файлов позволила разместить PHP webshell.',
          remediationPlan:
            'Необходимо удалить вредоносный веб-шелл из каталога загрузок, заблокировать атакующий адрес на WAF, перевести запросы на параметризацию и запретить исполнение PHP в uploads.'
        },
        rubric
      );
      expect(validResult.sectionFeedback).toEqual({});
      expect(validResult.status).toBe('APPROVED');

      const emptyResult = evaluateIncidentReport(
        {
          caseId: 'case_web_sqli_webshell',
          executiveSummary: '',
          timelineIoCs: '',
          rootCauseAnalysis: '',
          remediationPlan: ''
        },
        rubric
      );
      expect(emptyResult.status).toBe('REJECTED');

      const spamResult = evaluateIncidentReport(
        {
          caseId: 'case_web_sqli_webshell',
          executiveSummary: 'ааааааааааааааааааааааааааааааааааааааааааааа',
          timelineIoCs: '1111111111111111111111111111111111111111111111',
          rootCauseAnalysis: 'тест тест тест тест тест тест тест тест тест тест',
          remediationPlan: 'просто перезагрузить сервер и ничего не делать'
        },
        rubric
      );
      expect(spamResult.status).toBe('REJECTED');
    });

    it('case_phishing_email_powershell verifies every task hash via verifyHash and evaluates valid vs empty/spam reports', () => {
      const c = READY_MADE_PRACTICE_CASES.find((item) => item.id === 'case_phishing_email_powershell');
      expect(c).toBeDefined();
      expect(c!.tasks.length).toBe(3);

      const answers: Record<string, string[]> = {
        task_c4_1: ['198.51.100.88'],
        task_c4_2: ['mail-verify-corp.ru', 'mail.mail-verify-corp.ru'],
        task_c4_3: ['cdn-update-sync.ru']
      };

      for (const task of c!.tasks) {
        const expected = task.acceptedHashes ?? [task.expectedHash];
        for (const ans of answers[task.id]) {
          expect(verifyHash(ans, expected)).toBe(true);
        }
        expect(verifyHash('wrong_answer_value', expected)).toBe(false);
      }

      const rubric = REPORT_RUBRICS.case_phishing_email_powershell;
      expect(rubric).toBeDefined();

      const validResult = evaluateIncidentReport(
        {
          caseId: 'case_phishing_email_powershell',
          executiveSummary:
            'Рабочая станция FIN-WS-14 в бухгалтерии скомпрометирована через фишинговое письмо с вложением и запуск скрытого PowerShell.',
          timelineIoCs:
            'Письмо отправлено с 198.51.100.88 (Return-Path mail-verify-corp.ru), затем powershell.exe обратился к C2-домену cdn-update-sync.ru.',
          rootCauseAnalysis:
            'Спуфинг отправителя (spf=fail, dmarc=fail) не был заблокирован почтовым шлюзом, а макрос в docm-вложении запустил powershell.exe из WINWORD.EXE.',
          remediationPlan:
            'Изолировать хост FIN-WS-14 через EDR, заблокировать домен cdn-update-sync.ru и IP 198.51.100.88, настроить карантин при dmarc=fail и запретить макросы через GPO.'
        },
        rubric
      );
      expect(validResult.sectionFeedback).toEqual({});
      expect(validResult.status).toBe('APPROVED');

      const emptyResult = evaluateIncidentReport(
        {
          caseId: 'case_phishing_email_powershell',
          executiveSummary: '',
          timelineIoCs: '',
          rootCauseAnalysis: '',
          remediationPlan: ''
        },
        rubric
      );
      expect(emptyResult.status).toBe('REJECTED');

      const spamResult = evaluateIncidentReport(
        {
          caseId: 'case_phishing_email_powershell',
          executiveSummary: 'zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz',
          timelineIoCs: '000000000000000000000000000000000000000000000',
          rootCauseAnalysis: 'неизвестно почему так произошло в системе',
          remediationPlan: 'просто выключить компьютер пользователя на всякий случай'
        },
        rubric
      );
      expect(spamResult.status).toBe('REJECTED');
    });
  });
});
