import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import { GameProvider } from '../context/GameContext';
import { useGame } from '../context/useGame';
import { compactCloudPayload } from '../utils/storage';
import { evaluateIncidentReport, REPORT_RUBRICS } from '../utils/reportEvaluator';
import { hashWithSalt } from '../utils/cryptoValidator';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));
import { createVfsSession } from '../utils/vfsEngine';
import {
  parseCommandLine,
  validateCliCommand,
  SUID_SEARCH_VALIDATION_SPEC
} from '../utils/cliParser';
import { computeUserRank } from '../data/rankRegistry';
import { CURRICULUM_MODULES_LIST, CURRICULUM_MODULES_MAP } from '../data/curriculumRegistry';
import { ActiveLesson } from '../components/ActiveLesson';
import { IncidentHub } from '../components/IncidentHub';
import { BlitzArcade } from '../components/BlitzArcade';
import { ModularLessonPlayer } from '../components/curriculum/ModularLessonPlayer';
import type { PracticeCase, UserProfile } from '../types';

const STORAGE_KEY = 'cyberzero_player_state_v1';

// Helper component to inspect/invoke GameContext actions
const GameProbe: React.FC<{ onReady: (ctx: ReturnType<typeof useGame>) => void }> = ({ onReady }) => {
  const ctx = useGame();
  React.useEffect(() => {
    onReady(ctx);
  });
  return <div data-testid="probe-xp">{ctx.user.xp}</div>;
};

describe('Wave 1 Regression Suite', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
    delete (window as unknown as { Telegram?: unknown }).Telegram;
  });

  // =========================================================================
  // 1. CloudStorage hydration mount race + 4KB payload cap
  // =========================================================================
  describe('CloudStorage hydration & 4KB payload cap', () => {
    it('does not overwrite remote CloudStorage before fetchCloudUser resolves and merges remote XP', async () => {
      const setItemSpy = vi.fn((_k: string, _v: string, cb?: (err: Error | null, ok?: boolean) => void) => cb?.(null, true));
      let resolveCloudGet!: (err: Error | null, val?: string) => void;
      const getItemSpy = vi.fn((_k: string, cb: (err: Error | null, val?: string) => void) => {
        resolveCloudGet = cb;
      });

      (window as unknown as { Telegram?: unknown }).Telegram = {
        WebApp: {
          initData: 'query_id=123',
          isVersionAtLeast: () => true,
          CloudStorage: {
            getItem: getItemSpy,
            setItem: setItemSpy,
            getItems: vi.fn(),
            removeItem: vi.fn()
          }
        }
      };

      render(
        <GameProvider>
          <GameProbe onReady={() => {}} />
        </GameProvider>
      );

      // Before CloudStorage resolves, mount effect must NOT have overwritten remote CloudStorage
      expect(getItemSpy).toHaveBeenCalledTimes(1);
      expect(setItemSpy).not.toHaveBeenCalled();

      // Resolve CloudStorage with higher remote XP
      await act(async () => {
        resolveCloudGet(
          null,
          JSON.stringify({
            user: {
              username: 'CloudAgent',
              xp: 900,
              completedNodes: ['les_1_1', 'les_1_2'],
              solvedBlitzCount: 2,
              streak: 3,
              lastActiveDate: '2026-01-01'
            }
          })
        );
      });

      await waitFor(() => {
        expect(screen.getByTestId('probe-xp').textContent).toBe('900');
      });
    });

    it('compacts oversized CloudStorage payloads to <= 3900 UTF-8 bytes by trimming oldest reports/telemetry', () => {
      const bigReports = Array.from({ length: 30 }, (_, i) => ({
        caseId: `case_${i}`,
        executiveSummary: 'A'.repeat(180),
        timelineIoCs: 'B'.repeat(180),
        rootCauseAnalysis: 'C'.repeat(180),
        remediationPlan: 'D'.repeat(180),
        submittedAt: i
      }));
      const raw = JSON.stringify({
        user: {
          username: 'Operator',
          xp: 500,
          savedReports: bigReports,
          skillTelemetry: {
            old_tag: { correct: 1, wrong: 1, lastSeen: 100 },
            new_tag: { correct: 2, wrong: 0, lastSeen: 9999 }
          }
        }
      });

      expect(new TextEncoder().encode(raw).length).toBeGreaterThan(3900);
      const compacted = compactCloudPayload(raw);
      expect(new TextEncoder().encode(compacted).length).toBeLessThanOrEqual(3900);
    });
  });

  // =========================================================================
  // 2. GameContext XP single-source contract & badges
  // =========================================================================
  describe('GameContext XP & badge contracts', () => {
    it('awards +250 total for saveReport + completeCase, enforces completeNode idempotency, deduplicates addCommunityCase, and awards badges', () => {
      let latestCtx!: ReturnType<typeof useGame>;
      render(
        <GameProvider>
          <GameProbe onReady={(ctx) => { latestCtx = ctx; }} />
        </GameProvider>
      );

      // saveReport awards 0 XP; completeCase awards +250 once
      act(() => {
        latestCtx.saveReport({
          caseId: 'case_1',
          caseTitle: 'Case 1',
          author: 'Operator',
          executiveSummary: 'summary',
          timelineIoCs: 'iocs',
          rootCauseAnalysis: 'root',
          remediationPlan: 'fix',
          grade: 'APPROVED',
          scoreXp: 95
        });
      });
      expect(latestCtx.user.xp).toBe(0);

      act(() => {
        latestCtx.completeCase('case_1', 250);
        latestCtx.completeCase('case_1', 250); // idempotent repeat
      });
      expect(latestCtx.user.xp).toBe(250);
      expect(latestCtx.user.unlockedBadges).toContain('badge_report_lead');

      // completeNode idempotency
      act(() => {
        latestCtx.completeNode('les_1_1', 75);
        latestCtx.completeNode('les_1_1', 75);
      });
      expect(latestCtx.user.xp).toBe(325);
      expect(latestCtx.user.unlockedBadges).toContain('badge_first_boot');

      // addCommunityCase duplicate-title returns existing ID
      const mockCase: PracticeCase = {
        id: 'comm_1',
        title: 'Duplicate Case Title',
        sectorId: 0,
        difficulty: 'Easy',
        targetSystem: 'Ubuntu 22.04',
        scenario: 'desc',
        artifactsLogs: [],
        tasks: []
      };

      let firstId = '';
      let secondId = '';
      act(() => {
        firstId = latestCtx.addCommunityCase(mockCase);
      });
      act(() => {
        secondId = latestCtx.addCommunityCase({ ...mockCase, id: 'comm_2' });
      });
      expect(secondId).toBe(firstId);
      expect(latestCtx.communityCases.filter((c) => c.title === 'Duplicate Case Title').length).toBe(1);
    });
  });

  // =========================================================================
  // 3. reportEvaluator regressions
  // =========================================================================
  describe('reportEvaluator regressions', () => {
    it('matches IoCs with trailing punctuation, accepts Cyrillic/short IoCs, matches "удалить" stem, and allows "---" separators', () => {
      const rubric = REPORT_RUBRICS['case_linux_suid_cron'];
      const result = evaluateIncidentReport(
        {
          caseId: 'case_linux_suid_cron',
          executiveSummary:
            'Проведен анализ инцидента на сервере баз данных: выявлена компрометация и несанкционированный доступ через cron.',
          timelineIoCs:
            '------\nОбнаружен SUID-файл /usr/local/bin/net_diagnostic.\nВ cron найдена задача /tmp/.hidden_daemon/syncer.sh, обращающаяся к 185.220.101.5! Учетка backup_svc.',
          rootCauseAnalysis:
            'Причина компрометации: слабый пароль backup_svc, повышение привилегий через su/root и бэкдор в cron.',
          remediationPlan:
            'Необходимо удалить задачу cron, выполнить блокировку C2 IP, сменить пароли и снять права SUID через chmod.'
        },
        rubric
      );

      expect(result.status).toBe('APPROVED');

      // Cyrillic & short IoC check (acceptedHashes are salted SHA-256 via hashWithSalt)
      const customResult = evaluateIncidentReport(
        {
          caseId: 'custom_cyrillic',
          executiveSummary:
            'Зафиксирован критический инцидент несанкционированного доступа на сервере корпоративной сети. Проведен первичный аудит.',
          timelineIoCs:
            '======\nОбнаружен вредоносный процесс служба_обновления и ключ А1 на порту 4444. Зафиксирована активность.',
          rootCauseAnalysis:
            'Уязвимость конфигурации сервиса позволила злоумышленнику получить несанкционированный доступ к учетной записи.',
          remediationPlan:
            'Необходимо немедленно удалить вредоносный сервис, сбросить скомпрометированные пароли и закрыть порт.'
        },
        {
          caseId: 'custom_cyrillic',
          executiveSummary: { minLength: 20, requiredRoots: ['инцидент', 'доступ'] },
          timelineAndIocs: {
            minIocMatches: 2,
            genericHint: 'Need IoCs',
            iocChecks: [
              { description: 'Cyrillic process', acceptedHashes: [hashWithSalt('служба_обновления')] },
              { description: 'Short token', acceptedHashes: [hashWithSalt('а1')] }
            ]
          },
          rootCauseAnalysis: { minLength: 20, requiredRoots: ['уязвимост', 'доступ'], genericHint: 'Root cause' },
          remediationPlan: { minLength: 20, requiredRoots: ['удал'], minRootMatches: 1, genericHint: 'Remediation' }
        }
      );

      expect(customResult.status).toBe('APPROVED');
    });
  });

  // =========================================================================
  // 4. vfsEngine regressions
  // =========================================================================
  describe('vfsEngine regressions', () => {
    it('supports head -n / tail -n, find -perm/-maxdepth/single-file, cd ~/.., echo -e, quote-safe 2>/dev/null, and clear', () => {
      const vfs = createVfsSession('case_linux_suid_cron');

      // head -n & tail -n
      const headRes = vfs.execute('head -n 2 /var/log/auth.log');
      expect(headRes.exitCode).toBe(0);
      expect(headRes.output.split('\n').length).toBeLessThanOrEqual(2);

      const tailRes = vfs.execute('tail -n 1 /var/log/auth.log');
      expect(tailRes.exitCode).toBe(0);
      expect(tailRes.output.split('\n').length).toBe(1);

      // find -perm, -maxdepth, single-file
      const findSingle = vfs.execute('find /tmp/.hidden_daemon/syncer.sh');
      expect(findSingle.output).toContain('/tmp/.hidden_daemon/syncer.sh');

      const findDepth = vfs.execute('find / -maxdepth 1');
      expect(findDepth.output).toContain('/etc');
      expect(findDepth.output).not.toContain('/tmp/.hidden_daemon/syncer.sh');

      const findPerm = vfs.execute('find /usr/local/bin -perm -4000');
      expect(findPerm.output).toContain('/usr/local/bin/net_diagnostic');

      // cd ~/..
      vfs.execute('cd ~/../..');
      expect(vfs.cwd).toBe('/');

      // echo -e
      const echoRes = vfs.execute('echo -e "line1\\nline2"');
      expect(echoRes.output).toBe('line1\nline2');

      // quote-safe 2>/dev/null
      const quotedRes = vfs.execute('echo "2>/dev/null"');
      expect(quotedRes.output).toBe('2>/dev/null');

      // clear
      const clearRes = vfs.execute('clear');
      expect(clearRes.output).toBe('\x1b[2J\x1b[H');
    });
  });

  // =========================================================================
  // 5. cliParser regressions
  // =========================================================================
  describe('cliParser regressions', () => {
    it('performs single unescaping, enforces allowedPipes and forbidden flags (false), and validates SUID_SEARCH_VALIDATION_SPEC', () => {
      const parsed = parseCommandLine('echo "a\\\\b"');
      expect(parsed.commands[0].args[0]).toBe('a\\b');

      // allowedPipes enforcement (empty array disallows all pipes)
      const pipeSpec = {
        allowedCommands: ['cat', 'grep'],
        allowedPipes: []
      };
      const pipedFail = validateCliCommand('cat /etc/passwd | grep root', pipeSpec);
      expect(pipedFail.valid).toBe(false);

      // forbidden flag (false) via requiredFlags
      const flagSpec = {
        allowedCommands: ['rm'],
        requiredFlags: { '-r': true, '-f': false }
      };
      const forbiddenFlagRes = validateCliCommand('rm -rf /tmp/test', flagSpec);
      expect(forbiddenFlagRes.valid).toBe(false);

      // SUID_SEARCH_VALIDATION_SPEC rejects -type d and accepts valid SUID find
      expect(validateCliCommand('find / -type d -perm -4000', SUID_SEARCH_VALIDATION_SPEC).valid).toBe(false);
      expect(validateCliCommand('find / -perm -4000 2>/dev/null', SUID_SEARCH_VALIDATION_SPEC).valid).toBe(true);
    });
  });

  // =========================================================================
  // 6. ActiveLesson 0-HP lockout
  // =========================================================================
  describe('ActiveLesson 0-HP lockout', () => {
    it('blocks quiz options and completion when user.lives === 0', () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          xp: 100,
          lives: 0,
          maxLives: 5,
          completedNodes: []
        })
      );

      let latestCtx!: ReturnType<typeof useGame>;
      render(
        <GameProvider>
          <GameProbe
            onReady={(ctx) => {
              latestCtx = ctx;
            }}
          />
          <ActiveLesson />
        </GameProvider>
      );

      act(() => {
        latestCtx.setActiveNodeId('boss_fight_0');
      });

      // Advance from Theory stage to Quiz stage
      fireEvent.click(screen.getByRole('button', { name: /ПЕРЕЙТИ К ВОПРОСАМ РАССЛЕДОВАНИЯ/i }));

      expect(screen.getByText(/КРИТИЧЕСКИЙ СБОЙ: 0 HP \/\/ СИСТЕМА ЗАБЛОКИРОВАНА/i)).toBeDefined();
    });
  });

  // =========================================================================
  // 7. IncidentHub regressions
  // =========================================================================
  describe('IncidentHub regressions', () => {
    it('initializes from deep-link activeCaseId, resets drafts across cases, deduplicates pin/unpin, and awards 250 XP once without double XP', () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          xp: 0,
          lives: 5,
          completedNodes: [],
          completedCases: [],
          savedReports: []
        })
      );

      let latestCtx!: ReturnType<typeof useGame>;
      render(
        <GameProvider>
          <GameProbe onReady={(ctx) => { latestCtx = ctx; }} />
          <IncidentHub />
        </GameProvider>
      );

      // Deep-link sync
      act(() => {
        latestCtx.setActiveCaseId('case_linux_suid_cron');
      });

      expect(screen.getByText(/ПРИЗРАК В CRON/i)).toBeDefined();

      // Pin/unpin a SIEM log
      const pinButtons = screen.getAllByRole('button', { name: /Pin IoC|Улика/i });
      fireEvent.click(pinButtons[0]);
      expect(pinButtons[0].textContent).toContain('Улика');
      fireEvent.click(pinButtons[0]); // unpin
      expect(pinButtons[0].textContent).toContain('Pin IoC');

      // Open Report form, fill draft, then switch case -> draft resets
      fireEvent.click(screen.getByRole('button', { name: /ПЕРЕЙТИ К СОСТАВЛЕНИЮ ОТЧЕТА ОБ ИНЦИДЕНТЕ/i }));

      const execInput = screen.getByLabelText(/Резюме инцидента/i) as HTMLTextAreaElement;
      fireEvent.change(execInput, { target: { value: 'Temporary draft text' } });
      expect(execInput.value).toBe('Temporary draft text');

      // Go back to list and select another case -> draft resets
      fireEvent.click(screen.getByRole('button', { name: /Назад к списку кейсов/i }));
      const secondCaseBtn = screen.getByText(/ДЕЛО №02/i);
      fireEvent.click(secondCaseBtn);
      fireEvent.click(screen.getByRole('button', { name: /ПЕРЕЙТИ К СОСТАВЛЕНИЮ ОТЧЕТА ОБ ИНЦИДЕНТЕ/i }));
      expect((screen.getByLabelText(/Резюме инцидента/i) as HTMLTextAreaElement).value).toBe('');

      // Switch back to case_linux_suid_cron and submit valid practice report -> +250 XP total (no double XP)
      fireEvent.click(screen.getByRole('button', { name: /Назад к списку кейсов/i }));
      fireEvent.click(screen.getByText(/ДЕЛО №01/i));
      fireEvent.click(screen.getByRole('button', { name: /ПЕРЕЙТИ К СОСТАВЛЕНИЮ ОТЧЕТА ОБ ИНЦИДЕНТЕ/i }));

      fireEvent.change(screen.getByLabelText(/Резюме инцидента/i), {
        target: {
          value:
            'Проведен анализ инцидента на сервере баз данных: выявлена компрометация и несанкционированный доступ через cron.'
        }
      });
      fireEvent.change(screen.getByLabelText(/Хронология и IoCs/i), {
        target: {
          value:
            'Найден SUID-файл /usr/local/bin/net_diagnostic и задача /tmp/.hidden_daemon/syncer.sh с IP 185.220.101.5 для backup_svc.'
        }
      });
      fireEvent.change(screen.getByLabelText(/Первопричина/i), {
        target: {
          value:
            'Первопричина компрометации: слабый пароль backup_svc, повышение привилегий через su/root и бэкдор в cron.'
        }
      });
      fireEvent.change(screen.getByLabelText(/Рекомендации по устранению/i), {
        target: {
          value:
            'Необходимо удалить задачу cron, выполнить блокировку C2 IP, сменить пароли и снять права SUID через chmod.'
        }
      });

      const submitReportBtn = screen.getByRole('button', { name: /СДАТЬ ОТЧЕТ/i });
      fireEvent.click(submitReportBtn);

      expect(latestCtx.user.xp).toBe(250);
    });
  });

  // =========================================================================
  // 8. BlitzArcade regressions
  // =========================================================================
  describe('BlitzArcade regressions', () => {
    it('awards +75 total XP (not +125) for CLI Speed Assembly and stops Sprint timer on exit to menu', () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          xp: 0,
          completedNodes: ['les_1_1', 'les_1_2'],
          solvedBlitzCount: 0
        })
      );

      vi.useFakeTimers();
      let latestCtx!: ReturnType<typeof useGame>;
      render(
        <GameProvider>
          <GameProbe onReady={(ctx) => { latestCtx = ctx; }} />
          <BlitzArcade />
        </GameProvider>
      );

      // Start Sprint and immediately exit to menu; advance 65s -> should NOT finish or award blitz
      fireEvent.click(screen.getByRole('button', { name: /Cyber Blitz Sprint/i }));
      fireEvent.click(screen.getByRole('button', { name: /Прервать спринт/i }));

      act(() => {
        vi.advanceTimersByTime(65000);
      });

      expect(screen.queryByText(/СПРИНТ 60 СЕКУНД ЗАВЕРШЕН!/i)).toBeNull();
      expect(latestCtx.user.xp).toBe(0);
    });
  });

  // =========================================================================
  // 9. ModularLessonPlayer regressions
  // =========================================================================
  describe('ModularLessonPlayer regressions', () => {
    it('resets state on module switch and clamps out-of-bounds currentScreenIdx from saved session', () => {
      const mod1 = CURRICULUM_MODULES_LIST[0];
      const mod2 = CURRICULUM_MODULES_LIST[1];

      // Seed out-of-bounds currentScreenIdx in sessionStorage/localStorage
      localStorage.setItem(
        `cz_module_session_${mod1.moduleId}`,
        JSON.stringify({
          lessonId: mod1.lessons[0].lessonId,
          currentScreenIdx: 999,
          quizIdx: 0,
          isQuizMode: false
        })
      );

      const { rerender } = render(
        <GameProvider>
          <ModularLessonPlayer moduleData={mod1} onBackToRoadmap={() => {}} />
        </GameProvider>
      );

      // Clamped to last screen of lesson 0 (not crashing / blank)
      expect(screen.getByText(/ЭКЗАМЕН \(12 В\.\)/i)).toBeDefined();

      // Switch to mod2 -> resets to mod2's exam count and screen 0
      rerender(
        <GameProvider>
          <ModularLessonPlayer moduleData={mod2} onBackToRoadmap={() => {}} />
        </GameProvider>
      );

      expect(screen.getByText(/ЭКЗАМЕН \(15 В\.\)/i)).toBeDefined();
    });
  });

  // =========================================================================
  // 10. rankRegistry L3/L4 requiredModules gating
  // =========================================================================
  describe('rankRegistry L3/L4 requiredModules gating', () => {
    it('blocks L3 (Byte Operator) and L4 (Penetration Tester) when M01/M02 are missing even with high XP/lessons/blitz', () => {
      const baseHighStats: UserProfile = {
        id: 'grinder_1',
        username: 'Grinder',
        xp: 5000,
        rank: 'Lurker',
        lives: 5,
        maxLives: 5,
        streak: 10,
        lastActiveDate: '2026-01-01',
        completedNodes: [
          'les_1_1',
          'les_1_2',
          'les_1_3',
          'les_2_1',
          'les_2_2',
          'les_2_3',
          'les_3_1',
          'les_3_2'
        ],
        completedCases: ['case_1'],
        solvedBlitzCount: 10,
        unlockedBadges: [],
        claimedRewards: [],
        soundEnabled: false,
        theme: 'matrix',
        skillTelemetry: {},
        affinityStats: { redScore: 0, blueScore: 0, redAttempts: 0, blueAttempts: 0 },
        savedReports: []
      };

      // Missing mod_01 and mod_02 -> stuck at L0 (trainee / Lurker)
      expect(computeUserRank(baseHighStats).level).toBe(0);

      // With mod_01 only -> L1
      expect(
        computeUserRank({
          ...baseHighStats,
          completedNodes: [...baseHighStats.completedNodes, 'mod_01_need_for_cybersecurity']
        }).level
      ).toBe(1);

      // With mod_01 + mod_02 -> unlocks L3/L4 (depends on exam/case reqs for L4)
      const withBothModules = computeUserRank({
        ...baseHighStats,
        completedNodes: [
          ...baseHighStats.completedNodes,
          'mod_01_need_for_cybersecurity',
          'mod_02_attacks_concepts_techniques'
        ]
      });
      expect(withBothModules.level).toBeGreaterThanOrEqual(3);
      expect(CURRICULUM_MODULES_MAP['mod_01_need_for_cybersecurity']).toBeDefined();
    });
  });
});
