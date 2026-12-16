import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MODULE_11_DATA } from '../data/module11Data';
import { MODULE_12_DATA } from '../data/module12Data';
import { MODULE_13_DATA } from '../data/module13Data';
import { MODULE_14_DATA } from '../data/module14Data';
import { MODULE_15_DATA } from '../data/module15Data';
import {
  SECTOR_0_MODULES_LIST,
  SECTOR_1_MODULES_LIST,
  SECTOR_2_MODULES_LIST,
  CURRICULUM_MODULES_LIST,
  resolveModuleByNodeId,
  getNextIncompleteCurriculumAction
} from '../data/curriculumRegistry';
import { SECTORS_DATA } from '../data/roadmapData';
import {
  SECTOR_02_BLITZ_COMMANDS,
  SECTOR_02_BLITZ_TRIVIA
} from '../data/blitzData';
import { MediaSimCard } from '../components/curriculum/MediaSimCard';
import { RoadmapView } from '../components/RoadmapView';
import { BlitzArcade } from '../components/BlitzArcade';
import { Dashboard } from '../components/Dashboard';
import { GameProvider } from '../context/GameContext';
import { useGame } from '../context/useGame';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('Sector 2 Curriculum & Hacking Tools / DFIR Integration (sector02Curriculum)', () => {
  const STORAGE_KEY = 'cyberzero_player_state_v1';

  beforeEach(() => {
    localStorage.clear();
    delete (window as unknown as { Telegram?: unknown }).Telegram;
    vi.clearAllMocks();
  });

  afterEach(() => {
    localStorage.clear();
    delete (window as unknown as { Telegram?: unknown }).Telegram;
  });

  // =========================================================================
  // 1. DATA INTEGRITY: MODULES 11..15
  // =========================================================================
  describe('Sector 2 Modules Data Integrity (M11..M15)', () => {
    it('contains exactly 5 modules in Sector 2 and 15 total in CURRICULUM_MODULES_LIST', () => {
      expect(SECTOR_0_MODULES_LIST.length).toBe(5);
      expect(SECTOR_1_MODULES_LIST.length).toBe(5);
      expect(SECTOR_2_MODULES_LIST.length).toBe(5);
      expect(CURRICULUM_MODULES_LIST.length).toBe(15);
    });

    const sector2Modules = [
      MODULE_11_DATA,
      MODULE_12_DATA,
      MODULE_13_DATA,
      MODULE_14_DATA,
      MODULE_15_DATA
    ];

    sector2Modules.forEach((mod) => {
      describe(`Module M${mod.moduleNumber} - ${mod.title}`, () => {
        it('has correct sectorId: 2, metadata and exactly 4 lessons', () => {
          expect(mod.sectorId).toBe(2);
          expect(mod.title.trim().length).toBeGreaterThan(0);
          expect(mod.subtitle.trim().length).toBeGreaterThan(0);
          expect(mod.estimatedMinutes).toBeGreaterThanOrEqual(60);
          expect(mod.examXp).toBeGreaterThanOrEqual(450);
          expect(mod.completionMessage?.trim().length).toBeGreaterThan(20);
          expect(mod.lessons.length).toBe(4);
        });

        it('has valid lessons structure with theory screens and interactives', () => {
          mod.lessons.forEach((les, idx) => {
            const expectedLessonId = `les_${mod.moduleNumber}_${idx + 1}`;
            expect(les.lessonId).toBe(expectedLessonId);
            expect(les.title.trim().length).toBeGreaterThan(0);
            expect(les.screens.length).toBeGreaterThanOrEqual(2);
            les.screens.forEach((screen) => {
              expect(screen.title.trim().length).toBeGreaterThan(0);
              expect(screen.content.trim().length).toBeGreaterThan(20);
              expect(screen.bullets?.length).toBeGreaterThanOrEqual(2);
            });
            expect(les.interactive).toBeDefined();
          });
        });

        it('has exactly 15 final exam questions with valid options, correctIndex, explanation and topicTags', () => {
          expect(mod.quiz.length).toBe(15);
          mod.quiz.forEach((q, qIdx) => {
            expect(q.id).toBe(`q${mod.moduleNumber}_${qIdx + 1}`);
            expect(q.question.trim().length).toBeGreaterThan(10);
            expect(q.options.length).toBe(4);
            expect(q.correctIndex).toBeGreaterThanOrEqual(0);
            expect(q.correctIndex).toBeLessThan(4);
            expect(q.explanation.trim().length).toBeGreaterThan(15);
            expect(q.topicTags && q.topicTags.length).toBeGreaterThanOrEqual(1);
          });
        });
      });
    });

    it('verifies Module 11 specific interactives (cli_builder, log_inspector, cli_builder, vector_triage)', () => {
      expect(MODULE_11_DATA.lessons[0].interactive?.type).toBe('cli_builder');
      expect(MODULE_11_DATA.lessons[1].interactive?.type).toBe('log_inspector');
      expect(MODULE_11_DATA.lessons[1].mediaSpec).toBeDefined();
      expect(MODULE_11_DATA.lessons[2].interactive?.type).toBe('cli_builder');
      expect(MODULE_11_DATA.lessons[3].interactive?.type).toBe('vector_triage');
    });

    it('verifies Module 12 specific interactives (role_matcher, cli_builder, log_inspector, vector_triage)', () => {
      expect(MODULE_12_DATA.lessons[0].interactive?.type).toBe('role_matcher');
      expect(MODULE_12_DATA.lessons[1].interactive?.type).toBe('cli_builder');
      expect(MODULE_12_DATA.lessons[2].interactive?.type).toBe('log_inspector');
      expect(MODULE_12_DATA.lessons[2].mediaSpec).toBeDefined();
      expect(MODULE_12_DATA.lessons[3].interactive?.type).toBe('vector_triage');
    });

    it('verifies Module 13 specific interactives (cli_builder, cli_builder, practical_lab, vector_triage)', () => {
      expect(MODULE_13_DATA.lessons[0].interactive?.type).toBe('cli_builder');
      expect(MODULE_13_DATA.lessons[1].interactive?.type).toBe('cli_builder');
      expect(MODULE_13_DATA.lessons[2].interactive?.type).toBe('practical_lab');
      expect(MODULE_13_DATA.lessons[2].mediaSpec).toBeDefined();
      expect(MODULE_13_DATA.lessons[3].interactive?.type).toBe('vector_triage');
    });

    it('verifies Module 14 specific interactives (cli_builder, role_matcher, cli_builder, incident_triage)', () => {
      expect(MODULE_14_DATA.lessons[0].interactive?.type).toBe('cli_builder');
      expect(MODULE_14_DATA.lessons[1].interactive?.type).toBe('role_matcher');
      expect(MODULE_14_DATA.lessons[2].interactive?.type).toBe('cli_builder');
      expect(MODULE_14_DATA.lessons[3].interactive?.type).toBe('incident_triage');
      expect(MODULE_14_DATA.lessons[3].mediaSpec).toBeDefined();
    });

    it('verifies Module 15 specific interactives (log_inspector, role_matcher, vector_triage, log_inspector)', () => {
      expect(MODULE_15_DATA.lessons[0].interactive?.type).toBe('log_inspector');
      expect(MODULE_15_DATA.lessons[1].interactive?.type).toBe('role_matcher');
      expect(MODULE_15_DATA.lessons[2].interactive?.type).toBe('vector_triage');
      expect(MODULE_15_DATA.lessons[2].mediaSpec).toBeDefined();
      expect(MODULE_15_DATA.lessons[3].interactive?.type).toBe('log_inspector');
    });
  });

  // =========================================================================
  // 2. CLI BUILDER RECONSTRUCTIBILITY & LOG INSPECTOR 1-INDEXED CHECKS
  // =========================================================================
  describe('Interactive Labs Technical Invariants', () => {
    function canAssembleCommand(targetCommand: string, tokensPool: string[]): boolean {
      function search(remainingCmd: string, availablePool: string[]): boolean {
        if (remainingCmd === '') return true;
        for (let i = 0; i < availablePool.length; i++) {
          const token = availablePool[i];
          if (remainingCmd === token) {
            return true;
          }
          if (remainingCmd.startsWith(token + ' ')) {
            const nextRemaining = remainingCmd.slice(token.length + 1);
            const nextPool = [...availablePool.slice(0, i), ...availablePool.slice(i + 1)];
            if (search(nextRemaining, nextPool)) {
              return true;
            }
          }
        }
        return false;
      }
      return search(targetCommand, tokensPool);
    }

    it('verifies all cli_builder rounds across Sector 2 modules can assemble targetCommand from tokensPool', () => {
      SECTOR_2_MODULES_LIST.forEach((mod) => {
        mod.lessons.forEach((les) => {
          if (les.interactive?.type === 'cli_builder') {
            les.interactive.rounds.forEach((round) => {
              const canAssemble = canAssembleCommand(round.targetCommand, round.tokensPool);
              expect(
                canAssemble,
                `Cannot assemble targetCommand "${round.targetCommand}" from tokensPool in ${les.lessonId}`
              ).toBe(true);
            });
          }
        });
      });
    });

    it('verifies all SECTOR_02_BLITZ_COMMANDS can assemble targetCommand from tokens', () => {
      SECTOR_02_BLITZ_COMMANDS.forEach((task) => {
        const expectedTokens = task.targetCommand.split(' ');
        const pool = [...task.tokens];
        for (const tok of expectedTokens) {
          const foundIdx = pool.indexOf(tok);
          expect(
            foundIdx,
            `Token "${tok}" missing from tokens for blitz task ${task.id}: "${task.targetCommand}"`
          ).toBeGreaterThanOrEqual(0);
          pool.splice(foundIdx, 1);
        }
      });
    });

    it('verifies targetLineIndex bounds and strict 1-indexed explanation line references across all 36 log_inspector cases in M06..M15', () => {
      const allModules = [...SECTOR_1_MODULES_LIST, ...SECTOR_2_MODULES_LIST];
      let inspectedCasesCount = 0;
      allModules.forEach((mod) => {
        mod.lessons.forEach((les) => {
          if (les.interactive?.type === 'log_inspector') {
            les.interactive.cases.forEach((c) => {
              inspectedCasesCount++;
              expect(c.targetLineIndex).toBeGreaterThanOrEqual(0);
              expect(c.targetLineIndex).toBeLessThan(c.lines.length);

              // Every explanation must explicitly mention "Строка XX" matching targetLineIndex + 1
              const match = c.explanation.match(/[Сс]трок[аеиу]\s*0?(\d+)/);
              expect(
                match,
                `Explanation in case ${c.caseId} (${les.lessonId}) must explicitly mention line number (Строка XX)`
              ).not.toBeNull();
              if (match) {
                const mentionedLine = parseInt(match[1], 10);
                expect(
                  mentionedLine,
                  `Line number in explanation (${mentionedLine}) does not match targetLineIndex + 1 (${c.targetLineIndex + 1}) in ${c.caseId}`
                ).toBe(c.targetLineIndex + 1);
              }
            });
          }
        });
      });
      expect(inspectedCasesCount).toBe(36);
    });
  });

  // =========================================================================
  // 3. DYNAMIC ROUTING & REGISTRY RESOLUTION FOR SECTOR 2
  // =========================================================================
  describe('Dynamic Routing & Registry Resolution (M11..M15)', () => {
    it('resolves all Sector 2 lessons (les_11_1..les_15_4) to their respective modules', () => {
      for (let m = 11; m <= 15; m++) {
        for (let l = 1; l <= 4; l++) {
          const lessonId = `les_${m}_${l}`;
          const target = resolveModuleByNodeId(lessonId);
          expect(target).not.toBeNull();
          expect(target?.module.moduleNumber).toBe(m);
          expect(target?.mode).toBe('lesson');
          expect(target?.lessonId).toBe(lessonId);
        }
      }
    });

    it('resolves quiz aliases (module_11_quiz..module_15_quiz and module_quiz_11..15) to their modules', () => {
      for (let m = 11; m <= 15; m++) {
        const quizIdA = `module_${m}_quiz`;
        const targetA = resolveModuleByNodeId(quizIdA);
        expect(targetA).not.toBeNull();
        expect(targetA?.module.moduleNumber).toBe(m);
        expect(targetA?.mode).toBe('quiz');

        const quizIdB = `module_quiz_${m}`;
        const targetB = resolveModuleByNodeId(quizIdB);
        expect(targetB).not.toBeNull();
        expect(targetB?.module.moduleNumber).toBe(m);
        expect(targetB?.mode).toBe('quiz');
      }
    });

    it('resolves direct module IDs (mod_11_... .. mod_15_...) to their first lesson', () => {
      SECTOR_2_MODULES_LIST.forEach((mod) => {
        const target = resolveModuleByNodeId(mod.moduleId);
        expect(target).not.toBeNull();
        expect(target?.module.moduleNumber).toBe(mod.moduleNumber);
        expect(target?.mode).toBe('lesson');
        expect(target?.lessonId).toBe(`les_${mod.moduleNumber}_1`);
      });
    });

    it('handles out-of-order completed nodes and multiple quiz alias formats in getNextIncompleteCurriculumAction', () => {
      // Completed through Sector 1, plus user jumped ahead and completed les_13_1 and les_13_2
      const outOfOrderNodes = [
        'mod_01_need_for_cybersecurity',
        'mod_02_attacks_concepts_techniques',
        'mod_03_protecting_data_and_privacy',
        'mod_04_protecting_the_organization',
        'mod_05_legal_ethics_and_career',
        'mod_06_network_foundations_and_encapsulation',
        'mod_07_ip_addressing_subnetting_and_routing',
        'mod_08_core_network_protocols_and_dns',
        'mod_09_reconnaissance_nmap_and_footprinting',
        'mod_10_traffic_analysis_pivoting_and_purple_ops',
        'les_13_1',
        'les_13_2'
      ];
      // Stepper must cleanly fall back to first incomplete lesson in M11
      const action = getNextIncompleteCurriculumAction(outOfOrderNodes);
      expect(action.module.moduleNumber).toBe(11);
      expect(action.targetNodeId).toBe('les_11_1');
      expect(action.isAllCompleted).toBe(false);

      // Verify alternative quiz alias formats recognize module completion
      const aliasDone = [
        ...outOfOrderNodes,
        'module_quiz_11', // alternative alias for M11 quiz
        'les_12_1',
        'les_12_2',
        'les_12_3',
        'les_12_4',
        'module_12_quiz' // standard alias for M12 quiz
      ];
      const actionNext = getNextIncompleteCurriculumAction(aliasDone);
      // M11 and M12 completed, so next should be in M13: les_13_3 (since 13_1 and 13_2 were done)
      expect(actionNext.module.moduleNumber).toBe(13);
      expect(actionNext.targetNodeId).toBe('les_13_3');
      expect(actionNext.isAllCompleted).toBe(false);
    });
  });

  // =========================================================================
  // 4. SECTOR 2 BOSS RAID & BLITZ ARCADE INTEGRATION
  // =========================================================================
  describe('Sector 2 Boss Raid & Blitz Arcade', () => {
    it('verifies Sector 2 boss raid in SECTORS_DATA[2]', () => {
      const sec2 = SECTORS_DATA[2];
      expect(sec2.id).toBe(2);
      expect(sec2.code).toBe('SEC-2');
      expect(sec2.bossChallenge.logs.length).toBeGreaterThan(100);
      expect(sec2.bossChallenge.logs).toContain('Sysmon');
      expect(sec2.bossChallenge.logs).toContain('1102');
      expect(sec2.bossChallenge.questions.length).toBe(4);
      sec2.bossChallenge.questions.forEach((q) => {
        expect(q.options.length).toBe(4);
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(4);
        expect(q.explanation.length).toBeGreaterThan(20);
        expect(q.topicTags?.length).toBeGreaterThanOrEqual(1);
      });
    });

    it('verifies SECTOR_02_BLITZ_COMMANDS (10) and SECTOR_02_BLITZ_TRIVIA (15) integrity', () => {
      expect(SECTOR_02_BLITZ_COMMANDS.length).toBe(10);
      expect(SECTOR_02_BLITZ_TRIVIA.length).toBe(15);
      SECTOR_02_BLITZ_COMMANDS.forEach((c) => {
        expect(c.minSector).toBe(2);
        expect(c.scenario.length).toBeGreaterThan(10);
        expect(c.tokens.length).toBeGreaterThanOrEqual(c.targetCommand.split(' ').length);
      });
      SECTOR_02_BLITZ_TRIVIA.forEach((t) => {
        expect(t.minSector).toBe(2);
        expect(t.options.length).toBe(4);
        expect(t.correctIndex).toBeGreaterThanOrEqual(0);
        expect(t.correctIndex).toBeLessThan(4);
      });
    });

    it('BlitzArcade displays "+ SEC-1 + SEC-2" pool badge when Sector 2 is unlocked', async () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          xp: 6000,
          completedNodes: [
            'les_1_1',
            'mod_01_need_for_cybersecurity',
            'mod_02_attacks_concepts_techniques',
            'mod_03_protecting_data_and_privacy',
            'mod_04_protecting_the_organization',
            'mod_05_legal_ethics_and_career',
            'mod_06_network_foundations_and_encapsulation',
            'mod_07_ip_addressing_subnetting_and_routing',
            'mod_08_core_network_protocols_and_dns',
            'mod_09_reconnaissance_nmap_and_footprinting',
            'mod_10_traffic_analysis_pivoting_and_purple_ops'
          ]
        })
      );

      let view: any;
      await act(async () => {
        view = render(
          <GameProvider>
            <BlitzArcade />
          </GameProvider>
        );
      });

      // 56 trivia (26 base + 15 sec1 + 15 sec2), 32 commands (12 base + 10 sec1 + 10 sec2)
      expect(screen.getByText(/АКТИВНЫЙ ПУЛ: СЕКТОР 0 \+ 1 \+ 2 \(56 вопр\., 32 ком\.\)/i)).toBeDefined();
      view.unmount();
    });

    it('Dashboard displays Sector 0..2 mode badge when Sector 2 is unlocked', async () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          xp: 6000,
          completedNodes: [
            'mod_10_traffic_analysis_pivoting_and_purple_ops'
          ]
        })
      );

      let view: any;
      await act(async () => {
        view = render(
          <GameProvider>
            <Dashboard />
          </GameProvider>
        );
      });

      expect(screen.getByText(/РЕЖИМ: СЕКТОР 0\.\.2 \(OS, AD & ATTACKS\)/i)).toBeDefined();
      view.unmount();
    });
  });

  // =========================================================================
  // 5. ROADMAPVIEW SECTOR 2 GATING & AMBER UI
  // =========================================================================
  describe('RoadmapView Sector 2 Gating & Amber UI (#ffb000)', () => {
    it('locks Sector 2 when Sector 0 is complete but Sector 1 is incomplete', async () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          xp: 2500,
          completedNodes: [
            'mod_01_need_for_cybersecurity',
            'mod_02_attacks_concepts_techniques',
            'mod_03_protecting_data_and_privacy',
            'mod_04_protecting_the_organization',
            'mod_05_legal_ethics_and_career'
          ]
        })
      );

      const TestHarness = () => {
        const { setActiveSectorId } = useGame();
        return (
          <div>
            <button
              data-testid="switch-sec2"
              onClick={() => setActiveSectorId(2)}
            >
              Go to Sec 2
            </button>
            <RoadmapView />
          </div>
        );
      };

      let view: any;
      await act(async () => {
        view = render(
          <GameProvider>
            <TestHarness />
          </GameProvider>
        );
      });

      // Switch to SEC-2
      const switchBtn = screen.getByTestId('switch-sec2');
      await act(async () => {
        fireEvent.click(switchBtn);
      });

      // Header status must display 'СТАТУС: ЗАБЛОКИРОВАНО'
      expect(screen.getByText('СТАТУС: ЗАБЛОКИРОВАНО')).toBeDefined();

      // Warning banner must display required message
      expect(
        screen.getByText(/ТРЕБУЕТСЯ: Завершить аттестацию по всем модулям Сектора 1 \(Networking & Traffic Analysis\)/i)
      ).toBeDefined();

      // Lesson and exam buttons must be disabled
      const lessonButtons = screen.getAllByRole('button', { name: /11\./i });
      expect(lessonButtons.length).toBeGreaterThanOrEqual(1);
      expect((lessonButtons[0] as HTMLButtonElement).disabled).toBe(true);

      // Slot buttons allow switching passport preview even when locked
      const m12SlotBtn = screen.getByRole('button', { name: /M12/i });
      await act(async () => {
        fireEvent.click(m12SlotBtn);
      });

      expect(screen.getByText(/Внутренности Windows, боевой PowerShell и атаки на Active Directory/i)).toBeDefined();
      view.unmount();
    });

    it('unlocks Sector 2 when Sector 1 is complete and enables lesson launch', async () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          xp: 5500,
          completedNodes: [
            'mod_01_need_for_cybersecurity',
            'mod_02_attacks_concepts_techniques',
            'mod_03_protecting_data_and_privacy',
            'mod_04_protecting_the_organization',
            'mod_05_legal_ethics_and_career',
            'mod_06_network_foundations_and_encapsulation',
            'mod_07_ip_addressing_subnetting_and_routing',
            'mod_08_core_network_protocols_and_dns',
            'mod_09_reconnaissance_nmap_and_footprinting',
            'mod_10_traffic_analysis_pivoting_and_purple_ops'
          ]
        })
      );

      const TestHarness = () => {
        const { activeSectorId, setActiveSectorId, currentView, activeNodeId } = useGame();
        return (
          <div>
            <div data-testid="active-sector">{activeSectorId}</div>
            <div data-testid="current-view">{currentView}</div>
            <div data-testid="active-node">{activeNodeId}</div>
            <button
              data-testid="switch-sec2"
              onClick={() => setActiveSectorId(2)}
            >
              Go to Sec 2
            </button>
            <RoadmapView />
          </div>
        );
      };

      let view: any;
      await act(async () => {
        view = render(
          <GameProvider>
            <TestHarness />
          </GameProvider>
        );
      });

      // Switch to SEC-2
      const switchBtn = screen.getByTestId('switch-sec2');
      await act(async () => {
        fireEvent.click(switchBtn);
      });

      expect(screen.getByText(/ПРОГРЕСС: 0 \/ 5 МОДУЛЕЙ/i)).toBeDefined();
      expect(screen.getByText(/ДОСТУП РАЗБЛОКИРОВАН \/\/ СЕКТОР 2: ИНСТРУМЕНТЫ ВЗЛОМА И ФОРЕНЗИКА/i)).toBeDefined();

      // Lesson button should now be enabled and clickable
      const firstLessonBtn = screen.getByRole('button', { name: /11\.1\./i });
      expect((firstLessonBtn as HTMLButtonElement).disabled).toBe(false);

      await act(async () => {
        fireEvent.click(firstLessonBtn);
      });

      expect(screen.getByTestId('current-view').textContent).toBe('lesson');
      expect(screen.getByTestId('active-node').textContent).toBe('les_11_1');
      view.unmount();
    });
  });

  // =========================================================================
  // 6. MEDIASIMCARD OVERHAUL & VERBATIM TEST MARKERS
  // =========================================================================
  describe('MediaSimCard Overhaul & Immediate DOM Rendering', () => {
    it('renders radar scope, stage chain, telemetry and voiceover transcript with verbatim markers', () => {
      const mediaSpec = {
        durationSec: 45,
        visualDescription: 'Первая фаза сканирования портов. Вторая фаза обнаружения сервиса HTTP. Финальная эксплуатация через веб-шелл.',
        voiceoverText: 'Внимание оператору: цель зафиксирована в секторе 2.'
      };

      const handleNext = vi.fn();
      const handlePrev = vi.fn();

      render(
        <MediaSimCard
          mediaSpec={mediaSpec}
          lessonTitle="11.2. Векторы эскалации привилегий Linux"
          onNext={handleNext}
          onPrev={handlePrev}
        />
      );

      // Verbatim test markers
      expect(screen.getByText('// ТАКТИЧЕСКАЯ СИМУЛЯЦИЯ // БРИФИНГ')).toBeDefined();
      expect(screen.getByText('45 SEC SIM')).toBeDefined();
      expect(screen.getByText('ВИЗУАЛЬНАЯ РЕКОНСТРУКЦИЯ ИНЦИДЕНТА:')).toBeDefined();
      expect(screen.getByText('РАСШИФРОВКА ГОЛОСОВОГО КАНАЛА ZERO:')).toBeDefined();

      // ASCII Radar markers
      expect(screen.getByText(/ASCII RADAR 360°/i)).toBeDefined();
      expect(screen.getByText(/PKT:/i)).toBeDefined();

      // CRITICAL FOR VITEST: ALL parts of visualDescription must be present in DOM immediately
      expect(screen.getByText(/Первая фаза сканирования портов/i)).toBeDefined();
      expect(screen.getByText(/Вторая фаза обнаружения сервиса HTTP/i)).toBeDefined();
      expect(screen.getByText(/Финальная эксплуатация через веб-шелл/i)).toBeDefined();

      // Voiceover text
      expect(screen.getByText(/Внимание оператору: цель зафиксирована в секторе 2/i)).toBeDefined();

      // Radar step and pause controls
      const pauseBtn = screen.getByRole('button', { name: /PAUSE/i });
      fireEvent.click(pauseBtn);
      expect(screen.getByRole('button', { name: /PLAY/i })).toBeDefined();

      const stepBtn = screen.getByTitle(/Следующий кадр/i);
      fireEvent.click(stepBtn);

      // Navigation buttons
      const nextBtn = screen.getByRole('button', { name: /ПЕРЕЙТИ К ПРАКТИКУМУ/i });
      fireEvent.click(nextBtn);
      expect(handleNext).toHaveBeenCalledTimes(1);

      const prevBtn = screen.getByRole('button', { name: /НАЗАД К ТЕОРИИ/i });
      fireEvent.click(prevBtn);
      expect(handlePrev).toHaveBeenCalledTimes(1);
    });

    it('handles 10+ tactical stages with correct [STAGE 10] formatting and empty visualDescription safely', () => {
      const tenStages = Array.from({ length: 10 }, (_, i) => `Тактический этап номер ${i + 1}.`).join(' ');
      const spec = {
        durationSec: 60,
        visualDescription: tenStages,
        voiceoverText: 'Тестирование многоэтапной цепочки'
      };

      const { unmount } = render(
        <MediaSimCard
          mediaSpec={spec}
          lessonTitle="Сложная цепочка атаки"
          onNext={vi.fn()}
          onPrev={vi.fn()}
        />
      );

      // Verify padStart(2, '0') produces [STAGE 01] and [STAGE 10]
      expect(screen.getByText('[STAGE 01]')).toBeDefined();
      expect(screen.getByText('[STAGE 10]')).toBeDefined();
      expect(screen.getByText('ЭТАП 1 ИЗ 10')).toBeDefined();

      const stepBtn = screen.getByTitle(/Следующий кадр/i);
      fireEvent.click(stepBtn);
      unmount();

      // Test with empty visualDescription
      const emptySpec = {
        durationSec: 15,
        visualDescription: '',
        voiceoverText: 'Пустая симуляция'
      };

      const view2 = render(
        <MediaSimCard
          mediaSpec={emptySpec}
          lessonTitle="Пустая симуляция"
          onNext={vi.fn()}
          onPrev={vi.fn()}
        />
      );

      expect(screen.getByText('ЭТАП 0 ИЗ 0')).toBeDefined();
      const stepBtnEmpty = screen.getByTitle(/Следующий кадр/i);
      // Stepping when stages is empty should not produce NaN or throw
      expect(() => fireEvent.click(stepBtnEmpty)).not.toThrow();
      view2.unmount();
    });
  });
});
