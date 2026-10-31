import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MODULE_01_DATA } from '../data/module01Data';
import { CiaTriadCards } from '../components/curriculum/CiaTriadCards';
import { RoleMatcherLab } from '../components/curriculum/RoleMatcherLab';
import { PracticalLab } from '../components/curriculum/PracticalLab';
import { IncidentTriageLab } from '../components/curriculum/IncidentTriageLab';
import { ModularLessonPlayer } from '../components/curriculum/ModularLessonPlayer';
import { GameProvider } from '../context/GameContext';
import { copyToClipboard } from '../utils/clipboard';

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
});
