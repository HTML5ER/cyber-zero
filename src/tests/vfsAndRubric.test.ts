import { describe, it, expect } from 'vitest';
import { createVfsSession } from '../utils/vfsEngine';
import { generateCaseLogs, filterSiemLogs } from '../utils/logGenerator';
import {
  evaluateIncidentReport,
  REPORT_RUBRICS,
  type ReportSubmission
} from '../utils/reportEvaluator';
import { exportCase, importCase } from '../utils/caseSharing';

describe('VFS, SIEM, Rubric and Case Sharing Engines (vfsAndRubric)', () => {
  describe('In-Memory VFS Engine (vfsEngine)', () => {
    it('should navigate directories with relative and absolute paths', () => {
      const vfs = createVfsSession('default');
      expect(vfs.cwd).toBe('/home/operator');

      let res = vfs.execute('cd /var/log');
      expect(res.exitCode).toBe(0);
      expect(vfs.cwd).toBe('/var/log');

      res = vfs.execute('cd ..');
      expect(vfs.cwd).toBe('/var');

      res = vfs.execute('cd ~');
      expect(vfs.cwd).toBe('/home/operator');
    });

    it('should read file contents and support pipe filtering with grep', () => {
      const vfs = createVfsSession('boss_sector_0');
      const res = vfs.execute('cat /var/log/auth.log | grep developer');
      expect(res.exitCode).toBe(0);
      expect(res.output).toContain('Accepted publickey for developer from 198.51.100.23');
    });

    it('should find SUID binaries in isolated preset trees', () => {
      const bossVfs = createVfsSession('boss_sector_0');
      const bossFind = bossVfs.execute('find / -perm -4000');
      expect(bossFind.exitCode).toBe(0);
      expect(bossFind.output).toContain('/usr/local/bin/backup_agent');

      const caseVfs = createVfsSession('case_linux_suid_cron');
      const caseFind = caseVfs.execute('find / -perm -4000');
      expect(caseFind.exitCode).toBe(0);
      expect(caseFind.output).toContain('/usr/local/bin/net_diagnostic');
      expect(caseFind.output).not.toContain('/usr/local/bin/backup_agent');
    });

    it('should inspect crontab and processes in isolated presets', () => {
      const caseVfs = createVfsSession('case_linux_suid_cron');
      const crontabRes = caseVfs.execute('crontab -l');
      expect(crontabRes.output).toContain('/tmp/.hidden_daemon/syncer.sh');

      const psRes = caseVfs.execute('ps aux | grep backup_svc');
      expect(psRes.output).toContain('backup_svc');
    });
  });

  describe('SIEM Log & Noise Generator (logGenerator)', () => {
    it('should generate 150+ lines with background noise and target artifacts', () => {
      const logs = generateCaseLogs('case_linux_suid_cron');
      expect(logs.length).toBeGreaterThanOrEqual(150);

      const targetArtifacts = logs.filter((l) => l.isTargetArtifact);
      expect(targetArtifacts.length).toBeGreaterThanOrEqual(3);
      expect(logs.some((l) => l.raw.includes('185.220.101.5'))).toBe(true);
    });

    it('should filter SIEM logs by source, severity and search query', () => {
      const logs = generateCaseLogs('case_linux_suid_cron');
      const filteredCrit = filterSiemLogs(logs, { levelFilter: 'WARN_CRIT' });
      expect(filteredCrit.every((l) => l.level === 'WARN' || l.level === 'CRIT')).toBe(true);

      const filteredIp = filterSiemLogs(logs, { searchQuery: '185.220.101.5' });
      expect(filteredIp.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('Incident Report Evaluator (reportEvaluator)', () => {
    const rubric = REPORT_RUBRICS['boss_fight_0'];

    it('should REJECT empty or spam gibberish submissions', () => {
      const junkSubmission: ReportSubmission = {
        caseId: 'boss_fight_0',
        executiveSummary: 'aaaaa aaaaa aaaaa aaaaa aaaaa',
        timelineIoCs: 'test test test test test',
        rootCauseAnalysis: 'asdf asdf asdf asdf asdf',
        remediationPlan: '12345 12345 12345 12345'
      };

      const result = evaluateIncidentReport(junkSubmission, rubric);
      expect(result.status).toBe('REJECTED');
      expect(result.percentage).toBeLessThan(75);
      expect(result.zeroComment).toContain('Этот отчет в SOC даже стажер не примет');
    });

    it('should APPROVE a high-quality forensic report with valid IoCs and vectors', () => {
      const validSubmission: ReportSubmission = {
        caseId: 'boss_fight_0',
        executiveSummary: 'Зафиксирована критическая компрометация производственного хоста Linux с несанкционированным доступом.',
        timelineIoCs: 'В 03:41 зафиксирован вход по SSH с IP 198.51.100.23 под учетной записью developer. Внедрен SUID бинарник /usr/local/bin/backup_agent.',
        rootCauseAnalysis: 'Злоумышленник использовал скомпрометированный SSH ключ developer и выполнил sudo find GTFOBins для повышения привилегий до root.',
        remediationPlan: '1. Ротация всех ключей SSH. 2. Очистить файл /etc/sudoers от правила NOPASSWD find. 3. Снять SUID-бит chmod u-s и удалить бэкдор backup_agent.'
      };

      const result = evaluateIncidentReport(validSubmission, rubric);
      expect(result.status).toBe('APPROVED');
      expect(result.percentage).toBeGreaterThanOrEqual(75);
      expect(result.zeroComment).toContain('Отчет принят');
    });

    it('should never leak plaintext IoCs in rejection feedback', () => {
      const missingIocSubmission: ReportSubmission = {
        caseId: 'boss_fight_0',
        executiveSummary: 'Зафиксирована компрометация производственного хоста Linux с несанкционированным доступом.',
        timelineIoCs: 'Таймлайн инцидента произошел ночью, кто-то подключился и запустил шелл.',
        rootCauseAnalysis: 'Злоумышленник использовал уязвимость конфигурации и повысил привилегии.',
        remediationPlan: 'Провести аудит системы и настроить мониторинг.'
      };

      const result = evaluateIncidentReport(missingIocSubmission, rubric);
      const feedbackStr = JSON.stringify(result.sectionFeedback);
      // Strictly verify no leak of real IP or binary path
      expect(feedbackStr).not.toContain('198.51.100.23');
      expect(feedbackStr).not.toContain('/usr/local/bin/backup_agent');
    });
  });

  describe('P2P Case Sharing (caseSharing)', () => {
    it('should export a compact case to CZ-CASE token and Telegram URL when <= 512 chars', () => {
      const compactDraft = {
        title: 'Redis Scan',
        author: 'ZeroCool',
        difficulty: 'Easy' as const,
        scenario: 'Port 6379 exposed.',
        targetSystem: 'Ubuntu 22',
        rawLogs: 'Client 192.168.1.50 auth fail',
        taskQuestion: 'Target IP?',
        taskAnswerPlain: '192.168.1.50',
        taskHint: 'Check log'
      };

      const exported = exportCase(compactDraft, 'https://cyberzero.app');
      expect(exported.cipherToken.startsWith('CZ-CASE::')).toBe(true);
      expect(exported.webUrl).toContain('/?case=');
      expect(exported.isTelegramSupported).toBe(true);
      expect(exported.telegramUrl).toContain('https://t.me/cyber_zero_bot/app?startapp=c_');

      // Verify Base64url charset in telegram URL
      const startParam = exported.telegramUrl!.split('startapp=')[1];
      expect(startParam).toMatch(/^c_[A-Za-z0-9_-]+$/);
    });

    it('should disable Telegram link when payload exceeds 512 chars but preserve cipher token', () => {
      const longDraft = {
        title: 'Большой лог инцидента с длинным описанием сценария расследования',
        author: 'SecurityArchitect',
        difficulty: 'Hard' as const,
        scenario: 'Подробный сценарий расследования сетевого вторжения через веб-сервер с эксфильтрацией данных и внедрением множества артефактов.',
        targetSystem: 'Ubuntu 22.04 LTS Production Server Cluster',
        rawLogs: 'Oct 28 01:12:04 prod-db sshd[4401]: Accepted password for backup_svc from 185.220.101.5 port 55102 ssh2\n'.repeat(5),
        taskQuestion: 'Какой IP адрес использовался злоумышленником для первичного проникновения?',
        taskAnswerPlain: '185.220.101.5',
        taskHint: 'Изучите строки журнала авторизации sshd'
      };

      const exported = exportCase(longDraft, 'https://cyberzero.app');
      expect(exported.cipherToken.startsWith('CZ-CASE::')).toBe(true);
      expect(exported.telegramLength).toBeGreaterThan(512);
      expect(exported.isTelegramSupported).toBe(false);
      expect(exported.telegramUrl).toBeUndefined();
    });

    it('should accurately import a case from CZ-CASE token', () => {
      const draft = {
        title: 'Тестовый кейс SSH',
        author: 'AcidBurn',
        difficulty: 'Easy' as const,
        scenario: 'Подбор пароля к серверу.',
        targetSystem: 'Debian 12',
        rawLogs: 'sshd: Failed password for root from 10.0.0.1',
        taskQuestion: 'Укажите IP атакующего',
        taskAnswerPlain: '10.0.0.1',
        taskHint: 'Первая строка лога'
      };

      const exported = exportCase(draft);
      const imported = importCase(exported.cipherToken);

      expect(imported).not.toBeNull();
      expect(imported!.title).toBe('[COMMUNITY] Тестовый кейс SSH');
      expect(imported!.author).toBe('AcidBurn');
      expect(imported!.isCommunity).toBe(true);
      expect(imported!.tasks[0].expectedHash).toMatch(/^[a-f0-9]{64}$/i);

      // Verify import from ?case= query param
      const importedFromUrl = importCase(exported.webUrl);
      expect(importedFromUrl).not.toBeNull();
      expect(importedFromUrl!.title).toBe('[COMMUNITY] Тестовый кейс SSH');
    });

    it('should support both c_ and case_ Telegram startapp formats', () => {
      const compactDraft = {
        title: 'Redis Scan',
        author: 'ZeroCool',
        difficulty: 'Easy' as const,
        scenario: 'Port 6379 exposed.',
        targetSystem: 'Ubuntu 22',
        rawLogs: 'Client 192.168.1.50 auth fail',
        taskQuestion: 'Target IP?',
        taskAnswerPlain: '192.168.1.50',
        taskHint: 'Check log'
      };

      const cExported = exportCase(compactDraft, 'https://cyberzero.app');
      const cStartParam = cExported.telegramUrl!.split('startapp=')[1];
      expect(cStartParam.startsWith('c_')).toBe(true);
      const importedC = importCase(cStartParam);
      expect(importedC).not.toBeNull();
      expect(importedC!.title).toBe('[COMMUNITY] Redis Scan');

      const caseExported = exportCase(compactDraft, 'https://cyberzero.app', { tgPrefix: 'case_' });
      const caseStartParam = caseExported.telegramUrl!.split('startapp=')[1];
      expect(caseStartParam.startsWith('case_')).toBe(true);
      const importedCaseRes = importCase(caseStartParam);
      expect(importedCaseRes).not.toBeNull();
      expect(importedCaseRes!.title).toBe('[COMMUNITY] Redis Scan');
    });
  });
});
