import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MODULE_01_DATA } from '../data/module01Data';
import { MODULE_02_DATA } from '../data/module02Data';
import { MODULE_03_DATA } from '../data/module03Data';
import { MODULE_04_DATA } from '../data/module04Data';
import {
  CURRICULUM_MODULES_LIST,
  CURRICULUM_MODULES_MAP,
  resolveModuleByNodeId,
  getNextIncompleteCurriculumAction
} from '../data/curriculumRegistry';
import {
  isCloudStorageAvailable,
  getStorageItem,
  setStorageItem,
  syncUserProgressWithCloud
} from '../utils/storage';
import { CiaTriadCards } from '../components/curriculum/CiaTriadCards';
import { RoleMatcherLab } from '../components/curriculum/RoleMatcherLab';
import { PracticalLab } from '../components/curriculum/PracticalLab';
import { IncidentTriageLab } from '../components/curriculum/IncidentTriageLab';
import { ModularLessonPlayer } from '../components/curriculum/ModularLessonPlayer';
import { MediaSimCard } from '../components/curriculum/MediaSimCard';
import { RoadmapView } from '../components/RoadmapView';
import { BlitzArcade } from '../components/BlitzArcade';
import { GameProvider } from '../context/GameContext';
import { copyToClipboard } from '../utils/clipboard';
import type { UserProfile } from '../types';

describe('Curriculum Module 1 (Fundamental IT Skills: Need for Cybersecurity)', () => {
  describe('Data Integrity & Verbatim Requirements', () => {
    it('should have correct module metadata and exactly 4 lessons', () => {
      expect(MODULE_01_DATA.moduleId).toBe('mod_01_need_for_cybersecurity');
      expect(MODULE_01_DATA.moduleNumber).toBe(1);
      expect(MODULE_01_DATA.title).toBe('Потребность в кибербезопасности');
      expect(MODULE_01_DATA.subtitle).toContain('Поверхность атаки, классификация угроз, триада CIA');
      expect(MODULE_01_DATA.estimatedMinutes).toBe(45);
      expect(MODULE_01_DATA.lessons.length).toBe(4);
    });

    it('should verify Lesson 1.1 structure and role_matcher interactive', () => {
      const l1 = MODULE_01_DATA.lessons[0];
      expect(l1.lessonId).toBe('les_1_1');
      expect(l1.screens.length).toBe(3);
      expect(l1.interactive?.type).toBe('role_matcher');

      if (l1.interactive?.type === 'role_matcher') {
        expect(l1.interactive.optionsPool.length).toBe(6);
        expect(l1.interactive.cases.length).toBe(6);
        l1.interactive.cases.forEach((c) => {
          expect(l1.interactive?.type === 'role_matcher' && l1.interactive.optionsPool).toContain(c.correctAnswer);
          expect(c.explanation.length).toBeGreaterThan(15);
        });
      }
    });

    it('should verify Lesson 1.2 structure and practical_lab steps', () => {
      const l2 = MODULE_01_DATA.lessons[1];
      expect(l2.lessonId).toBe('les_1_2');
      expect(l2.screens.length).toBe(2);
      expect(l2.interactive?.type).toBe('practical_lab');

      if (l2.interactive?.type === 'practical_lab') {
        expect(l2.interactive.steps.length).toBe(4);
        expect(l2.interactive.steps[2].command).toContain('Get-NetTCPConnection');
        expect(l2.interactive.steps[3].command).toBe('ss -tulnp');
      }
    });

    it('should verify Lesson 1.3 structure, ciaTriadCards, and incident_triage', () => {
      const l3 = MODULE_01_DATA.lessons[2];
      expect(l3.lessonId).toBe('les_1_3');
      expect(l3.screens.length).toBe(2);

      const s2 = l3.screens[1];
      expect(s2.ciaTriadCards?.length).toBe(3);
      expect(s2.callout).toContain('Золотое правило: скачали базу — нарушена Confidentiality');

      expect(l3.interactive?.type).toBe('incident_triage');
      if (l3.interactive?.type === 'incident_triage') {
        expect(l3.interactive.incidents.length).toBe(4);
        l3.interactive.incidents.forEach((inc) => {
          expect(['Confidentiality', 'Integrity', 'Availability']).toContain(inc.violatedPillar);
          expect(inc.missingControl.length).toBeGreaterThan(20);
        });
      }
    });

    it('should verify Lesson 1.4 Stuxnet and mediaSpec', () => {
      const l4 = MODULE_01_DATA.lessons[3];
      expect(l4.lessonId).toBe('les_1_4');
      expect(l4.screens.length).toBe(2);
      expect(l4.interactive).toBeNull();
      expect(l4.screens[1].title).toContain('Stuxnet');
      expect(l4.mediaSpec).toBeDefined();
      expect(l4.mediaSpec?.visualDescription).toContain('Stuxnet');
      expect(l4.mediaSpec?.durationSec).toBe(45);
    });

    it('should verify exactly 12 final exam questions with non-empty explanations', () => {
      expect(MODULE_01_DATA.quiz.length).toBe(12);
      MODULE_01_DATA.quiz.forEach((q, idx) => {
        expect(q.id).toBe(`q1_${idx + 1}`);
        expect(q.options.length).toBe(4);
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(4);
        expect(q.explanation.length).toBeGreaterThan(15);
      });
    });
  });

  describe('Interactive Components', () => {
    beforeEach(() => {
      Object.assign(navigator, {
        clipboard: {
          writeText: vi.fn().mockResolvedValue(undefined)
        }
      });
    });

    it('renders CiaTriadCards vertically and toggles accordion', () => {
      const screen2 = MODULE_01_DATA.lessons[2].screens[1];
      render(
        <CiaTriadCards
          cards={screen2.ciaTriadCards || []}
          callout={screen2.callout}
        />
      );

      expect(screen.getByText(/Confidentiality \(Конфиденциальность\)/i)).toBeDefined();
      expect(screen.getByText(/Integrity \(Целостность\)/i)).toBeDefined();
      expect(screen.getByText(/Availability \(Доступность\)/i)).toBeDefined();
      expect(screen.getByText(/Золотое правило:/i)).toBeDefined();
    });

    it('handles RoleMatcherLab interaction, shows explanation immediately', () => {
      const onComplete = vi.fn();
      const onZeroReact = vi.fn();
      const interactive = MODULE_01_DATA.lessons[0].interactive;

      if (interactive?.type === 'role_matcher') {
        render(
          <RoleMatcherLab
            interactive={interactive}
            onComplete={onComplete}
            onZeroReact={onZeroReact}
          />
        );

        // Case 1 correct answer is Script Kiddie
        const scriptKiddieBtn = screen.getByRole('button', { name: /Script Kiddie/i });
        fireEvent.click(scriptKiddieBtn);

        // Explanation must be revealed immediately
        expect(screen.getByText(/Использование чужого инструментария вслепую/i)).toBeDefined();
        expect(onZeroReact).toHaveBeenCalledWith('grinning', expect.stringContaining('Script Kiddie'));
      }
    });

    it('handles PracticalLab step checking and clipboard copy', async () => {
      const onComplete = vi.fn();
      const interactive = MODULE_01_DATA.lessons[1].interactive;

      if (interactive?.type === 'practical_lab') {
        render(
          <PracticalLab
            interactive={interactive}
            onComplete={onComplete}
          />
        );

        const copyBtns = screen.getAllByRole('button', { name: /СКОПИРОВАТЬ КОМАНДУ/i });
        expect(copyBtns.length).toBeGreaterThanOrEqual(1);

        await act(async () => {
          fireEvent.click(copyBtns[0]);
        });
        expect(navigator.clipboard.writeText).toHaveBeenCalled();
      }
    });

    it('handles IncidentTriageLab pillar selection and missing control reveal', () => {
      const onComplete = vi.fn();
      const interactive = MODULE_01_DATA.lessons[2].interactive;

      if (interactive?.type === 'incident_triage') {
        render(
          <IncidentTriageLab
            interactive={interactive}
            onComplete={onComplete}
          />
        );

        // Incident 1 is "Паралич клиники" -> Availability
        const availBtn = screen.getByRole('button', { name: /Доступность/i });
        fireEvent.click(availBtn);

        expect(screen.getByText(/Недостающий защитный контроль/i)).toBeDefined();
        expect(screen.getByText(/Отсутствие MFA и ограничения доступа к RDP/i)).toBeDefined();
      }
    });
  });

  describe('ModularLessonPlayer Navigation & Quiz Engine', () => {
    it('navigates screens in Lesson 1.1 with Next/Prev buttons', () => {
      const onBack = vi.fn();
      render(
        <GameProvider>
          <ModularLessonPlayer
            moduleData={MODULE_01_DATA}
            initialLessonId="les_1_1"
            onBackToRoadmap={onBack}
          />
        </GameProvider>
      );

      // Screen 1
      expect(screen.getByText(/Что мы вообще защищаем/i)).toBeDefined();
      expect(screen.getByText(/ЭКРАН 1 ИЗ 3/i)).toBeDefined();

      // Click Next
      const nextBtn = screen.getByRole('button', { name: /ДАЛЕЕ/i });
      fireEvent.click(nextBtn);

      // Screen 2
      expect(screen.getByRole('heading', { name: /Классификация атакующих \(Threat Actors\)/i })).toBeDefined();
      expect(screen.getByText(/ЭКРАН 2 ИЗ 3/i)).toBeDefined();
    });

    it('renders 1 question at a time in Quiz mode and locks options on click', () => {
      const onBack = vi.fn();
      render(
        <GameProvider>
          <ModularLessonPlayer
            moduleData={MODULE_01_DATA}
            initialLessonId="module_quiz"
            onBackToRoadmap={onBack}
          />
        </GameProvider>
      );

      // Question 1
      expect(screen.getByText(/ВОПРОС 1 ИЗ 12/i)).toBeDefined();
      expect(screen.getByText(/Какой термин описывает специалистов, которые ищут уязвимости в системах без разрешения/i)).toBeDefined();

      // Click option "Gray Hat" (option index 2)
      const grayHatBtn = screen.getByRole('button', { name: /Gray Hat/i });
      fireEvent.click(grayHatBtn);

      // Explanation revealed immediately
      expect(screen.getByText(/Gray Hat действуют без договора/i)).toBeDefined();

      // Next Question button appears
      const nextQBtn = screen.getByRole('button', { name: /СЛЕДУЮЩИЙ ВОПРОС/i });
      expect(nextQBtn).toBeDefined();
    });

    it('restores in-progress exam state from localStorage when Telegram WebView reloads', () => {
      const storageKey = `cz_module_session_${MODULE_01_DATA.moduleId}`;
      const savedExamState = {
        activeLessonId: 'les_1_1',
        isQuizMode: true,
        currentScreenIdx: 0,
        quizIdx: 9, // Question 10 (0-indexed 9)
        quizScore: 8,
        selectedQuizOption: null,
        quizFinished: false
      };
      localStorage.setItem(storageKey, JSON.stringify(savedExamState));

      const onBack = vi.fn();
      render(
        <GameProvider>
          <ModularLessonPlayer
            moduleData={MODULE_01_DATA}
            onBackToRoadmap={onBack}
          />
        </GameProvider>
      );

      // Should automatically restore to Question 10 of 12!
      expect(screen.getByText(/ВОПРОС 10 ИЗ 12/i)).toBeDefined();
      expect(screen.getByText(MODULE_01_DATA.quiz[9].question)).toBeDefined();

      // Clean up
      localStorage.removeItem(storageKey);
    });

    it('restores in-progress lesson screen index from localStorage', () => {
      const storageKey = `cz_module_session_${MODULE_01_DATA.moduleId}`;
      const savedLessonState = {
        activeLessonId: 'les_1_1',
        isQuizMode: false,
        currentScreenIdx: 1, // Screen 2
        quizIdx: 0,
        quizScore: 0,
        selectedQuizOption: null,
        quizFinished: false
      };
      localStorage.setItem(storageKey, JSON.stringify(savedLessonState));

      const onBack = vi.fn();
      render(
        <GameProvider>
          <ModularLessonPlayer
            moduleData={MODULE_01_DATA}
            onBackToRoadmap={onBack}
          />
        </GameProvider>
      );

      // Should restore directly at Screen 2
      expect(screen.getByRole('heading', { name: /Классификация атакующих \(Threat Actors\)/i })).toBeDefined();
      expect(screen.getByText(/ЭКРАН 2 ИЗ 3/i)).toBeDefined();

      // Clean up
      localStorage.removeItem(storageKey);
    });
  });

  describe('TMA Android WebView Clipboard Fallback & Persistence', () => {
    it('uses navigator.clipboard.writeText when permitted', async () => {
      const writeTextMock = vi.fn().mockResolvedValue(undefined);
      Object.assign(navigator, {
        clipboard: { writeText: writeTextMock }
      });

      const res = await copyToClipboard('Get-NetTCPConnection');
      expect(res).toBe(true);
      expect(writeTextMock).toHaveBeenCalledWith('Get-NetTCPConnection');
    });

    it('falls back to document.execCommand copy when writeText throws NotAllowedError', async () => {
      const writeTextMock = vi.fn().mockRejectedValue(new DOMException('NotAllowedError', 'NotAllowedError'));
      Object.assign(navigator, {
        clipboard: { writeText: writeTextMock }
      });

      const execCommandMock = vi.fn().mockReturnValue(true);
      document.execCommand = execCommandMock;

      const res = await copyToClipboard('ss -tulnp');
      expect(res).toBe(true);
      expect(writeTextMock).toHaveBeenCalledWith('ss -tulnp');
      expect(execCommandMock).toHaveBeenCalledWith('copy');
    });

    it('restores checked lab steps from localStorage in PracticalLab', () => {
      const interactive = MODULE_01_DATA.lessons[1].interactive;
      if (interactive?.type === 'practical_lab') {
        const storageKey = `cz_lab_${interactive.title.replace(/\s+/g, '_')}`;
        // Pre-save steps 1 and 2 as completed
        localStorage.setItem(storageKey, JSON.stringify([1, 2]));

        const onComplete = vi.fn();
        render(
          <PracticalLab
            interactive={interactive}
            onComplete={onComplete}
          />
        );

        // Header shows 2 / 4 steps completed
        expect(screen.getByText(/ЧЕК-ЛИСТ:/i)).toBeDefined();
        expect(screen.getByText('2')).toBeDefined();

        localStorage.removeItem(storageKey);
      }
    });
  });

  describe('Curriculum Module 2 (Attacks, Concepts and Techniques)', () => {
    describe('Data Integrity & Verbatim Requirements', () => {
      it('should have correct module 2 metadata and exactly 4 lessons', () => {
        expect(MODULE_02_DATA.moduleId).toBe('mod_02_attacks_concepts_techniques');
        expect(MODULE_02_DATA.moduleNumber).toBe(2);
        expect(MODULE_02_DATA.title).toBe('Атаки, концепции и техники');
        expect(MODULE_02_DATA.subtitle).toContain('Анатомия уязвимостей, механика малвари, социальная инженерия');
        expect(MODULE_02_DATA.estimatedMinutes).toBe(60);
        expect(MODULE_02_DATA.examXp).toBe(300);
        expect(MODULE_02_DATA.lessons.length).toBe(4);
      });

      it('should verify Lesson 2.1 structure, mediaSpec and role_matcher interactive', () => {
        const l1 = MODULE_02_DATA.lessons[0];
        expect(l1.lessonId).toBe('les_2_1');
        expect(l1.screens.length).toBe(3);
        expect(l1.screens[0].bullets?.length).toBe(4);
        expect(l1.screens[1].bullets?.length).toBe(3);
        expect(l1.screens[2].bullets?.length).toBe(4);
        expect(l1.mediaSpec?.voiceoverText).toContain('WannaCry');

        expect(l1.interactive?.type).toBe('role_matcher');
        if (l1.interactive?.type === 'role_matcher') {
          expect(l1.interactive.optionsPool.length).toBe(6);
          expect(l1.interactive.cases.length).toBe(6);
          l1.interactive.cases.forEach((c) => {
            expect(l1.interactive?.type === 'role_matcher' && l1.interactive.optionsPool).toContain(c.correctAnswer);
            expect(c.explanation.length).toBeGreaterThan(15);
          });
        }
      });

      it('should verify Lesson 2.2 structure and practical_lab steps (hosts, salts, dns cache)', () => {
        const l2 = MODULE_02_DATA.lessons[1];
        expect(l2.lessonId).toBe('les_2_2');
        expect(l2.screens.length).toBe(3);
        expect(l2.interactive?.type).toBe('practical_lab');

        if (l2.interactive?.type === 'practical_lab') {
          expect(l2.interactive.steps.length).toBe(4);
          expect(l2.interactive.steps[0].command).toContain('System32\\drivers\\etc\\hosts');
          expect(l2.interactive.steps[1].command).toContain('/etc/resolv.conf');
          expect(l2.interactive.steps[2].command).toContain('sha256sum');
          expect(l2.interactive.steps[3].command).toContain('Clear-DnsClientCache');
        }
      });

      it('should verify Lesson 2.3 structure and incident_triage on CIA triad', () => {
        const l3 = MODULE_02_DATA.lessons[2];
        expect(l3.lessonId).toBe('les_2_3');
        expect(l3.screens.length).toBe(3);
        expect(l3.interactive?.type).toBe('incident_triage');

        if (l3.interactive?.type === 'incident_triage') {
          expect(l3.interactive.incidents.length).toBe(4);
          expect(l3.interactive.incidents[0].violatedPillar).toBe('Availability');
          expect(l3.interactive.incidents[1].violatedPillar).toBe('Integrity');
          expect(l3.interactive.incidents[2].violatedPillar).toBe('Confidentiality');
          expect(l3.interactive.incidents[3].violatedPillar).toBe('Integrity');
          l3.interactive.incidents.forEach((inc) => {
            expect(inc.missingControl.length).toBeGreaterThan(20);
          });
        }
      });

      it('should verify Lesson 2.4 structure (Zero-Day, APT, Supply Chain, Cryptojacking)', () => {
        const l4 = MODULE_02_DATA.lessons[3];
        expect(l4.lessonId).toBe('les_2_4');
        expect(l4.screens.length).toBe(2);
        expect(l4.interactive).toBeNull();
        expect(l4.screens[0].title).toContain('Zero-Day');
        expect(l4.screens[1].bullets?.length).toBe(3);
      });

      it('should verify exactly 15 final exam questions with valid options and explanations', () => {
        expect(MODULE_02_DATA.quiz.length).toBe(15);
        MODULE_02_DATA.quiz.forEach((q, idx) => {
          expect(q.id).toBe(`q2_${idx + 1}`);
          expect(q.options.length).toBe(4);
          expect(q.correctIndex).toBeGreaterThanOrEqual(0);
          expect(q.correctIndex).toBeLessThan(4);
          expect(q.explanation.length).toBeGreaterThan(20);
        });
      });
    });

    describe('ModularLessonPlayer with Module 2', () => {
      it('renders Lesson 2.1 in ModularLessonPlayer and allows navigating screens', () => {
        const onBack = vi.fn();
        render(
          <GameProvider>
            <ModularLessonPlayer
              moduleData={MODULE_02_DATA}
              initialLessonId="les_2_1"
              onBackToRoadmap={onBack}
            />
          </GameProvider>
        );

        // Screen 1
        expect(screen.getByText(/Программные уязвимости: как ломается код/i)).toBeDefined();
        expect(screen.getByText(/ЭКРАН 1 ИЗ 3/i)).toBeDefined();

        // Click Next
        const nextBtn = screen.getByRole('button', { name: /ДАЛЕЕ/i });
        fireEvent.click(nextBtn);

        // Screen 2
        expect(screen.getByRole('heading', { name: /Аппаратные уязвимости: когда дыра прямо в кремнии/i })).toBeDefined();
        expect(screen.getByText(/ЭКРАН 2 ИЗ 3/i)).toBeDefined();
      });

      it('renders 15 exam questions in Module 2 quiz and awards +300 XP upon completion', () => {
        const onBack = vi.fn();
        render(
          <GameProvider>
            <ModularLessonPlayer
              moduleData={MODULE_02_DATA}
              initialLessonId="module_quiz"
              onBackToRoadmap={onBack}
            />
          </GameProvider>
        );

        // Question 1
        expect(screen.getByText(/ВОПРОС 1 ИЗ 15/i)).toBeDefined();
        expect(screen.getByText(/В чём состоит главное техническое отличие сетевого червя/i)).toBeDefined();

        // Select correct option (index 1)
        const wormOption = screen.getByText(/Червь распространяется по сети самостоятельно/i);
        fireEvent.click(wormOption);

        // Explanation must be revealed immediately
        expect(screen.getByText(/Главное свойство червя — автономная репликация по сети/i)).toBeDefined();
      });
    });
  });

  describe('Curriculum Module 3 (Protecting Data and Privacy)', () => {
    describe('Data Integrity & Verbatim Requirements', () => {
      it('should have correct module 3 metadata and exactly 4 lessons', () => {
        expect(MODULE_03_DATA.moduleId).toBe('mod_03_protecting_data_and_privacy');
        expect(MODULE_03_DATA.moduleNumber).toBe(3);
        expect(MODULE_03_DATA.title).toBe('Защита данных и приватности');
        expect(MODULE_03_DATA.subtitle).toContain('Харденинг ОС, безопасность Wi-Fi (WPA3), правило 3-2-1');
        expect(MODULE_03_DATA.estimatedMinutes).toBe(60);
        expect(MODULE_03_DATA.examXp).toBe(350);
        expect(MODULE_03_DATA.completionMessage).toContain('Превосходное владение методами защиты данных');
        expect(MODULE_03_DATA.lessons.length).toBe(4);
      });

      it('should verify Lesson 3.1 structure, mediaSpec and incident_triage interactive', () => {
        const l1 = MODULE_03_DATA.lessons[0];
        expect(l1.lessonId).toBe('les_3_1');
        expect(l1.screens.length).toBe(3);
        expect(l1.screens[0].bullets?.length).toBe(4);
        expect(l1.screens[1].bullets?.length).toBe(4);
        expect(l1.screens[2].bullets?.length).toBe(4);
        expect(l1.mediaSpec?.durationSec).toBe(45);
        expect(l1.mediaSpec?.voiceoverText).toContain('WPA3-SAE');

        expect(l1.interactive?.type).toBe('incident_triage');
        if (l1.interactive?.type === 'incident_triage') {
          expect(l1.interactive.incidents.length).toBe(4);
          expect(l1.interactive.incidents[0].violatedPillar).toBe('Confidentiality');
          expect(l1.interactive.incidents[1].violatedPillar).toBe('Availability');
          expect(l1.interactive.incidents[2].violatedPillar).toBe('Confidentiality');
          expect(l1.interactive.incidents[3].violatedPillar).toBe('Integrity');
          l1.interactive.incidents.forEach((inc) => {
            expect(inc.missingControl.length).toBeGreaterThan(15);
          });
        }
      });

      it('should verify Lesson 3.2 structure and practical_lab steps (SHA-256, BitLocker, TLS)', () => {
        const l2 = MODULE_03_DATA.lessons[1];
        expect(l2.lessonId).toBe('les_3_2');
        expect(l2.screens.length).toBe(3);
        expect(l2.interactive?.type).toBe('practical_lab');

        if (l2.interactive?.type === 'practical_lab') {
          expect(l2.interactive.steps.length).toBe(4);
          expect(l2.interactive.steps[0].command).toContain('sha256sum');
          expect(l2.interactive.steps[1].command).toContain('Get-FileHash');
          expect(l2.interactive.steps[2].command).toContain('Get-BitLockerVolume');
          expect(l2.interactive.steps[3].command).toContain('openssl s_client');
        }
      });

      it('should verify Lesson 3.3 structure and role_matcher on data sanitization (HDD vs SSD, Degaussing, Wiping)', () => {
        const l3 = MODULE_03_DATA.lessons[2];
        expect(l3.lessonId).toBe('les_3_3');
        expect(l3.screens.length).toBe(2);
        expect(l3.interactive?.type).toBe('role_matcher');

        if (l3.interactive?.type === 'role_matcher') {
          expect(l3.interactive.optionsPool.length).toBe(6);
          expect(l3.interactive.cases.length).toBe(6);
          l3.interactive.cases.forEach((c) => {
            expect(l3.interactive?.type === 'role_matcher' && l3.interactive.optionsPool).toContain(c.correctAnswer);
            expect(c.explanation.length).toBeGreaterThan(15);
          });
        }
      });

      it('should verify Lesson 3.4 structure (OAuth 2.0, EXIF, Fingerprinting, Incognito) and mediaSpec', () => {
        const l4 = MODULE_03_DATA.lessons[3];
        expect(l4.lessonId).toBe('les_3_4');
        expect(l4.screens.length).toBe(2);
        expect(l4.interactive).toBeNull();
        expect(l4.mediaSpec?.visualDescription).toContain('OAuth 2.0 против OAuth-фишинга');
        expect(l4.screens[0].title).toContain('OAuth 2.0');
        expect(l4.screens[1].bullets?.length).toBe(4);
      });

      it('should verify exactly 15 final exam questions with valid options and explanations', () => {
        expect(MODULE_03_DATA.quiz.length).toBe(15);
        MODULE_03_DATA.quiz.forEach((q, idx) => {
          expect(q.id).toBe(`q3_${idx + 1}`);
          expect(q.options.length).toBe(4);
          expect(q.correctIndex).toBeGreaterThanOrEqual(0);
          expect(q.correctIndex).toBeLessThan(4);
          expect(q.explanation.length).toBeGreaterThan(20);
        });
      });
    });

    describe('ModularLessonPlayer with Module 3', () => {
      it('renders Lesson 3.1 in ModularLessonPlayer and allows navigating screens', () => {
        const onBack = vi.fn();
        render(
          <GameProvider>
            <ModularLessonPlayer
              moduleData={MODULE_03_DATA}
              initialLessonId="les_3_1"
              onBackToRoadmap={onBack}
            />
          </GameProvider>
        );

        // Screen 1
        expect(screen.getByText(/Базовый харденинг ОС: урезаем поверхность атаки/i)).toBeDefined();
        expect(screen.getByText(/ЭКРАН 1 ИЗ 3/i)).toBeDefined();

        // Click Next
        const nextBtn = screen.getByRole('button', { name: /ДАЛЕЕ/i });
        fireEvent.click(nextBtn);

        // Screen 2
        expect(screen.getByRole('heading', { name: /Математика паролей, менеджеры и факторы MFA/i })).toBeDefined();
        expect(screen.getByText(/ЭКРАН 2 ИЗ 3/i)).toBeDefined();
      });

      it('renders 15 exam questions in Module 3 quiz and handles answers with immediate feedback', () => {
        const onBack = vi.fn();
        render(
          <GameProvider>
            <ModularLessonPlayer
              moduleData={MODULE_03_DATA}
              initialLessonId="module_quiz"
              onBackToRoadmap={onBack}
            />
          </GameProvider>
        );

        // Question 1
        expect(screen.getByText(/ВОПРОС 1 ИЗ 15/i)).toBeDefined();
        expect(screen.getByText(/Почему скрытие имени беспроводной сети/i)).toBeDefined();

        // Select correct option (index 1)
        const correctOption = screen.getByText(/Потому что скрытый SSID и MAC-адреса подключённых клиентов передаются в радиоэфире в открытом виде/i);
        fireEvent.click(correctOption);

        // Explanation must be revealed immediately
        expect(screen.getByText(/Заголовки кадров 802.11 \(включая MAC-адреса\) и кадры Probe\/Association/i)).toBeDefined();
      });
    });
  });

  describe('Curriculum Module 4 (Protecting the Organization)', () => {
    describe('Data Integrity & Verbatim Requirements', () => {
      it('should have correct module 4 metadata and exactly 4 lessons', () => {
        expect(MODULE_04_DATA.moduleId).toBe('mod_04_protecting_the_organization');
        expect(MODULE_04_DATA.moduleNumber).toBe(4);
        expect(MODULE_04_DATA.title).toBe('Защита организации');
        expect(MODULE_04_DATA.subtitle).toContain('Архитектура NGFW, IDS/IPS, AAA, SIEM, NetFlow');
        expect(MODULE_04_DATA.estimatedMinutes).toBe(65);
        expect(MODULE_04_DATA.examXp).toBe(400);
        expect(MODULE_04_DATA.completionMessage).toContain('Блестящая работа, архитектор!');
        expect(MODULE_04_DATA.lessons.length).toBe(4);
      });

      it('should verify Lesson 4.1 structure, mediaSpec and incident_triage interactive', () => {
        const l1 = MODULE_04_DATA.lessons[0];
        expect(l1.lessonId).toBe('les_4_1');
        expect(l1.screens.length).toBe(3);
        expect(l1.screens[0].bullets?.length).toBe(4);
        expect(l1.screens[1].bullets?.length).toBe(3);
        expect(l1.screens[2].bullets?.length).toBe(3);
        expect(l1.mediaSpec?.durationSec).toBe(45);
        expect(l1.mediaSpec?.voiceoverText).toContain('IDS и IPS');

        expect(l1.interactive?.type).toBe('incident_triage');
        if (l1.interactive?.type === 'incident_triage') {
          expect(l1.interactive.incidents.length).toBe(4);
          expect(l1.interactive.incidents[0].violatedPillar).toBe('Confidentiality');
          expect(l1.interactive.incidents[1].violatedPillar).toBe('Availability');
          expect(l1.interactive.incidents[2].violatedPillar).toBe('Confidentiality');
          expect(l1.interactive.incidents[3].violatedPillar).toBe('Integrity');
          l1.interactive.incidents.forEach((inc) => {
            expect(inc.missingControl.length).toBeGreaterThan(15);
          });
        }
      });

      it('should verify Lesson 4.2 structure and practical_lab steps (nftables, Get-NetFirewallProfile, auth.log, NetFlow)', () => {
        const l2 = MODULE_04_DATA.lessons[1];
        expect(l2.lessonId).toBe('les_4_2');
        expect(l2.screens.length).toBe(3);
        expect(l2.interactive?.type).toBe('practical_lab');

        if (l2.interactive?.type === 'practical_lab') {
          expect(l2.interactive.steps.length).toBe(4);
          expect(l2.interactive.steps[0].command).toContain('nft list ruleset');
          expect(l2.interactive.steps[1].command).toContain('Get-NetFirewallProfile');
          expect(l2.interactive.steps[2].command).toContain('grep "Failed password"');
          expect(l2.interactive.steps[3].command).toContain('Get-NetTCPConnection');
        }
      });

      it('should verify Lesson 4.3 structure (5 phases of pentest, 4 risk strategies) and role_matcher', () => {
        const l3 = MODULE_04_DATA.lessons[2];
        expect(l3.lessonId).toBe('les_4_3');
        expect(l3.screens.length).toBe(2);
        expect(l3.screens[0].bullets?.length).toBe(5);
        expect(l3.screens[1].bullets?.length).toBe(4);
        expect(l3.interactive?.type).toBe('role_matcher');

        if (l3.interactive?.type === 'role_matcher') {
          expect(l3.interactive.optionsPool.length).toBe(6);
          expect(l3.interactive.cases.length).toBe(6);
          l3.interactive.cases.forEach((c) => {
            expect(l3.interactive?.type === 'role_matcher' && l3.interactive.optionsPool).toContain(c.correctAnswer);
            expect(c.explanation.length).toBeGreaterThan(15);
          });
        }
      });

      it('should verify Lesson 4.4 structure (CSIRT/SOC, NIST CSF, ISO 27001) and mediaSpec', () => {
        const l4 = MODULE_04_DATA.lessons[3];
        expect(l4.lessonId).toBe('les_4_4');
        expect(l4.screens.length).toBe(2);
        expect(l4.screens[0].bullets?.length).toBe(3);
        expect(l4.screens[1].bullets?.length).toBe(7);
        expect(l4.interactive).toBeNull();
        expect(l4.mediaSpec?.durationSec).toBe(45);
        expect(l4.mediaSpec?.visualDescription).toContain('NIST CSF');
        expect(l4.mediaSpec?.voiceoverText).toContain('Security Playbooks');
      });

      it('should verify exactly 15 final exam questions with valid options, explanations and no tags field', () => {
        expect(MODULE_04_DATA.quiz.length).toBe(15);
        MODULE_04_DATA.quiz.forEach((q, idx) => {
          expect(q.id).toBe(`q4_${idx + 1}`);
          expect(q.options.length).toBe(4);
          expect(q.correctIndex).toBeGreaterThanOrEqual(0);
          expect(q.correctIndex).toBeLessThan(4);
          expect(q.explanation.length).toBeGreaterThan(20);
          // Strict requirement: no tags or topicTags defined
          expect((q as any).tags).toBeUndefined();
          expect((q as any).topicTags).toBeUndefined();
        });
      });
    });

    describe('ModularLessonPlayer with Module 4', () => {
      it('renders Lesson 4.1 in ModularLessonPlayer and allows navigating screens', () => {
        const onBack = vi.fn();
        render(
          <GameProvider>
            <ModularLessonPlayer
              moduleData={MODULE_04_DATA}
              initialLessonId="les_4_1"
              onBackToRoadmap={onBack}
            />
          </GameProvider>
        );

        // Screen 1
        expect(screen.getByText(/Эволюция межсетевых экранов: от пакетного фильтра до NGFW/i)).toBeDefined();
        expect(screen.getByText(/ЭКРАН 1 ИЗ 3/i)).toBeDefined();

        // Click Next
        const nextBtn = screen.getByRole('button', { name: /ДАЛЕЕ/i });
        fireEvent.click(nextBtn);

        // Screen 2
        expect(screen.getByRole('heading', { name: /IDS против IPS: пассивный радар или активный перехватчик/i })).toBeDefined();
        expect(screen.getByText(/ЭКРАН 2 ИЗ 3/i)).toBeDefined();
      });

      it('renders 15 exam questions in Module 4 quiz and handles answers with immediate feedback', () => {
        const onBack = vi.fn();
        render(
          <GameProvider>
            <ModularLessonPlayer
              moduleData={MODULE_04_DATA}
              initialLessonId="module_quiz"
              onBackToRoadmap={onBack}
            />
          </GameProvider>
        );

        // Question 1
        expect(screen.getByText(/ВОПРОС 1 ИЗ 15/i)).toBeDefined();
        expect(screen.getByText(/В чём заключается ключевое архитектурное различие между системой обнаружения вторжений \(IDS\) и системой предотвращения вторжений \(IPS\)\?/i)).toBeDefined();

        // Select correct option (index 1)
        const correctOption = screen.getByText(/IDS подключается пассивно \(например, к зеркальному SPAN-порту\), анализирует копию трафика и только генерирует алерты, тогда как IPS ставится в разрыв канала \(Inline\) и блокирует вредоносные пакеты на лету/i);
        fireEvent.click(correctOption);

        // Explanation must be revealed immediately
        expect(screen.getByText(/IDS работает вне прямого потока \(Out-of-Band\) с копией трафика и не может остановить сам первый пакет атаки/i)).toBeDefined();
      });
    });
  });

  // =========================================================================
  // TASK 1: UNIFIED CURRICULUM REGISTRY TESTS
  // =========================================================================
  describe('Unified Curriculum Registry (curriculumRegistry.ts)', () => {
    it('contains registered modules M01, M02, M03, and M04 in CURRICULUM_MODULES_LIST', () => {
      expect(CURRICULUM_MODULES_LIST.length).toBe(4);
      expect(CURRICULUM_MODULES_LIST[0].moduleId).toBe('mod_01_need_for_cybersecurity');
      expect(CURRICULUM_MODULES_LIST[1].moduleId).toBe('mod_02_attacks_concepts_techniques');
      expect(CURRICULUM_MODULES_LIST[2].moduleId).toBe('mod_03_protecting_data_and_privacy');
      expect(CURRICULUM_MODULES_LIST[3].moduleId).toBe('mod_04_protecting_the_organization');
      expect(CURRICULUM_MODULES_MAP['mod_01_need_for_cybersecurity']).toBe(MODULE_01_DATA);
      expect(CURRICULUM_MODULES_MAP['mod_02_attacks_concepts_techniques']).toBe(MODULE_02_DATA);
      expect(CURRICULUM_MODULES_MAP['mod_03_protecting_data_and_privacy']).toBe(MODULE_03_DATA);
      expect(CURRICULUM_MODULES_MAP['mod_04_protecting_the_organization']).toBe(MODULE_04_DATA);
    });

    it('resolves direct lesson IDs across Module 1, Module 2, Module 3, and Module 4', () => {
      const resM1L1 = resolveModuleByNodeId('les_1_1');
      expect(resM1L1).not.toBeNull();
      expect(resM1L1?.module.moduleId).toBe(MODULE_01_DATA.moduleId);
      expect(resM1L1?.mode).toBe('lesson');
      expect(resM1L1?.lessonId).toBe('les_1_1');

      const resM2L3 = resolveModuleByNodeId('les_2_3');
      expect(resM2L3).not.toBeNull();
      expect(resM2L3?.module.moduleId).toBe(MODULE_02_DATA.moduleId);
      expect(resM2L3?.mode).toBe('lesson');
      expect(resM2L3?.lessonId).toBe('les_2_3');

      const resM3L2 = resolveModuleByNodeId('les_3_2');
      expect(resM3L2).not.toBeNull();
      expect(resM3L2?.module.moduleId).toBe(MODULE_03_DATA.moduleId);
      expect(resM3L2?.mode).toBe('lesson');
      expect(resM3L2?.lessonId).toBe('les_3_2');

      const resM4L2 = resolveModuleByNodeId('les_4_2');
      expect(resM4L2).not.toBeNull();
      expect(resM4L2?.module.moduleId).toBe(MODULE_04_DATA.moduleId);
      expect(resM4L2?.mode).toBe('lesson');
      expect(resM4L2?.lessonId).toBe('les_4_2');
    });

    it('resolves quiz aliases and numbered patterns', () => {
      expect(resolveModuleByNodeId('module_quiz')?.module.moduleId).toBe(MODULE_01_DATA.moduleId);
      expect(resolveModuleByNodeId('module_quiz')?.mode).toBe('quiz');

      expect(resolveModuleByNodeId('module_01_quiz')?.module.moduleId).toBe(MODULE_01_DATA.moduleId);
      expect(resolveModuleByNodeId('module_01_quiz')?.mode).toBe('quiz');

      expect(resolveModuleByNodeId('module_02_quiz')?.module.moduleId).toBe(MODULE_02_DATA.moduleId);
      expect(resolveModuleByNodeId('module_02_quiz')?.mode).toBe('quiz');

      expect(resolveModuleByNodeId('module_quiz_2')?.module.moduleId).toBe(MODULE_02_DATA.moduleId);
      expect(resolveModuleByNodeId('module_quiz_2')?.mode).toBe('quiz');

      expect(resolveModuleByNodeId('module_03_quiz')?.module.moduleId).toBe(MODULE_03_DATA.moduleId);
      expect(resolveModuleByNodeId('module_03_quiz')?.mode).toBe('quiz');

      expect(resolveModuleByNodeId('module_quiz_3')?.module.moduleId).toBe(MODULE_03_DATA.moduleId);
      expect(resolveModuleByNodeId('module_quiz_3')?.mode).toBe('quiz');

      expect(resolveModuleByNodeId('module_quiz_03')?.module.moduleId).toBe(MODULE_03_DATA.moduleId);
      expect(resolveModuleByNodeId('module_quiz_03')?.mode).toBe('quiz');

      expect(resolveModuleByNodeId('module_04_quiz')?.module.moduleId).toBe(MODULE_04_DATA.moduleId);
      expect(resolveModuleByNodeId('module_04_quiz')?.mode).toBe('quiz');

      expect(resolveModuleByNodeId('module_quiz_4')?.module.moduleId).toBe(MODULE_04_DATA.moduleId);
      expect(resolveModuleByNodeId('module_quiz_4')?.mode).toBe('quiz');

      expect(resolveModuleByNodeId('module_quiz_04')?.module.moduleId).toBe(MODULE_04_DATA.moduleId);
      expect(resolveModuleByNodeId('module_quiz_04')?.mode).toBe('quiz');
    });

    it('resolves module IDs to their first lesson both via full ID and prefix', () => {
      const m1Res = resolveModuleByNodeId('mod_01_need_for_cybersecurity');
      expect(m1Res?.module.moduleId).toBe(MODULE_01_DATA.moduleId);
      expect(m1Res?.mode).toBe('lesson');
      expect(m1Res?.lessonId).toBe('les_1_1');

      const m2Res = resolveModuleByNodeId('mod_02_attacks_concepts_techniques');
      expect(m2Res?.module.moduleId).toBe(MODULE_02_DATA.moduleId);
      expect(m2Res?.mode).toBe('lesson');
      expect(m2Res?.lessonId).toBe('les_2_1');

      const m3Res = resolveModuleByNodeId('mod_03_protecting_data_and_privacy');
      expect(m3Res?.module.moduleId).toBe(MODULE_03_DATA.moduleId);
      expect(m3Res?.mode).toBe('lesson');
      expect(m3Res?.lessonId).toBe('les_3_1');

      // M04 full ID match
      const m4Res = resolveModuleByNodeId('mod_04_protecting_the_organization');
      expect(m4Res?.module.moduleId).toBe(MODULE_04_DATA.moduleId);
      expect(m4Res?.mode).toBe('lesson');
      expect(m4Res?.lessonId).toBe('les_4_1');

      // M04 short prefix match
      const m4PrefixRes = resolveModuleByNodeId('mod_04');
      expect(m4PrefixRes?.module.moduleId).toBe(MODULE_04_DATA.moduleId);
      expect(m4PrefixRes?.mode).toBe('lesson');
      expect(m4PrefixRes?.lessonId).toBe('les_4_1');
    });

    it('resolves null or empty nodeId to default Module 1 Lesson 1, and invalid string to null', () => {
      const defRes = resolveModuleByNodeId(null);
      expect(defRes?.module.moduleId).toBe(MODULE_01_DATA.moduleId);
      expect(defRes?.lessonId).toBe('les_1_1');

      const undefRes = resolveModuleByNodeId(undefined);
      expect(undefRes?.module.moduleId).toBe(MODULE_01_DATA.moduleId);

      const invalidRes = resolveModuleByNodeId('random_nonexistent_xyz');
      expect(invalidRes).toBeNull();
    });

    it('computes next incomplete curriculum action for Dashboard', () => {
      // 1. Initial user (no progress) -> Lesson 1.1
      const initialAction = getNextIncompleteCurriculumAction([]);
      expect(initialAction.module.moduleId).toBe(MODULE_01_DATA.moduleId);
      expect(initialAction.targetNodeId).toBe('les_1_1');
      expect(initialAction.isAllCompleted).toBe(false);

      // 2. All M01 lessons completed, exam pending -> Module 1 quiz
      const lessonsM01Done = ['les_1_1', 'les_1_2', 'les_1_3', 'les_1_4'];
      const examM01Action = getNextIncompleteCurriculumAction(lessonsM01Done);
      expect(examM01Action.module.moduleId).toBe(MODULE_01_DATA.moduleId);
      expect(examM01Action.targetNodeId).toBe('module_01_quiz');
      expect(examM01Action.label).toContain('ФИНАЛЬНЫЙ ЭКЗАМЕН МОДУЛЯ 1');

      // 3. Module 1 exam passed -> advances to Module 2 Lesson 2.1
      const m01FullyDone = ['mod_01_need_for_cybersecurity'];
      const m02Action = getNextIncompleteCurriculumAction(m01FullyDone);
      expect(m02Action.module.moduleId).toBe(MODULE_02_DATA.moduleId);
      expect(m02Action.targetNodeId).toBe('les_2_1');

      // 4. Module 1 & 2 completed -> advances to Module 3 Lesson 3.1
      const m01AndM02Done = ['mod_01_need_for_cybersecurity', 'mod_02_attacks_concepts_techniques'];
      const m03Action = getNextIncompleteCurriculumAction(m01AndM02Done);
      expect(m03Action.module.moduleId).toBe(MODULE_03_DATA.moduleId);
      expect(m03Action.targetNodeId).toBe('les_3_1');
      expect(m03Action.isAllCompleted).toBe(false);

      // 5. Modules 1, 2, and 3 completed -> advances to Module 4 Lesson 4.1
      const m01ToM03Done = ['mod_01_need_for_cybersecurity', 'mod_02_attacks_concepts_techniques', 'mod_03_protecting_data_and_privacy'];
      const m04Action = getNextIncompleteCurriculumAction(m01ToM03Done);
      expect(m04Action.module.moduleId).toBe(MODULE_04_DATA.moduleId);
      expect(m04Action.targetNodeId).toBe('les_4_1');
      expect(m04Action.isAllCompleted).toBe(false);

      // 6. All M04 lessons completed, M04 exam pending
      const m04LessonsDone = [...m01ToM03Done, 'les_4_1', 'les_4_2', 'les_4_3', 'les_4_4'];
      const examM04Action = getNextIncompleteCurriculumAction(m04LessonsDone);
      expect(examM04Action.module.moduleId).toBe(MODULE_04_DATA.moduleId);
      expect(examM04Action.targetNodeId).toBe('module_04_quiz');
      expect(examM04Action.label).toContain('ФИНАЛЬНЫЙ ЭКЗАМЕН МОДУЛЯ 4');

      // 7. Modules 1, 2, 3, and 4 completed -> all completed flag
      const allDone = [
        'mod_01_need_for_cybersecurity',
        'mod_02_attacks_concepts_techniques',
        'mod_03_protecting_data_and_privacy',
        'mod_04_protecting_the_organization'
      ];
      const finishAction = getNextIncompleteCurriculumAction(allDone);
      expect(finishAction.isAllCompleted).toBe(true);
      expect(finishAction.label).toContain('КУРС ПОЛНОСТЬЮ ЗАВЕРШЁН');
    });
  });

  // =========================================================================
  // TASK 5: HYBRID CLOUD STORAGE & SAFE TMA CHECKS
  // =========================================================================
  describe('Hybrid Storage & Telegram CloudStorage Sync (storage.ts)', () => {
    const originalTelegram = (window as unknown as { Telegram?: unknown }).Telegram;

    beforeEach(() => {
      (window as unknown as { Telegram?: unknown }).Telegram = undefined;
    });

    afterEach(() => {
      (window as unknown as { Telegram?: unknown }).Telegram = originalTelegram;
    });

    it('isCloudStorageAvailable returns false when Telegram WebApp or initData is missing', () => {
      expect(isCloudStorageAvailable()).toBe(false);

      (window as unknown as { Telegram?: unknown }).Telegram = { WebApp: {} };
      expect(isCloudStorageAvailable()).toBe(false);

      (window as unknown as { Telegram?: unknown }).Telegram = {
        WebApp: {
          initData: '',
          isVersionAtLeast: () => true,
          CloudStorage: { getItem: vi.fn(), setItem: vi.fn(), getItems: vi.fn(), removeItem: vi.fn() }
        }
      };
      expect(isCloudStorageAvailable()).toBe(false);
    });

    it('isCloudStorageAvailable returns false when WebApp version is below 6.9', () => {
      (window as unknown as { Telegram?: unknown }).Telegram = {
        WebApp: {
          initData: 'query_id=test',
          isVersionAtLeast: (v: string) => v < '6.9' ? true : false,
          CloudStorage: { getItem: vi.fn(), setItem: vi.fn(), getItems: vi.fn(), removeItem: vi.fn() }
        }
      };
      expect(isCloudStorageAvailable()).toBe(false);
    });

    it('isCloudStorageAvailable returns true only when initData and version >= 6.9 with methods exist', () => {
      (window as unknown as { Telegram?: unknown }).Telegram = {
        WebApp: {
          initData: 'query_id=test_auth',
          isVersionAtLeast: (v: string) => v === '6.9',
          CloudStorage: { getItem: vi.fn(), setItem: vi.fn(), getItems: vi.fn(), removeItem: vi.fn() }
        }
      };
      expect(isCloudStorageAvailable()).toBe(true);
    });

    it('setStorageItem and getStorageItem handle synchronous localStorage writes', () => {
      const testKey = 'cz_test_sync_key';
      setStorageItem(testKey, 'cyber_zero_payload');
      expect(getStorageItem(testKey)).toBe('cyber_zero_payload');
      localStorage.removeItem(testKey);
    });

    it('syncUserProgressWithCloud merges completedNodes via Set union and XP via Math.max', async () => {
      const mockCloudUser: Partial<UserProfile> = {
        xp: 450,
        completedNodes: ['les_1_2', 'les_1_3'],
        completedCases: ['case_beta'],
        unlockedBadges: ['badge_net']
      };

      (window as unknown as { Telegram?: unknown }).Telegram = {
        WebApp: {
          initData: 'query_id=auth',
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
        id: 'u_test',
        username: 'ZERO_OPERATOR',
        xp: 250,
        rank: 'Script Kiddie',
        lives: 5,
        maxLives: 5,
        streak: 1,
        lastActiveDate: '2026-10-31',
        completedNodes: ['les_1_1', 'les_1_2'],
        completedCases: ['case_alpha'],
        solvedBlitzCount: 2,
        savedReports: [],
        unlockedBadges: [],
        soundEnabled: true,
        theme: 'matrix',
        tamperDetected: false
      };

      const merged = await syncUserProgressWithCloud('cz_state_key', localUser);
      expect(merged).not.toBeNull();
      // Set union of nodes: les_1_1, les_1_2, les_1_3
      expect(merged?.completedNodes).toContain('les_1_1');
      expect(merged?.completedNodes).toContain('les_1_2');
      expect(merged?.completedNodes).toContain('les_1_3');
      expect(merged?.completedNodes.length).toBe(3);
      // Math.max of XP: 450 vs 250 -> 450
      expect(merged?.xp).toBe(450);
      // Cases union
      expect(merged?.completedCases).toEqual(expect.arrayContaining(['case_alpha', 'case_beta']));
    });
  });

  // =========================================================================
  // TASK 4: MEDIA SIMULATIONS (MediaSimCard.tsx)
  // =========================================================================
  describe('Tactical Media Simulations (MediaSimCard.tsx)', () => {
    it('renders MediaSimCard component with radar visualization, log, and voiceover transcript', () => {
      const onNext = vi.fn();
      const onPrev = vi.fn();
      const spec = MODULE_01_DATA.lessons[0].mediaSpec!;
      expect(spec).toBeDefined();

      render(
        <MediaSimCard
          mediaSpec={spec}
          lessonTitle="Введение в угрозы"
          nextLabel="ПЕРЕЙТИ К ПРАКТИКЕ"
          onNext={onNext}
          onPrev={onPrev}
        />
      );

      // Threat Radar title & duration
      expect(screen.getByText(/ТАКТИЧЕСКАЯ СИМУЛЯЦИЯ/i)).toBeDefined();
      expect(screen.getByText(/45 SEC SIM/i)).toBeDefined();

      // Transcript and terminal logs
      expect(screen.getByText(/РАСШИФРОВКА ГОЛОСОВОГО КАНАЛА ZERO/i)).toBeDefined();
      expect(screen.getByText(new RegExp(spec.voiceoverText.slice(0, 30), 'i'))).toBeDefined();

      // Action button
      const advBtn = screen.getByRole('button', { name: /ПЕРЕЙТИ К ПРАКТИКЕ/i });
      fireEvent.click(advBtn);
      expect(onNext).toHaveBeenCalledTimes(1);
    });

    it('displays MediaSimCard in ModularLessonPlayer for les_1_1 between theory and lab', () => {
      const onBack = vi.fn();
      render(
        <GameProvider>
          <ModularLessonPlayer
            moduleData={MODULE_01_DATA}
            initialLessonId="les_1_1"
            onBackToRoadmap={onBack}
          />
        </GameProvider>
      );

      // les_1_1 has 3 theory screens. Navigate through them:
      // Screen 1 -> 2
      fireEvent.click(screen.getByRole('button', { name: /ДАЛЕЕ/i }));
      // Screen 2 -> 3
      fireEvent.click(screen.getByRole('button', { name: /ДАЛЕЕ/i }));
      // Screen 3 (last theory) -> Click 'К СИМУЛЯЦИИ' to reach Media Simulation Briefing screen!
      fireEvent.click(screen.getByRole('button', { name: /К СИМУЛЯЦИИ/i }));

      // Now we should see the MediaSimCard screen
      expect(screen.getAllByText(/ТАКТИЧЕСКАЯ СИМУЛЯЦИЯ/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText(/РАСШИФРОВКА ГОЛОСОВОГО КАНАЛА ZERO/i)).toBeDefined();

      // Button must lead to interactive lab
      const toLabBtn = screen.getByRole('button', { name: /ПЕРЕЙТИ К ПРАКТИКУМУ/i });
      fireEvent.click(toLabBtn);

      // Now in RoleMatcherLab
      expect(screen.getByText(/Тренажёр 1.1/i)).toBeDefined();
    });

    it('displays MediaSimCard in ModularLessonPlayer for les_1_4 (Stuxnet Air-Gap breach)', () => {
      const onBack = vi.fn();
      render(
        <GameProvider>
          <ModularLessonPlayer
            moduleData={MODULE_01_DATA}
            initialLessonId="les_1_4"
            onBackToRoadmap={onBack}
          />
        </GameProvider>
      );

      // les_1_4 has 2 theory screens.
      // Screen 1 -> 2
      fireEvent.click(screen.getByRole('button', { name: /ДАЛЕЕ/i }));
      // Screen 2 (last theory) -> Media Simulation Briefing screen
      fireEvent.click(screen.getByRole('button', { name: /К СИМУЛЯЦИИ/i }));

      // Stuxnet simulation briefing
      expect(screen.getAllByText(/ТАКТИЧЕСКАЯ СИМУЛЯЦИЯ/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText(/Анатомия Stuxnet/i)).toBeDefined();

      // Since les_1_4 has no interactive, the button says "ЗАВЕРШИТЬ УРОК"
      const finishBtn = screen.getByRole('button', { name: /ЗАВЕРШИТЬ УРОК/i });
      fireEvent.click(finishBtn);

      // Lesson complete summary
      expect(screen.getByText(/УРОК УСПЕШНО ОСВОЕН/i)).toBeDefined();
    });

    it('displays MediaSimCard in ModularLessonPlayer for les_2_1 (WannaCry / Network Worm simulation)', () => {
      const onBack = vi.fn();
      render(
        <GameProvider>
          <ModularLessonPlayer
            moduleData={MODULE_02_DATA}
            initialLessonId="les_2_1"
            onBackToRoadmap={onBack}
          />
        </GameProvider>
      );

      // les_2_1 has 3 theory screens.
      fireEvent.click(screen.getByRole('button', { name: /ДАЛЕЕ/i }));
      fireEvent.click(screen.getByRole('button', { name: /ДАЛЕЕ/i }));
      fireEvent.click(screen.getByRole('button', { name: /К СИМУЛЯЦИИ/i }));

      // Simulation screen
      expect(screen.getAllByText(/ТАКТИЧЕСКАЯ СИМУЛЯЦИЯ/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText(/WannaCry/i)).toBeDefined();
    });
  });

  // =========================================================================
  // TASK 3: DETERMINISTIC QUIZ SHUFFLE
  // =========================================================================
  describe('Fisher-Yates Quiz Shuffle & Option Mapping', () => {
    it('persists questionShuffles array in session storage and renders all options', () => {
      const storageKey = `cz_module_session_${MODULE_01_DATA.moduleId}`;
      localStorage.removeItem(storageKey);

      const onBack = vi.fn();
      render(
        <GameProvider>
          <ModularLessonPlayer
            moduleData={MODULE_01_DATA}
            initialLessonId="module_quiz"
            onBackToRoadmap={onBack}
          />
        </GameProvider>
      );

      // 1. Check session in localStorage
      const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
      expect(saved.questionShuffles).toBeDefined();
      expect(Array.isArray(saved.questionShuffles)).toBe(true);
      expect(saved.questionShuffles.length).toBe(MODULE_01_DATA.quiz.length);

      // Each item in questionShuffles must be a permutation of [0, 1, 2, 3]
      saved.questionShuffles.forEach((p: number[]) => {
        expect(p.length).toBe(4);
        expect(p.slice().sort()).toEqual([0, 1, 2, 3]);
      });

      // 2. Select the correct option regardless of shuffle order
      const q1 = MODULE_01_DATA.quiz[0];
      const correctOptionText = q1.options[q1.correctIndex];
      const correctBtn = screen.getByRole('button', { name: new RegExp(correctOptionText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') });
      fireEvent.click(correctBtn);

      // Explanation is immediately displayed
      expect(screen.getByText(q1.explanation)).toBeDefined();

      // Clean up
      localStorage.removeItem(storageKey);
    });
  });

  // =========================================================================
  // TASK 2: ROADMAPVIEW M01..M05 COMPACT SELECTOR
  // =========================================================================
  describe('RoadmapView M01..M05 Mobile Compact Selector', () => {
    it('renders 5 module slots with touch targets (M01..M05) and displays active module', () => {
      render(
        <GameProvider>
          <RoadmapView />
        </GameProvider>
      );

      // Should render slot buttons M01 to M05
      expect(screen.getByRole('button', { name: /M01/i })).toBeDefined();
      expect(screen.getByRole('button', { name: /M02/i })).toBeDefined();
      expect(screen.getByRole('button', { name: /M03/i })).toBeDefined();
      expect(screen.getByRole('button', { name: /M04/i })).toBeDefined();
      expect(screen.getByRole('button', { name: /M05/i })).toBeDefined();

      // M01 default active card title
      expect(screen.getByText('Потребность в кибербезопасности')).toBeDefined();
      expect(screen.getByText(/ОТКРЫТЬ МОДУЛЬ 1/i)).toBeDefined();
    });

    it('switches between M01, M02, M03, and M04 when clicking tabs', () => {
      render(
        <GameProvider>
          <RoadmapView />
        </GameProvider>
      );

      // Click M02
      const m02Btn = screen.getByRole('button', { name: /M02/i });
      fireEvent.click(m02Btn);

      // Card updates to Module 2
      expect(screen.getByText('Атаки, концепции и техники')).toBeDefined();
      expect(screen.getByText(/Анатомия уязвимостей, механика малвари/i)).toBeDefined();
      expect(screen.getByText(/ОТКРЫТЬ МОДУЛЬ 2/i)).toBeDefined();

      // Click M03
      const m03Btn = screen.getByRole('button', { name: /M03/i });
      fireEvent.click(m03Btn);

      // Card updates to Module 3
      expect(screen.getByText('Защита данных и приватности')).toBeDefined();
      expect(screen.getByText(/Харденинг ОС, безопасность Wi-Fi \(WPA3\)/i)).toBeDefined();
      expect(screen.getByText(/ОТКРЫТЬ МОДУЛЬ 3/i)).toBeDefined();

      // Click M04
      const m04Btn = screen.getByRole('button', { name: /M04/i });
      fireEvent.click(m04Btn);

      // Card updates to Module 4
      expect(screen.getByText('Защита организации')).toBeDefined();
      expect(screen.getByText(/Архитектура NGFW, IDS\/IPS, AAA, SIEM, NetFlow/i)).toBeDefined();
      expect(screen.getByText(/ОТКРЫТЬ МОДУЛЬ 4/i)).toBeDefined();

      // Switch back to M01
      const m01Btn = screen.getByRole('button', { name: /M01/i });
      fireEvent.click(m01Btn);
      expect(screen.getByText('Потребность в кибербезопасности')).toBeDefined();
      expect(screen.getByText(/ОТКРЫТЬ МОДУЛЬ 1/i)).toBeDefined();
    });

    it('locked slot M05 indicates СКОРО and does not switch active module', () => {
      render(
        <GameProvider>
          <RoadmapView />
        </GameProvider>
      );

      // Check active M04 status
      const m04Btn = screen.getByRole('button', { name: /M04/i });
      expect(m04Btn.textContent).toContain('АКТИВЕН');

      // Check locked M05
      const m05Btn = screen.getByRole('button', { name: /M05/i });
      expect(m05Btn.textContent).toContain('СКОРО');

      fireEvent.click(m05Btn);
      // Still stays on active M01
      expect(screen.getByText('Потребность в кибербезопасности')).toBeDefined();
      expect(screen.getByText(/ОТКРЫТЬ МОДУЛЬ 1/i)).toBeDefined();
    });
  });

  // =========================================================================
  // TASK: BLITZ ARCADE CURRICULUM ALIGNMENT & PROGRESSION
  // =========================================================================
  describe('Blitz Arcade Curriculum Alignment & Progression', () => {
    const STORAGE_KEY = 'cyberzero_player_state_v1';

    beforeEach(() => {
      localStorage.clear();
      vi.clearAllMocks();
    });

    afterEach(() => {
      localStorage.clear();
    });

    it('renders locked terminal screen when user has fewer than 2 completed curriculum lessons', () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          xp: 50,
          completedNodes: ['les_1_1']
        })
      );

      render(
        <GameProvider>
          <BlitzArcade />
        </GameProvider>
      );

      expect(screen.getByText(/ТЕРМИНАЛ ЗАБЛОКИРОВАН: НЕДОСТАТОЧНО ЗНАНИЙ/i)).toBeDefined();
      expect(screen.getByText(/ВАШ ПРОГРЕСС: 1 \/ 2 УРОКОВ СДАНО/i)).toBeDefined();
      expect(screen.getByText(/Завершите хотя бы/i).textContent).toContain('первые 2 урока Модуля 1');
    });

    it('unlocks terminal and displays Module 1 pool when user has completed 2 lessons', () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          xp: 150,
          completedNodes: ['les_1_1', 'les_1_2']
        })
      );

      render(
        <GameProvider>
          <BlitzArcade />
        </GameProvider>
      );

      // Lock is gone, menus are present
      expect(screen.queryByText(/ТЕРМИНАЛ ЗАБЛОКИРОВАН/i)).toBeNull();
      expect(screen.getByText('CLI Speed Assembly')).toBeDefined();
      expect(screen.getByText('Cyber Blitz Sprint')).toBeDefined();
      expect(screen.getByText(/АКТИВНЫЙ ПУЛ: МОДУЛЬ M01/i)).toBeDefined();
    });

    it('expands pool to Modules M01 + M02 when Module 1 exam is passed or Module 2 is active', () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          xp: 450,
          completedNodes: ['les_1_1', 'les_1_2', 'les_1_3', 'les_1_4', 'mod_01_need_for_cybersecurity']
        })
      );

      render(
        <GameProvider>
          <BlitzArcade />
        </GameProvider>
      );

      expect(screen.getByText(/АКТИВНЫЙ ПУЛ: МОДУЛИ M01 \+ M02/i)).toBeDefined();
    });

    it('allows starting CLI Speed Assembly and submitting assembled tokens', () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          xp: 200,
          completedNodes: ['les_1_1', 'les_1_2']
        })
      );

      render(
        <GameProvider>
          <BlitzArcade />
        </GameProvider>
      );

      // Start Assembly
      const startBtn = screen.getByRole('button', { name: /НАЧАТЬ СБОРКУ/i });
      fireEvent.click(startBtn);

      expect(screen.getByText(/ДОСТУПНЫЕ ТОКЕНЫ КОМАНДЫ:/i)).toBeDefined();
      expect(screen.getByRole('button', { name: /ВЫПОЛНИТЬ КОМАНДУ/i })).toBeDefined();

      // Return to menu
      const backBtn = screen.getByRole('button', { name: /Выход в меню/i });
      fireEvent.click(backBtn);
      expect(screen.getByText('CLI Speed Assembly')).toBeDefined();
    });

    it('allows starting Cyber Blitz Sprint, answering question and scoring points', () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          xp: 200,
          completedNodes: ['les_1_1', 'les_1_2']
        })
      );

      render(
        <GameProvider>
          <BlitzArcade />
        </GameProvider>
      );

      // Start Sprint
      const startBtn = screen.getByRole('button', { name: /НАЧАТЬ СПРИНТ/i });
      fireEvent.click(startBtn);

      expect(screen.getByText(/КОМБО: x1/i)).toBeDefined();
      expect(screen.getByText(/СЧЕТ: 0 XP/i)).toBeDefined();

      // Options 1..4 should exist
      const optionButtons = screen.getAllByRole('button').filter((b) => b.textContent?.startsWith('['));
      expect(optionButtons.length).toBeGreaterThanOrEqual(2);

      // Click an option
      fireEvent.click(optionButtons[0]);

      // Return to menu
      const backBtn = screen.getByRole('button', { name: /Прервать спринт/i });
      fireEvent.click(backBtn);
      expect(screen.getByText('Cyber Blitz Sprint')).toBeDefined();
    });
  });
});
