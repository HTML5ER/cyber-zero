import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MODULE_06_DATA } from '../data/module06Data';
import { MODULE_07_DATA } from '../data/module07Data';
import { MODULE_08_DATA } from '../data/module08Data';
import { MODULE_09_DATA } from '../data/module09Data';
import { MODULE_10_DATA } from '../data/module10Data';
import {
  SECTOR_0_MODULES_LIST,
  SECTOR_1_MODULES_LIST,
  CURRICULUM_MODULES_LIST,
  resolveModuleByNodeId,
  getNextIncompleteCurriculumAction
} from '../data/curriculumRegistry';
import { SECTORS_DATA } from '../data/roadmapData';
import { SECTOR_01_BLITZ_COMMANDS, SECTOR_01_BLITZ_TRIVIA } from '../data/blitzData';
import { CliBuilderLab } from '../components/curriculum/CliBuilderLab';
import { LogInspectorLab } from '../components/curriculum/LogInspectorLab';
import { VectorTriageLab } from '../components/curriculum/VectorTriageLab';
import { RoadmapView } from '../components/RoadmapView';
import { ProfileView } from '../components/ProfileView';
import { BlitzArcade } from '../components/BlitzArcade';
import { Dashboard } from '../components/Dashboard';
import { GameProvider } from '../context/GameContext';
import { useGame } from '../context/useGame';
import { syncUserProgressWithCloud } from '../utils/storage';
import type { UserProfile } from '../types';
import React from 'react';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('Sector 1 Curriculum & Interactive Labs Integration (sector01Curriculum)', () => {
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
  // 1. DATA INTEGRITY: MODULES 06..10
  // =========================================================================
  describe('Sector 1 Modules Data Integrity (M06..M10)', () => {
    it('contains exactly 5 modules in Sector 1 and 15 total in CURRICULUM_MODULES_LIST', () => {
      expect(SECTOR_0_MODULES_LIST.length).toBe(5);
      expect(SECTOR_1_MODULES_LIST.length).toBe(5);
      expect(CURRICULUM_MODULES_LIST.length).toBe(15);
    });

    const sector1Modules = [
      MODULE_06_DATA,
      MODULE_07_DATA,
      MODULE_08_DATA,
      MODULE_09_DATA,
      MODULE_10_DATA
    ];

    sector1Modules.forEach((mod) => {
      describe(`Module M0${mod.moduleNumber < 10 ? '0' + mod.moduleNumber : mod.moduleNumber} - ${mod.title}`, () => {
        it('has correct sectorId: 1, metadata and exactly 4 lessons', () => {
          expect(mod.sectorId).toBe(1);
          expect(mod.title.trim().length).toBeGreaterThan(0);
          expect(mod.subtitle.trim().length).toBeGreaterThan(0);
          expect(mod.estimatedMinutes).toBeGreaterThanOrEqual(45);
          expect(mod.examXp).toBeGreaterThanOrEqual(350);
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

    it('verifies Module 6 specific interactives (role_matcher, log_inspector, cli_builder, incident_triage)', () => {
      expect(MODULE_06_DATA.lessons[0].interactive?.type).toBe('role_matcher');
      expect(MODULE_06_DATA.lessons[1].interactive?.type).toBe('log_inspector');
      expect(MODULE_06_DATA.lessons[1].mediaSpec).toBeDefined();
      expect(MODULE_06_DATA.lessons[2].interactive?.type).toBe('cli_builder');
      expect(MODULE_06_DATA.lessons[3].interactive?.type).toBe('incident_triage');
    });

    it('verifies Module 7 specific interactives (role_matcher, log_inspector, practical_lab, vector_triage)', () => {
      expect(MODULE_07_DATA.lessons[0].interactive?.type).toBe('role_matcher');
      expect(MODULE_07_DATA.lessons[1].interactive?.type).toBe('log_inspector');
      expect(MODULE_07_DATA.lessons[1].mediaSpec).toBeDefined();
      expect(MODULE_07_DATA.lessons[2].interactive?.type).toBe('practical_lab');
      expect(MODULE_07_DATA.lessons[3].interactive?.type).toBe('vector_triage');
    });

    it('verifies Module 8 specific interactives (cli_builder, role_matcher, log_inspector, incident_triage)', () => {
      expect(MODULE_08_DATA.lessons[0].interactive?.type).toBe('cli_builder');
      expect(MODULE_08_DATA.lessons[1].interactive?.type).toBe('role_matcher');
      expect(MODULE_08_DATA.lessons[2].interactive?.type).toBe('log_inspector');
      expect(MODULE_08_DATA.lessons[2].mediaSpec).toBeDefined();
      expect(MODULE_08_DATA.lessons[3].interactive?.type).toBe('incident_triage');
    });

    it('verifies Module 9 specific interactives (log_inspector, cli_builder, cli_builder with tarpit, vector_triage)', () => {
      expect(MODULE_09_DATA.lessons[0].interactive?.type).toBe('log_inspector');
      expect(MODULE_09_DATA.lessons[1].interactive?.type).toBe('cli_builder');
      expect(MODULE_09_DATA.lessons[2].interactive?.type).toBe('cli_builder');
      expect(MODULE_09_DATA.lessons[2].mediaSpec).toBeDefined();
      expect(MODULE_09_DATA.lessons[3].interactive?.type).toBe('vector_triage');
    });

    it('verifies Module 10 specific interactives (cli_builder, practical_lab, vector_triage, log_inspector)', () => {
      expect(MODULE_10_DATA.lessons[0].interactive?.type).toBe('cli_builder');
      expect(MODULE_10_DATA.lessons[1].interactive?.type).toBe('practical_lab');
      expect(MODULE_10_DATA.lessons[1].mediaSpec).toBeDefined();
      expect(MODULE_10_DATA.lessons[2].interactive?.type).toBe('vector_triage');
      expect(MODULE_10_DATA.lessons[3].interactive?.type).toBe('log_inspector');
    });
  });

  // =========================================================================
  // 2. DYNAMIC REGISTRY ROUTING (curriculumRegistry.ts)
  // =========================================================================
  describe('Dynamic Registry Routing for Sector 1', () => {
    it('resolves direct lesson IDs across M06..M10', () => {
      const resM6L1 = resolveModuleByNodeId('les_6_1');
      expect(resM6L1?.module.moduleId).toBe(MODULE_06_DATA.moduleId);
      expect(resM6L1?.mode).toBe('lesson');
      expect(resM6L1?.lessonId).toBe('les_6_1');

      const resM7L3 = resolveModuleByNodeId('les_7_3');
      expect(resM7L3?.module.moduleId).toBe(MODULE_07_DATA.moduleId);
      expect(resM7L3?.lessonId).toBe('les_7_3');

      const resM8L2 = resolveModuleByNodeId('les_8_2');
      expect(resM8L2?.module.moduleId).toBe(MODULE_08_DATA.moduleId);

      const resM9L4 = resolveModuleByNodeId('les_9_4');
      expect(resM9L4?.module.moduleId).toBe(MODULE_09_DATA.moduleId);

      const resM10L1 = resolveModuleByNodeId('les_10_1');
      expect(resM10L1?.module.moduleId).toBe(MODULE_10_DATA.moduleId);
      expect(resM10L1?.lessonId).toBe('les_10_1');
    });

    it('resolves quiz aliases and 2-digit patterns for M06..M10', () => {
      expect(resolveModuleByNodeId('module_06_quiz')?.module.moduleId).toBe(MODULE_06_DATA.moduleId);
      expect(resolveModuleByNodeId('module_quiz_6')?.module.moduleId).toBe(MODULE_06_DATA.moduleId);
      expect(resolveModuleByNodeId('module_07_quiz')?.module.moduleId).toBe(MODULE_07_DATA.moduleId);
      expect(resolveModuleByNodeId('module_08_quiz')?.module.moduleId).toBe(MODULE_08_DATA.moduleId);
      expect(resolveModuleByNodeId('module_09_quiz')?.module.moduleId).toBe(MODULE_09_DATA.moduleId);
      expect(resolveModuleByNodeId('module_10_quiz')?.module.moduleId).toBe(MODULE_10_DATA.moduleId);
      expect(resolveModuleByNodeId('module_quiz_10')?.module.moduleId).toBe(MODULE_10_DATA.moduleId);
      expect(resolveModuleByNodeId('module_10_quiz')?.mode).toBe('quiz');
    });

    it('resolves module IDs by full name and prefix', () => {
      const resM6 = resolveModuleByNodeId('mod_06_network_foundations_and_encapsulation');
      expect(resM6?.module.moduleId).toBe(MODULE_06_DATA.moduleId);
      expect(resM6?.lessonId).toBe('les_6_1');

      const resM10 = resolveModuleByNodeId('mod_10_traffic_analysis_pivoting_and_purple_ops');
      expect(resM10?.module.moduleId).toBe(MODULE_10_DATA.moduleId);
      expect(resM10?.lessonId).toBe('les_10_1');

      const resM10Prefix = resolveModuleByNodeId('mod_10');
      expect(resM10Prefix?.module.moduleId).toBe(MODULE_10_DATA.moduleId);
      expect(resM10Prefix?.lessonId).toBe('les_10_1');

      // Prefix without sub-index falls back to first lesson
      const resLes10 = resolveModuleByNodeId('les_10');
      expect(resLes10?.module.moduleId).toBe(MODULE_10_DATA.moduleId);
      expect(resLes10?.lessonId).toBe('les_10_1');

      const resLes06 = resolveModuleByNodeId('les_06');
      expect(resLes06?.module.moduleId).toBe(MODULE_06_DATA.moduleId);
      expect(resLes06?.lessonId).toBe('les_6_1');
    });

    it('computes next action progressing from Sector 0 to Sector 1 and final completion', () => {
      const allSector0Done = [
        'mod_01_need_for_cybersecurity',
        'mod_02_attacks_concepts_techniques',
        'mod_03_protecting_data_and_privacy',
        'mod_04_protecting_the_organization',
        'mod_05_legal_ethics_and_career'
      ];

      const actionM6 = getNextIncompleteCurriculumAction(allSector0Done);
      expect(actionM6.module.moduleNumber).toBe(6);
      expect(actionM6.targetNodeId).toBe('les_6_1');
      expect(actionM6.isAllCompleted).toBe(false);

      const m6LessonsDone = [...allSector0Done, 'les_6_1', 'les_6_2', 'les_6_3', 'les_6_4'];
      const actionM6Quiz = getNextIncompleteCurriculumAction(m6LessonsDone);
      expect(actionM6Quiz.module.moduleNumber).toBe(6);
      expect(actionM6Quiz.targetNodeId).toBe('module_06_quiz');

      const allThroughM9Done = [
        ...allSector0Done,
        'mod_06_network_foundations_and_encapsulation',
        'mod_07_ip_addressing_subnetting_and_routing',
        'mod_08_core_network_protocols_and_dns',
        'mod_09_reconnaissance_nmap_and_footprinting'
      ];
      const actionM10 = getNextIncompleteCurriculumAction(allThroughM9Done);
      expect(actionM10.module.moduleNumber).toBe(10);
      expect(actionM10.targetNodeId).toBe('les_10_1');

      const m10LessonsDone = [...allThroughM9Done, 'les_10_1', 'les_10_2', 'les_10_3', 'les_10_4'];
      const actionM10Quiz = getNextIncompleteCurriculumAction(m10LessonsDone);
      expect(actionM10Quiz.module.moduleNumber).toBe(10);
      expect(actionM10Quiz.targetNodeId).toBe('module_10_quiz');

      const allTenDone = [
        ...allThroughM9Done,
        'mod_10_traffic_analysis_pivoting_and_purple_ops'
      ];
      const actionM11 = getNextIncompleteCurriculumAction(allTenDone);
      expect(actionM11.module.moduleNumber).toBe(11);
      expect(actionM11.targetNodeId).toBe('les_11_1');
      expect(actionM11.isAllCompleted).toBe(false);

      const allFifteenDone = [
        ...allTenDone,
        'mod_11_linux_internals_bash_and_hardening',
        'mod_12_windows_internals_powershell_and_ad',
        'mod_13_shells_payloads_metasploit_and_transfers',
        'mod_14_password_attacks_cracking_and_lateral_auth',
        'mod_15_dfir_siem_event_logs_and_mitre_attack'
      ];
      const finishAction = getNextIncompleteCurriculumAction(allFifteenDone);
      expect(finishAction.isAllCompleted).toBe(true);
      expect(finishAction.label).toContain('КУРС ПОЛНОСТЬЮ ЗАВЕРШЁН');
    });
  });

  // =========================================================================
  // 3. INTERACTIVE LABS (CliBuilderLab, LogInspectorLab, VectorTriageLab)
  // =========================================================================
  describe('Interactive Labs Functionality', () => {
    it('renders and allows token assembly in CliBuilderLab', () => {
      const cliInteractive = MODULE_06_DATA.lessons[2].interactive;
      if (cliInteractive?.type !== 'cli_builder') throw new Error('Expected cli_builder');

      const onComplete = vi.fn();
      const onZeroReact = vi.fn();

      render(
        <GameProvider>
          <CliBuilderLab
            interactive={cliInteractive}
            onComplete={onComplete}
            onZeroReact={onZeroReact}
          />
        </GameProvider>
      );

      // Verify lab title and round context
      expect(screen.getByText(/Конструктор команд транспортного аудита/i)).toBeDefined();
      expect(screen.getByText(/Аудит слушающих сокетов хоста/i)).toBeDefined();

      // Click token 'ss' and token '-tulnp'
      const ssToken = screen.getAllByRole('button', { name: 'ss' })[0];
      const tulnpToken = screen.getAllByRole('button', { name: '-tulnp' })[0];

      fireEvent.click(ssToken);
      fireEvent.click(tulnpToken);

      // Click check command
      const checkBtn = screen.getByRole('button', { name: /ВЫПОЛНИТЬ КОМАНДУ/i });
      fireEvent.click(checkBtn);

      // Success output appears
      expect(screen.getByText(/КОМАНДА ВЫПОЛНЕНА УСПЕШНО/i)).toBeDefined();
    });

    it('renders and allows line selection in LogInspectorLab', () => {
      const logInteractive = MODULE_06_DATA.lessons[1].interactive;
      if (logInteractive?.type !== 'log_inspector') throw new Error('Expected log_inspector');

      const onComplete = vi.fn();
      const onZeroReact = vi.fn();

      render(
        <GameProvider>
          <LogInspectorLab
            interactive={logInteractive}
            onComplete={onComplete}
            onZeroReact={onZeroReact}
          />
        </GameProvider>
      );

      expect(screen.getByText(/Инспекция сетевых заголовков и аномалий PDU/i)).toBeDefined();
      expect(screen.getByText(/pcap_ethernet_dump.log/i)).toBeDefined();

      // Click on target line (line index 3: Address Resolution Protocol)
      const targetLine = screen.getByText(/Address Resolution Protocol \(reply\)/i);
      fireEvent.click(targetLine);

      // Click confirm anomaly button
      const confirmBtn = screen.getByRole('button', { name: /ПОДТВЕРДИТЬ УЛИКУ/i });
      fireEvent.click(confirmBtn);

      // Success explanation appears
      expect(screen.getByText(/УЛИКА УСПЕШНО ИДЕНТИФИЦИРОВАНА/i)).toBeDefined();
    });

    it('renders and allows decision making in VectorTriageLab', () => {
      const triageInteractive = MODULE_07_DATA.lessons[3].interactive;
      if (triageInteractive?.type !== 'vector_triage') throw new Error('Expected vector_triage');

      const onComplete = vi.fn();
      const onZeroReact = vi.fn();

      render(
        <GameProvider>
          <VectorTriageLab
            interactive={triageInteractive}
            onComplete={onComplete}
            onZeroReact={onZeroReact}
          />
        </GameProvider>
      );

      expect(screen.getByText(/Тактический выбор при защите Dual-Stack инфраструктуры/i)).toBeDefined();
      expect(screen.getByText(/BLUE TEAM \/\/ REMEDIATION/i)).toBeDefined();

      // Click optimal option
      const optimalBtn = screen.getByText(/Системное отключение IPv6 через групповые политики/i);
      fireEvent.click(optimalBtn);

      // Consequence log and explanation appear
      expect(screen.getByText(/ЛОГ ПОСЛЕДСТВИЙ НА СЕРВЕРЕ/i)).toBeDefined();
      expect(screen.getByText(/МЕТОДИЧЕСКИЙ АНАЛИЗ РЕШЕНИЯ/i)).toBeDefined();
    });
  });

  // =========================================================================
  // 4. TELEMETRY: RED / BLUE AFFINITY
  // =========================================================================
  describe('Red / Blue Affinity Telemetry & Profile Widget', () => {
    const TestAffinityHarness: React.FC = () => {
      const { user, recordAffinityAttempt } = useGame();
      return (
        <div>
          <span data-testid="red-score">{user.affinityStats?.redScore ?? 0}</span>
          <span data-testid="blue-score">{user.affinityStats?.blueScore ?? 0}</span>
          <span data-testid="red-attempts">{user.affinityStats?.redAttempts ?? 0}</span>
          <span data-testid="blue-attempts">{user.affinityStats?.blueAttempts ?? 0}</span>
          <button
            type="button"
            data-testid="add-red-success"
            onClick={() => recordAffinityAttempt('red', true)}
          >
            Red Success
          </button>
          <button
            type="button"
            data-testid="add-blue-fail"
            onClick={() => recordAffinityAttempt('blue', false)}
          >
            Blue Fail
          </button>
        </div>
      );
    };

    it('properly records red and blue affinity attempts and scores', () => {
      render(
        <GameProvider>
          <TestAffinityHarness />
        </GameProvider>
      );

      expect(screen.getByTestId('red-score').textContent).toBe('0');
      expect(screen.getByTestId('blue-score').textContent).toBe('0');

      // Click Red Success (+10 score, +1 attempt)
      fireEvent.click(screen.getByTestId('add-red-success'));
      expect(screen.getByTestId('red-score').textContent).toBe('10');
      expect(screen.getByTestId('red-attempts').textContent).toBe('1');

      // Click Blue Fail (+0 score, +1 attempt)
      fireEvent.click(screen.getByTestId('add-blue-fail'));
      expect(screen.getByTestId('blue-score').textContent).toBe('0');
      expect(screen.getByTestId('blue-attempts').textContent).toBe('1');
    });

    it('renders Red vs Blue Affinity profile widget in ProfileView', () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          xp: 500,
          affinityStats: {
            redScore: 80,
            blueScore: 20,
            redAttempts: 8,
            blueAttempts: 3
          }
        })
      );

      render(
        <GameProvider>
          <ProfileView />
        </GameProvider>
      );

      expect(screen.getByText(/RED VS BLUE AFFINITY/i)).toBeDefined();
      expect(screen.getByText(/RED OPS \/\/ OFFENSIVE/i)).toBeDefined();
      expect(screen.getByText(/Уклон в атаку и разведку \(Red Team Affinity\)/i)).toBeDefined();
    });

    it('safely renders ProfileView with negative, partial or NaN corrupted affinity stats without crashing', () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          xp: 500,
          affinityStats: {
            redScore: -50,
            blueScore: 20,
            redAttempts: -2,
            blueAttempts: 'corrupt'
          }
        })
      );

      render(
        <GameProvider>
          <ProfileView />
        </GameProvider>
      );

      expect(screen.getByText(/RED VS BLUE AFFINITY/i)).toBeDefined();
      expect(screen.getAllByText(/0 XP \(0 попыток\)/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText(/20 XP \(0 попыток\)/i)).toBeDefined();
    });
  });

  // =========================================================================
  // 5. ROADMAPVIEW & SECTOR 1 CYAN GRID
  // =========================================================================
  describe('RoadmapView Sector 1 Cyan Grid & Gating', () => {
    it('shows lock notice on Sector 1 when Sector 0 is incomplete', () => {
      render(
        <GameProvider>
          <RoadmapView />
        </GameProvider>
      );

      const sec1Tab = screen.getByRole('button', { name: /SEC-1/i });
      fireEvent.click(sec1Tab);

      expect(screen.getByText(/ТРЕБУЕТСЯ: Завершить аттестацию по всем модулям Сектора 0/i)).toBeDefined();
      expect(screen.getByText(/МОДУЛЬ 6 \/\/ СЕКТОР 1/i)).toBeDefined();
      expect(screen.getByRole('button', { name: /M06/i })).toBeDefined();
    });

    it('renders fully unlocked M06..M10 panel when Sector 0 is completed', () => {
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

      render(
        <GameProvider>
          <RoadmapView />
        </GameProvider>
      );

      const sec1Tab = screen.getByRole('button', { name: /SEC-1/i });
      fireEvent.click(sec1Tab);

      expect(screen.getByText(/ДОСТУП РАЗБЛОКИРОВАН \/\/ СЕКТОР 1: СЕТЕВЫЕ ТЕХНОЛОГИИ/i)).toBeDefined();
      expect(screen.getByText(/ДОСТУП ПОЛУЧЕН: Сектор 0 успешно зачищен/i)).toBeDefined();
      expect(screen.getByText(/ПРОГРЕСС: 0 \/ 5 МОДУЛЕЙ/i)).toBeDefined();

      // Switch to M07
      const m07Btn = screen.getByRole('button', { name: /M07/i });
      fireEvent.click(m07Btn);
      expect(screen.getByText('IP-адресация, маски CIDR, NAT и протокол ARP')).toBeDefined();

      // Switch to M10
      const m10Btn = screen.getByRole('button', { name: /M10/i });
      fireEvent.click(m10Btn);
      expect(screen.getByText('Перехват трафика, пивотинг и операции Purple Team')).toBeDefined();
    });

    it('locks Sector 2 when Sector 0 is complete but Sector 1 is incomplete', () => {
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

      render(
        <GameProvider>
          <RoadmapView />
        </GameProvider>
      );

      const sec2Tab = screen.getByRole('button', { name: /SEC-2/i });
      expect(sec2Tab.className).toContain('cursor-pointer');

      fireEvent.click(sec2Tab);
      expect(screen.getByText(/СТАТУС: ЗАБЛОКИРОВАНО/i)).toBeDefined();
      expect(screen.getByText(/ТРЕБУЕТСЯ: Завершить аттестацию по всем модулям Сектора 1/i)).toBeDefined();
    });

    it('validates Sector 1 Boss Challenge questions in SECTORS_DATA', () => {
      const sec1 = SECTORS_DATA[1];
      expect(sec1.bossChallenge.questions.length).toBe(4);
      sec1.bossChallenge.questions.forEach((q) => {
        expect(q.options.length).toBe(4);
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(4);
        expect(q.explanation.length).toBeGreaterThan(20);
        expect(q.topicTags && q.topicTags.length).toBeGreaterThanOrEqual(1);
      });
    });
  });

  // =========================================================================
  // 6. BLITZ ARCADE SECTOR 1 POOLS
  // =========================================================================
  describe('Blitz Arcade Sector 1 Expansion', () => {
    it('verifies SECTOR_01_BLITZ_COMMANDS token assembly exact solvability', () => {
      expect(SECTOR_01_BLITZ_COMMANDS.length).toBe(10);
      SECTOR_01_BLITZ_COMMANDS.forEach((task) => {
        const requiredTokens = task.targetCommand.split(' ');
        const availableTokens = [...task.tokens];

        requiredTokens.forEach((reqTok) => {
          const index = availableTokens.indexOf(reqTok);
          expect(index).toBeGreaterThanOrEqual(0);
          availableTokens.splice(index, 1);
        });

        expect(task.targetCommand).toBe(task.targetCommand.trim());
        expect(task.minSector).toBe(1);
        expect(task.minModule).toBeGreaterThanOrEqual(6);
      });
    });

    it('verifies SECTOR_01_BLITZ_TRIVIA validity', () => {
      expect(SECTOR_01_BLITZ_TRIVIA.length).toBe(15);
      SECTOR_01_BLITZ_TRIVIA.forEach((q) => {
        expect(q.options.length).toBe(4);
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(4);
        expect(q.topicTags && q.topicTags.length).toBeGreaterThanOrEqual(1);
        expect(q.minSector).toBe(1);
      });
    });

    it('integrates Sector 1 commands and trivia into BlitzArcade pool when Sector 1 is unlocked', () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          xp: 2500,
          completedNodes: [
            'les_1_1',
            'les_1_2',
            'mod_01_need_for_cybersecurity',
            'mod_02_attacks_concepts_techniques',
            'mod_03_protecting_data_and_privacy',
            'mod_04_protecting_the_organization',
            'mod_05_legal_ethics_and_career'
          ]
        })
      );

      render(
        <GameProvider>
          <BlitzArcade />
        </GameProvider>
      );

      // Blitz menu is displayed
      expect(screen.getByText(/БЛИЦ-ТЕРМИНАЛ \/\/ МИНИ-ИГРЫ НА СКОРОСТЬ/i)).toBeDefined();
      expect(screen.getByText('CLI Speed Assembly')).toBeDefined();
      expect(screen.getByText('Cyber Blitz Sprint')).toBeDefined();
    });

    it('unlocks Sector 1 Blitz pool when user completed nodes contains module_06_quiz or les_10_1', () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          xp: 1500,
          completedNodes: [
            'les_1_1',
            'les_1_2',
            'module_06_quiz'
          ]
        })
      );

      render(
        <GameProvider>
          <BlitzArcade />
        </GameProvider>
      );

      expect(screen.getByText(/БЛИЦ-ТЕРМИНАЛ \/\/ МИНИ-ИГРЫ НА СКОРОСТЬ/i)).toBeDefined();
    });
  });

  // =========================================================================
  // 7. STORAGE CLOUD SYNC WITH AFFINITY TELEMETRY
  // =========================================================================
  describe('Storage Cloud Sync with Affinity Telemetry (storage.ts)', () => {
    it('syncUserProgressWithCloud merges affinityStats taking max of red/blue scores and attempts', async () => {
      const mockCloudUser: Partial<UserProfile> = {
        xp: 600,
        completedNodes: ['les_1_1', 'les_6_1'],
        affinityStats: {
          redScore: 50,
          blueScore: 30,
          redAttempts: 5,
          blueAttempts: 4
        }
      };

      (window as unknown as { Telegram?: unknown }).Telegram = {
        WebApp: {
          initData: 'query_id=auth_valid',
          isVersionAtLeast: () => true,
          CloudStorage: {
            getItem: vi.fn((_key: string, cb: (err: Error | null, val: string) => void) => {
              cb(null, JSON.stringify({ user: mockCloudUser }));
            }),
            setItem: vi.fn()
          }
        }
      };

      const localUser: UserProfile = {
        id: 'u_sync',
        username: 'OPERATOR',
        xp: 400,
        rank: 'Script Kiddie',
        lives: 5,
        maxLives: 5,
        streak: 2,
        lastActiveDate: '2026-11-01',
        completedNodes: ['les_1_1'],
        completedCases: [],
        solvedBlitzCount: 0,
        savedReports: [],
        unlockedBadges: [],
        soundEnabled: true,
        theme: 'cyan',
        claimedRewards: [],
        affinityStats: {
          redScore: 20,
          blueScore: 70,
          redAttempts: 2,
          blueAttempts: 7
        }
      };

      const merged = await syncUserProgressWithCloud('cz_sync_test_key', localUser);
      expect(merged).not.toBeNull();
      expect(merged?.affinityStats?.redScore).toBe(50); // cloud (50) > local (20)
      expect(merged?.affinityStats?.blueScore).toBe(70); // local (70) > cloud (30)
      expect(merged?.affinityStats?.redAttempts).toBe(5); // cloud (5) > local (2)
      expect(merged?.affinityStats?.blueAttempts).toBe(7); // local (7) > cloud (4)
    });
  });

  // =========================================================================
  // 8. UX HOTFIX & CONSISTENCY TESTS
  // =========================================================================
  describe('Sector 1 UX Desync Hotfixes', () => {
    it('verifies 1-indexed line references in LogInspectorLab explanations match terminal display numbers', () => {
      const casesToCheck = [
        { mod: MODULE_06_DATA, caseId: 'm6_log_1', expectedLineStr: '04' },
        { mod: MODULE_06_DATA, caseId: 'm6_log_4', expectedLineStr: '06' },
        { mod: MODULE_07_DATA, caseId: 'm7_log_2', expectedLineStr: '04' },
        { mod: MODULE_07_DATA, caseId: 'm7_log_3', expectedLineStr: '03' },
        { mod: MODULE_08_DATA, caseId: 'm8_log_1', expectedLineStr: '04' },
        { mod: MODULE_08_DATA, caseId: 'm8_log_3', expectedLineStr: '05' },
        { mod: MODULE_09_DATA, caseId: 'm9_log_1', expectedLineStr: '06' },
        { mod: MODULE_09_DATA, caseId: 'm9_log_2', expectedLineStr: '04' },
        { mod: MODULE_09_DATA, caseId: 'm9_log_3', expectedLineStr: '08' },
        { mod: MODULE_09_DATA, caseId: 'm9_log_4', expectedLineStr: '04' },
        { mod: MODULE_10_DATA, caseId: 'm10_log_1', expectedLineStr: '04' },
        { mod: MODULE_10_DATA, caseId: 'm10_log_3', expectedLineStr: '03' },
        { mod: MODULE_10_DATA, caseId: 'm10_log_4', expectedLineStr: '05' }
      ];

      for (const item of casesToCheck) {
        const interactive = item.mod.lessons
          .map((l) => l.interactive)
          .find((i) => i?.type === 'log_inspector' && i.cases.some((c) => c.caseId === item.caseId));
        expect(interactive).toBeDefined();
        if (interactive?.type !== 'log_inspector') throw new Error('Expected log_inspector');
        const c = interactive.cases.find((caseItem) => caseItem.caseId === item.caseId)!;
        expect(c).toBeDefined();
        const expectedNum = c.targetLineIndex + 1;
        const expectedPadded = String(expectedNum).padStart(2, '0');
        expect(expectedPadded).toBe(item.expectedLineStr);
        expect(c.explanation).toMatch(new RegExp(`(?:Строка|строке)\\s+${expectedPadded}`, 'i'));
      }

      // Exhaustive scan across ALL 20 cases of M06..M10 to ensure zero outdated line references exist
      const allSector1Modules = [MODULE_06_DATA, MODULE_07_DATA, MODULE_08_DATA, MODULE_09_DATA, MODULE_10_DATA];
      for (const mod of allSector1Modules) {
        for (const lesson of mod.lessons) {
          if (lesson.interactive?.type === 'log_inspector') {
            for (const labCase of lesson.interactive.cases) {
              const lineRefs = [...labCase.explanation.matchAll(/(?:строк[аеиуыо]?|line)\s*(\d+)/gi)];
              for (const ref of lineRefs) {
                const mentionedNumber = parseInt(ref[1], 10);
                const expected1Indexed = labCase.targetLineIndex + 1;
                expect(mentionedNumber).toBe(expected1Indexed);
              }
            }
          }
        }
      }
    });

    it('Dashboard displays adaptive mode for Sector 0 when Sector 1 is locked, and Sector 0 + Sector 1 when unlocked', async () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          xp: 100,
          completedNodes: ['les_1_1']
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

      expect(screen.getByText(/РЕЖИМ: АДАПТИВНЫЙ ПОД СЕКТОР 0/i)).toBeDefined();
      view.unmount();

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

      await act(async () => {
        view = render(
          <GameProvider>
            <Dashboard />
          </GameProvider>
        );
      });

      expect(screen.getByText(/РЕЖИМ: СЕКТОР 0 \+ СЕКТОР 1 \(NETWORKING\)/i)).toBeDefined();
      view.unmount();

      // Also verify alternative completion with module_5_quiz alias unlocks Sector 1
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          xp: 2500,
          completedNodes: ['module_5_quiz']
        })
      );

      await act(async () => {
        view = render(
          <GameProvider>
            <Dashboard />
          </GameProvider>
        );
      });

      expect(screen.getByText(/РЕЖИМ: СЕКТОР 0 \+ СЕКТОР 1 \(NETWORKING\)/i)).toBeDefined();
      view.unmount();
    });

    it('Dashboard handleStartNode routes to activeSectorId = 1 when Sector 1 is the active module', async () => {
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

      const TestWatcher = () => {
        const { activeSectorId, currentView, activeNodeId } = useGame();
        return (
          <div>
            <div data-testid="sector-id">{activeSectorId}</div>
            <div data-testid="current-view">{currentView}</div>
            <div data-testid="active-node-id">{activeNodeId}</div>
            <Dashboard />
          </div>
        );
      };

      let view: any;
      await act(async () => {
        view = render(
          <GameProvider>
            <TestWatcher />
          </GameProvider>
        );
      });

      const continueBtn = screen.getByRole('button', { name: /ПРОДОЛЖИТЬ ОПЕРАЦИЮ/i });
      await act(async () => {
        fireEvent.click(continueBtn);
      });

      expect(screen.getByTestId('sector-id').textContent).toBe('1');
      expect(screen.getByTestId('current-view').textContent).toBe('lesson');
      expect(screen.getByTestId('active-node-id').textContent).toBe('les_6_1');
      view.unmount();
    });

    it('BlitzArcade displays updated pool badge when Sector 1 is unlocked', async () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          xp: 2500,
          completedNodes: [
            'les_1_1',
            'les_1_2',
            'mod_01_need_for_cybersecurity',
            'mod_02_attacks_concepts_techniques',
            'mod_03_protecting_data_and_privacy',
            'mod_04_protecting_the_organization',
            'mod_05_legal_ethics_and_career'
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

      // Verify exact count format: 41 questions (26 Sector 0 + 15 Sector 1), 22 commands (12 Sector 0 + 10 Sector 1)
      expect(screen.getByText(/АКТИВНЫЙ ПУЛ: СЕКТОР 0 \+ СЕКТОР 1 \(41 вопр\., 22 ком\.\)/i)).toBeDefined();
      view.unmount();

      // Test edge case: Sector 1 unlocked with only mod_05 node (without explicit mod_01 in completedNodes)
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          xp: 2000,
          completedNodes: ['mod_05_legal_ethics_and_career']
        })
      );

      await act(async () => {
        view = render(
          <GameProvider>
            <BlitzArcade />
          </GameProvider>
        );
      });

      expect(screen.getByText(/АКТИВНЫЙ ПУЛ: СЕКТОР 0 \+ СЕКТОР 1 \(41 вопр\., 22 ком\.\)/i)).toBeDefined();
      view.unmount();
    });
  });
});
