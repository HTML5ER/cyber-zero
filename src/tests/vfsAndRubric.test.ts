import { describe, it, expect } from 'vitest';
import { createVfsSession } from '../utils/vfsEngine';
import { generateCaseLogs, filterSiemLogs } from '../utils/logGenerator';
import {
  evaluateIncidentReport,
  validateSectionCoherence,
  extractCandidateTokens,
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

    it('should parse quoted arguments and find "Failed password" in auth.log across presets', () => {
      const caseVfs = createVfsSession('case_linux_suid_cron');
      const res = caseVfs.execute('grep "Failed password" /var/log/auth.log');
      expect(res.exitCode).toBe(0);
      expect(res.output).toContain('Failed password for root from 185.220.101.5');
      expect(res.output).not.toContain('No such file');

      // Also verify on default session
      const defaultVfs = createVfsSession('default');
      const defRes = defaultVfs.execute('grep "Failed password" /var/log/auth.log');
      expect(defRes.exitCode).toBe(0);
      expect(defRes.output).toContain('Failed password for invalid user admin');

      // Also verify on boss_sector_0 session (used in ActiveLesson)
      const bossVfs = createVfsSession('boss_sector_0');
      const bossRes = bossVfs.execute('grep "Failed password" /var/log/auth.log');
      expect(bossRes.exitCode).toBe(0);
      expect(bossRes.output).toContain('Failed password for invalid user admin');
    });

    it('should handle unclosed regex brackets like grep "[" safely with exit code 2', () => {
      const vfs = createVfsSession('default');
      const res = vfs.execute('grep "["');
      expect(res.exitCode).toBe(2);
      expect(res.output).toContain('grep: Unmatched [');

      const pipeRes = vfs.execute('echo "sample text" | grep "["');
      expect(pipeRes.exitCode).toBe(2);
      expect(pipeRes.output).toContain('grep: Unmatched [');

      // Unclosed paren and missing pattern
      const parenRes = vfs.execute('grep "("');
      expect(parenRes.exitCode).toBe(2);
      expect(parenRes.output).toContain('grep: Unmatched (');

      const noPatternRes = vfs.execute('echo "sample text" | grep');
      expect(noPatternRes.exitCode).toBe(2);
      expect(noPatternRes.output).toContain('Usage: grep');

      // Grep on directory
      const dirGrepRes = vfs.execute('grep "root" /var');
      expect(dirGrepRes.exitCode).toBe(2);
      expect(dirGrepRes.output).toContain('grep: /var: Is a directory');
    });

    it('should find shell scripts with find / -name "*.sh" and escape special characters like "("', () => {
      const caseVfs = createVfsSession('case_linux_suid_cron');
      const findSh = caseVfs.execute('find / -name "*.sh"');
      expect(findSh.exitCode).toBe(0);
      expect(findSh.output).toContain('/tmp/.hidden_daemon/syncer.sh');

      // Escaping special characters in find -name pattern without throwing SyntaxError
      const parenFind = caseVfs.execute('find -name "("');
      expect(parenFind.exitCode).toBe(0);
      expect(parenFind.output).toBe('');

      const bracketFind = caseVfs.execute('find / -name "["');
      expect(bracketFind.exitCode).toBe(0);

      // -type f filtering
      const typedFind = caseVfs.execute('find /tmp -type f -name "*.sh"');
      expect(typedFind.exitCode).toBe(0);
      expect(typedFind.output).toContain('/tmp/.hidden_daemon/syncer.sh');

      // Missing argument validation
      const missingArgFind = caseVfs.execute('find / -name');
      expect(missingArgFind.exitCode).toBe(1);
      expect(missingArgFind.output).toContain("missing argument to '-name'");
    });

    it('should execute echo and wc -l pipelines', () => {
      const vfs = createVfsSession('default');
      const res = vfs.execute('echo hi | wc -l');
      expect(res.exitCode).toBe(0);
      expect(res.output.trim()).toBe('1');

      const resMulti = vfs.execute("echo -e 'line1\\nline2\\nline3' | wc -l");
      expect(resMulti.exitCode).toBe(0);
      expect(resMulti.output.trim()).toBe('3');

      const resCat = vfs.execute('cat /etc/passwd | wc -l');
      expect(resCat.exitCode).toBe(0);
      expect(resCat.output.trim()).toBe('3');

      const resWordCount = vfs.execute('echo "one two three" | wc -w');
      expect(resWordCount.exitCode).toBe(0);
      expect(resWordCount.output.trim()).toBe('3');

      // Pipeline error isolation: errors in upstream command must not be piped as data
      const failedPipe = vfs.execute('cat /nonexistent_file | wc -l');
      expect(failedPipe.exitCode).toBe(1);
      expect(failedPipe.output).toContain('No such file or directory');
      expect(failedPipe.output).not.toBe('1');

      const failedGrepPipe = vfs.execute('cat /nonexistent_file | grep nonexistent');
      expect(failedGrepPipe.exitCode).toBe(1);
      expect(failedGrepPipe.output).toContain('No such file or directory');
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

    it('should REJECT keyword-stacked submission for boss_fight_0 (Example 1)', () => {
      const stackedSubmission: ReportSubmission = {
        caseId: 'boss_fight_0',
        executiveSummary: 'сервер хост доступ взлом компромет утечка breach host узел',
        timelineIoCs: '198.51.100.23 developer backup_agent find',
        rootCauseAnalysis: 'ssh sudo find gtfobins suid ключ привилег — слова слова разные тут',
        remediationPlan: 'ключ sudoers chmod удален ротац парол suid — без реального плана'
      };

      const result = evaluateIncidentReport(stackedSubmission, rubric);
      expect(result.status).toBe('REJECTED');
      expect(result.percentage).toBeLessThan(75);
      expect(result.sectionFeedback.executiveSummary).toBeDefined();
      expect(result.sectionFeedback.rootCauseAnalysis).toBeDefined();
      expect(result.sectionFeedback.remediationPlan).toBeDefined();
      expect(result.zeroComment).toContain('Этот отчет в SOC даже стажер не примет');
    });

    it('should APPROVE honest short report for boss_fight_0 (Example 2)', () => {
      const honestShortSubmission: ReportSubmission = {
        caseId: 'boss_fight_0',
        executiveSummary: 'Сервер был скомпрометирован, доступ получен через ssh.',
        timelineIoCs: '198.51.100.23 developer /usr/local/bin/backup_agent',
        rootCauseAnalysis: 'Слабый ssh ключ и sudo find (suid).',
        remediationPlan: 'Ротация ключей и chmod -s, удаление backup_agent.'
      };

      const result = evaluateIncidentReport(honestShortSubmission, rubric);
      expect(result.status).toBe('APPROVED');
      expect(result.percentage).toBeGreaterThanOrEqual(75);
      expect(result.sectionFeedback.executiveSummary).toBeUndefined();
      expect(result.sectionFeedback.rootCauseAnalysis).toBeUndefined();
      expect(result.sectionFeedback.remediationPlan).toBeUndefined();
      expect(result.zeroComment).toContain('Отчет принят');
    });

    it('should extract MAC addresses correctly in extractCandidateTokens', () => {
      const text = 'Host 192.168.1.100 is at 00:0c:29:ab:cd:ef, alternate MAC 11-22-33-AA-BB-CC detected.';
      const tokens = extractCandidateTokens(text);
      expect(tokens).toContain('00:0c:29:ab:cd:ef');
      expect(tokens).toContain('11-22-33-aa-bb-cc');
      expect(tokens).toContain('11:22:33:aa:bb:cc');
      expect(tokens).toContain('192.168.1.100');
    });

    it('should APPROVE valid forensic report for boss_fight_1 (PCAP & ARP Spoofing) with hyphenated MAC', () => {
      const rubric1 = REPORT_RUBRICS['boss_fight_1'];
      expect(rubric1).toBeDefined();

      const validSubmission: ReportSubmission = {
        caseId: 'boss_fight_1',
        executiveSummary: 'Зафиксирована атака на сетевой трафик и несанкционированный перехват учетных записей через pcap дамп.',
        timelineIoCs: 'Узел 192.168.1.100 подвергся подмене ARP. Зафиксирован поддельный MAC 00-0C-29-AB-CD-EF и утечка пароля admin.',
        rootCauseAnalysis: 'Атака ARP spoofing и poison трафика позволила перехватить незашифрованные учетные данные HTTP без TLS.',
        remediationPlan: '1. Настройка Dynamic ARP Inspection (DAI) и DHCP snooping. 2. Перевод веб-сервисов на HTTPS/TLS сертификаты.'
      };

      const result = evaluateIncidentReport(validSubmission, rubric1);
      expect(result.status).toBe('APPROVED');
      expect(result.percentage).toBeGreaterThanOrEqual(75);
      expect(result.zeroComment).toContain('Отчет принят');
    });

    it('should APPROVE valid forensic report for boss_fight_1 (PCAP & ARP Spoofing)', () => {
      const rubric1 = REPORT_RUBRICS['boss_fight_1'];
      expect(rubric1).toBeDefined();

      const validSubmission: ReportSubmission = {
        caseId: 'boss_fight_1',
        executiveSummary: 'Зафиксирована атака на сетевой трафик и несанкционированный перехват учетных записей через pcap дамп.',
        timelineIoCs: 'Узел 192.168.1.100 подвергся подмене ARP. Зафиксирован поддельный MAC 00:0c:29:ab:cd:ef и утечка пароля admin.',
        rootCauseAnalysis: 'Атака ARP spoofing и poison трафика позволила перехватить незашифрованные учетные данные HTTP без TLS.',
        remediationPlan: '1. Настройка Dynamic ARP Inspection (DAI) и DHCP snooping. 2. Перевод веб-сервисов на HTTPS/TLS сертификаты.'
      };

      const result = evaluateIncidentReport(validSubmission, rubric1);
      expect(result.status).toBe('APPROVED');
      expect(result.percentage).toBeGreaterThanOrEqual(75);
      expect(result.zeroComment).toContain('Отчет принят');
    });

    it('should APPROVE valid forensic report for boss_fight_2 (Pass-the-Hash & Mimikatz)', () => {
      const rubric2 = REPORT_RUBRICS['boss_fight_2'];
      expect(rubric2).toBeDefined();

      const validSubmission: ReportSubmission = {
        caseId: 'boss_fight_2',
        executiveSummary: 'Обнаружено горизонтальное вторжение в домен и компрометация учетных записей через атаку pass-the-hash.',
        timelineIoCs: 'Атакующий хост 10.10.14.5 загрузил утилиту mimikatz и произвел дамп памяти процесса lsass.exe.',
        rootCauseAnalysis: 'Вредоносный PowerShell IEX скрипт выполнил дамп хэшей паролей из lsass и провел атаку pass-the-hash.',
        remediationPlan: '1. Включение Credential Guard и LSA Protection. 2. Ограничение скриптов PowerShell и внедрение LAPS.'
      };

      const result = evaluateIncidentReport(validSubmission, rubric2);
      expect(result.status).toBe('APPROVED');
      expect(result.percentage).toBeGreaterThanOrEqual(75);
      expect(result.zeroComment).toContain('Отчет принят');
    });

    it('should APPROVE valid forensic report for boss_fight_2 with mimikatz.exe', () => {
      const rubric2 = REPORT_RUBRICS['boss_fight_2'];
      const validSubmission: ReportSubmission = {
        caseId: 'boss_fight_2',
        executiveSummary: 'Обнаружено горизонтальное вторжение в домен и компрометация учетных записей через атаку pass-the-hash.',
        timelineIoCs: 'Атакующий хост 10.10.14.5 загрузил утилиту mimikatz.exe и произвел дамп памяти процесса lsass.',
        rootCauseAnalysis: 'Вредоносный PowerShell IEX скрипт выполнил дамп хэшей паролей из lsass и провел атаку pass-the-hash.',
        remediationPlan: '1. Включение Credential Guard и LSA Protection. 2. Ограничение скриптов PowerShell и внедрение LAPS.'
      };

      const result = evaluateIncidentReport(validSubmission, rubric2);
      expect(result.status).toBe('APPROVED');
      expect(result.percentage).toBeGreaterThanOrEqual(75);
      expect(result.zeroComment).toContain('Отчет принят');
    });

    it('should handle case_linux_suid_cron: APPROVE honest report and REJECT keyword stacking', () => {
      const cronRubric = REPORT_RUBRICS['case_linux_suid_cron'];

      const honestCronSubmission: ReportSubmission = {
        caseId: 'case_linux_suid_cron',
        executiveSummary: 'Сервер базы данных скомпрометирован через несанкционированный доступ к репликации.',
        timelineIoCs: '185.220.101.5 backup_svc /usr/local/bin/net_diagnostic /tmp/.hidden_daemon/syncer.sh',
        rootCauseAnalysis: 'Утечка пароля учетной записи backup_svc позволила получить root через suid и закрепиться в cron.',
        remediationPlan: 'Смена паролей, удаление syncer.sh из cron, снятие suid через chmod и сетевая блокировка на файрволе.'
      };

      const approvedResult = evaluateIncidentReport(honestCronSubmission, cronRubric);
      expect(approvedResult.status).toBe('APPROVED');
      expect(approvedResult.percentage).toBeGreaterThanOrEqual(75);
      expect(approvedResult.zeroComment).toContain('Отчет принят');

      const stackedCronSubmission: ReportSubmission = {
        caseId: 'case_linux_suid_cron',
        executiveSummary: 'баз реплик компромет нагрузк сервер проникновен доступ cron',
        timelineIoCs: '185.220.101.5 backup_svc /usr/local/bin/net_diagnostic',
        rootCauseAnalysis: 'парол cron suid su root привилег бэкдор',
        remediationPlan: 'парол cron chmod удален сегмент файрвол блокиров'
      };

      const rejectedResult = evaluateIncidentReport(stackedCronSubmission, cronRubric);
      expect(rejectedResult.status).toBe('REJECTED');
      expect(rejectedResult.percentage).toBeLessThan(75);
      expect(rejectedResult.sectionFeedback.executiveSummary).toBeDefined();
      expect(rejectedResult.sectionFeedback.rootCauseAnalysis).toBeDefined();
      expect(rejectedResult.sectionFeedback.remediationPlan).toBeDefined();
    });

    it('should enforce specific coherence rules and thresholds (validateSectionCoherence)', () => {
      const roots = ['сервер', 'компромет', 'доступ', 'взлом'];

      // Rule 2: Sentence with rubric roots having < 3 words must fail
      const tooShortSentence = validateSectionCoherence('Сервер взломан.', roots);
      expect(tooShortSentence.isValid).toBe(false);
      expect(tooShortSentence.reason).toContain('не менее 3 слов');

      // Rule 3: Single sentence with rubric roots < 5 words must fail
      const fourWordSentence = validateSectionCoherence('Сервер был успешно взломан.', roots);
      expect(fourWordSentence.isValid).toBe(false);
      expect(fourWordSentence.reason).toContain('не менее чем в 2 разных предложениях');

      // Rule 3: Rubric terms in 2 different sentences >= 3 words each must pass
      const twoValidSentences = validateSectionCoherence('Сервер был атакован. Доступ получен злоумышленником.', roots);
      expect(twoValidSentences.isValid).toBe(true);

      // Rule 4: More than 3 rubric roots in a row without connecting words must fail
      const fourConsecutive = validateSectionCoherence('Мы зафиксировали сервер компромет доступ взлом вчера ночью.', roots);
      expect(fourConsecutive.isValid).toBe(false);
      expect(fourConsecutive.reason).toContain('Keyword Stacking');

      // Rule 4: Exactly 3 rubric roots in a row is allowed
      const threeConsecutive = validateSectionCoherence('Специалисты обнаружили сервер доступ взлом во время дежурства.', roots);
      expect(threeConsecutive.isValid).toBe(true);

      // Rule 5: Rubric word ratio > 50% for >= 10 words text must fail
      // 6 rubric words out of 10 words = 60% > 50%
      const highDensityLong = validateSectionCoherence('Сервер взлом был скомпрометирован через доступ и взлом сервера сегодня.', roots);
      expect(highDensityLong.isValid).toBe(false);
      expect(highDensityLong.reason).toContain('Слишком высокая доля терминов рубрики');

      // Rule 5: Rubric word ratio <= 75% for < 10 words text with 2-sentence/5-word structure passes
      // 3 rubric words out of 7 words = 42.8% <= 75%
      const validCompact = validateSectionCoherence('Сервер был скомпрометирован, доступ получен через ssh.', roots);
      expect(validCompact.isValid).toBe(true);
    });

    it('should correctly handle IP addresses, numbered lists and abbreviations without breaking sentence coherence', () => {
      const roots = ['сервер', 'компромет', 'доступ', 'взлом', 'ключ', 'sudoers', 'удален'];

      // Sentence with IPv4 address must remain a coherent single sentence (>= 5 words)
      const ipSentence = validateSectionCoherence('Сервер 198.51.100.23 был скомпрометирован злоумышленником через ssh.', roots);
      expect(ipSentence.isValid).toBe(true);

      // Numbered list items with dots must not be fragmented into 1-word non-coherent pieces
      const numberedList = validateSectionCoherence('1. Ротация всех ключей SSH. 2. Очистить sudoers. 3. Удалить backup_agent.', roots);
      expect(numberedList.isValid).toBe(true);

      // Common Russian abbreviation "т.к." / "т.е." must not split a coherent sentence into invalid fragments
      const abbrevSentence = validateSectionCoherence('Сервер был скомпрометирован, т.к. доступ был открыт через ssh.', roots);
      expect(abbrevSentence.isValid).toBe(true);
    });

    it('should handle case_windows_registry_persistence: APPROVE honest report and REJECT keyword stacking', () => {
      const winRubric = REPORT_RUBRICS['case_windows_registry_persistence'];

      const honestWinSubmission: ReportSubmission = {
        caseId: 'case_windows_registry_persistence',
        executiveSummary: 'Зафиксирована целевая фишинговая атака с вредоносным макросом и созданием скрытой службы Windows.',
        timelineIoCs: 'WindowsDefenderUpdateAgent_Helper C:\\Users\\Public\\updater_helper.exe Event ID 7045',
        rootCauseAnalysis: 'Пользователь открыл документ Excel с макросом, запустившим PowerShell для закрепления в реестре Run и регистрации службы.',
        remediationPlan: 'Остановка и удаление службы, удаление файла updater_helper.exe, очистка реестра Run и блокировка макросов через GPO.'
      };

      const approvedResult = evaluateIncidentReport(honestWinSubmission, winRubric);
      expect(approvedResult.status).toBe('APPROVED');
      expect(approvedResult.percentage).toBeGreaterThanOrEqual(75);
      expect(approvedResult.zeroComment).toContain('Отчет принят');

      const stackedWinSubmission: ReportSubmission = {
        caseId: 'case_windows_registry_persistence',
        executiveSummary: 'фишинг макрос служб реестр windows алер service phish',
        timelineIoCs: 'WindowsDefenderUpdateAgent_Helper 7045 updater_helper.exe',
        rootCauseAnalysis: 'макрос excel фишинг реестр run powershell служб',
        remediationPlan: 'отключ удален gpo реестр edr макрос служб политик'
      };

      const rejectedResult = evaluateIncidentReport(stackedWinSubmission, winRubric);
      expect(rejectedResult.status).toBe('REJECTED');
      expect(rejectedResult.percentage).toBeLessThan(75);
      expect(rejectedResult.sectionFeedback.executiveSummary).toBeDefined();
      expect(rejectedResult.sectionFeedback.rootCauseAnalysis).toBeDefined();
      expect(rejectedResult.sectionFeedback.remediationPlan).toBeDefined();
    });

    it('should cap score and percentage at 70 when coherence violation occurs, even if other sections scored maximum', () => {
      // 25 (exec) + 30 (timeline) + 25 (rootCause) = 80 points, but remediation has coherence violation
      const partialCoherenceSubmission: ReportSubmission = {
        caseId: 'boss_fight_0',
        executiveSummary: 'Зафиксирована критическая компрометация производственного хоста Linux с несанкционированным доступом.',
        timelineIoCs: 'В 03:41 зафиксирован вход по SSH с IP 198.51.100.23 под учетной записью developer. Внедрен SUID бинарник /usr/local/bin/backup_agent.',
        rootCauseAnalysis: 'Злоумышленник использовал скомпрометированный SSH ключ developer и выполнил sudo find GTFOBins для повышения привилегий до root.',
        remediationPlan: 'ключ sudoers chmod удален ротац парол suid — слова слова разные тут' // Coherence violation
      };

      const result = evaluateIncidentReport(partialCoherenceSubmission, rubric);
      expect(result.status).toBe('REJECTED');
      expect(result.percentage).toBeLessThanOrEqual(70);
      expect(result.score).toBeLessThanOrEqual(70);
      expect(result.sectionFeedback.remediationPlan).toContain('Keyword Stacking');
    });

    it('should handle empty or nullish submission fields gracefully without throwing errors', () => {
      // @ts-expect-error testing runtime robustness against undefined fields
      const emptySubmission: ReportSubmission = {
        caseId: 'boss_fight_0'
      };

      expect(() => evaluateIncidentReport(emptySubmission, rubric)).not.toThrow();
      const res = evaluateIncidentReport(emptySubmission, rubric);
      expect(res.status).toBe('REJECTED');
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
      expect(exported.telegramUrl).toContain('https://t.me/cyber_zerobot/cyberzeroDeck?startapp=c_');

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
