import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { CONSTRUCT_ZERO_FRAMES } from '../utils/asciiArt';
import { ActiveLesson } from '../components/ActiveLesson';
import { RoleMatcherLab } from '../components/curriculum/RoleMatcherLab';
import { IncidentTriageLab } from '../components/curriculum/IncidentTriageLab';
import { MODULE_01_DATA } from '../data/module01Data';
import { GameProvider } from '../context/GameContext';
import { useGame } from '../context/useGame';
import { ErrorBoundary } from '../components/ErrorBoundary';
import type { RoleMatcherInteractive, IncidentTriageInteractive } from '../types';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('CyberZero UI Components & ASCII Frame Consistency', () => {
  describe('Construct ZERO ASCII Animations', () => {
    it('should verify all frames have EXACTLY 9 lines to prevent layout shaking', () => {
      Object.values(CONSTRUCT_ZERO_FRAMES).forEach((art) => {
        const lines = art.split('\n');
        expect(lines.length).toBe(9);
      });
    });

    it('should verify eyes section is identical in all talking frames', () => {
      const idleLines = CONSTRUCT_ZERO_FRAMES.idle.split('\n');
      const talk1Lines = CONSTRUCT_ZERO_FRAMES.talking1.split('\n');
      const talk2Lines = CONSTRUCT_ZERO_FRAMES.talking2.split('\n');

      // First 5 lines are upper face (eyes & forehead)
      for (let i = 0; i < 5; i++) {
        expect(talk1Lines[i]).toBe(idleLines[i]);
        expect(talk2Lines[i]).toBe(idleLines[i]);
      }
    });
  });

  describe('Node Quiz Passing Threshold (< 50% blocks further progress)', () => {
    beforeEach(() => {
      localStorage.clear();
      vi.clearAllMocks();
    });

    const ActiveLessonTestNode: React.FC = () => {
      const { setActiveNodeId } = useGame();
      React.useEffect(() => {
        setActiveNodeId('node_0_1');
      }, [setActiveNodeId]);
      return <ActiveLesson />;
    };

    it('ActiveLesson: blocks completion when score is below 50% and allows retry', () => {
      render(
        <GameProvider>
          <ActiveLessonTestNode />
        </GameProvider>
      );

      // Stage 0: Theory -> click CLI
      fireEvent.click(screen.getByRole('button', { name: /ПЕРЕЙТИ К ПРАКТИКЕ В CLI/i }));

      // Stage 1: CLI -> run command
      const cliInput = screen.getByPlaceholderText(/lscpu/i);
      fireEvent.change(cliInput, { target: { value: 'lscpu' } });
      fireEvent.click(screen.getByRole('button', { name: /ВЫПОЛНИТЬ/i }));
      fireEvent.click(screen.getByRole('button', { name: /ПЕРЕЙТИ К CTF ПОЛИГОНУ/i }));

      // Stage 2: CTF Lab -> verify flag
      const flagInput = screen.getByPlaceholderText(/токен|пароль/i);
      fireEvent.change(flagInput, { target: { value: 'NH2SXmEBLeGWhAAvpmhjhqnKwFlyNXJw' } });
      fireEvent.click(screen.getByRole('button', { name: /ПРОВЕРИТЬ/i }));
      fireEvent.click(screen.getByRole('button', { name: /ПЕРЕЙТИ К КВИЗУ/i }));

      // Stage 3: Question 1 (Pick wrong answer: Ring 0)
      const q1Options = screen.getAllByRole('button').filter((b) => /^\[\d+\]/.test(b.textContent ?? ''));
      fireEvent.click(q1Options[0]); // Option 0 (Ring 0) is wrong (Ring 3 is correct)
      fireEvent.click(screen.getByRole('button', { name: /СЛЕДУЮЩИЙ ВОПРОС/i }));

      // Question 2 (Pick wrong answer: index 1)
      const q2Options = screen.getAllByRole('button').filter((b) => /^\[\d+\]/.test(b.textContent ?? ''));
      fireEvent.click(q2Options[1]); // Option 1 is wrong (Option 0 is correct)
      fireEvent.click(screen.getByRole('button', { name: /ЗАВЕРШИТЬ УЗЕЛ/i }));

      // User scored 0/2 (0% < 50%) -> Gated!
      expect(screen.getByText(/ТЕСТ УЗЛА НЕ СДАН \(0%\)/i)).toBeDefined();
      expect(screen.getByText(/Для завершения узла и перехода к следующим этапам необходимо набрать не менее/i)).toBeDefined();
      expect(screen.queryByText(/УЗЕЛ ОБУЧЕНИЯ УСПЕШНО ОСВОЕН/i)).toBeNull();

      // Retry button is available
      const retryBtn = screen.getByRole('button', { name: /ПЕРЕСДАТЬ ТЕСТ/i });
      expect(retryBtn).toBeDefined();
      fireEvent.click(retryBtn);

      // Back to Question 1
      expect(screen.getByText(/ВОПРОС 1 ИЗ 2/i)).toBeDefined();
    });

    it('ActiveLesson: grants completion when score is at least 50%', () => {
      render(
        <GameProvider>
          <ActiveLessonTestNode />
        </GameProvider>
      );

      // Fast forward to quiz
      fireEvent.click(screen.getByRole('button', { name: /ПЕРЕЙТИ К ПРАКТИКЕ В CLI/i }));
      fireEvent.change(screen.getByPlaceholderText(/lscpu/i), { target: { value: 'lscpu' } });
      fireEvent.click(screen.getByRole('button', { name: /ВЫПОЛНИТЬ/i }));
      fireEvent.click(screen.getByRole('button', { name: /ПЕРЕЙТИ К CTF ПОЛИГОНУ/i }));
      fireEvent.change(screen.getByPlaceholderText(/токен|пароль/i), { target: { value: 'NH2SXmEBLeGWhAAvpmhjhqnKwFlyNXJw' } });
      fireEvent.click(screen.getByRole('button', { name: /ПРОВЕРИТЬ/i }));
      fireEvent.click(screen.getByRole('button', { name: /ПЕРЕЙТИ К КВИЗУ/i }));

      // Question 1: Pick correct answer (Ring 3: index 2)
      const q1Options = screen.getAllByRole('button').filter((b) => /^\[\d+\]/.test(b.textContent ?? ''));
      fireEvent.click(q1Options[2]);
      fireEvent.click(screen.getByRole('button', { name: /СЛЕДУЮЩИЙ ВОПРОС/i }));

      // Question 2: Pick wrong answer (index 1)
      const q2Options = screen.getAllByRole('button').filter((b) => /^\[\d+\]/.test(b.textContent ?? ''));
      fireEvent.click(q2Options[1]);
      fireEvent.click(screen.getByRole('button', { name: /ЗАВЕРШИТЬ УЗЕЛ/i }));

      // User scored 1/2 (50% >= 50%) -> PASSED!
      expect(screen.getByText(/УЗЕЛ ОБУЧЕНИЯ УСПЕШНО ОСВОЕН!/i)).toBeDefined();
      expect(screen.getByText(/\+150 XP НАЧИСЛЕНО/i)).toBeDefined();
    });
  });

  describe('Curriculum Lab Gating (< 50% blocks continuation)', () => {
    it('RoleMatcherLab: blocks continuation when score is below 50%', () => {
      const onComplete = vi.fn();
      const interactive = MODULE_01_DATA.lessons[0].interactive as RoleMatcherInteractive;

      render(<RoleMatcherLab interactive={interactive} onComplete={onComplete} />);

      // Answer all 6 cases incorrectly
      for (let i = 0; i < interactive.cases.length; i++) {
        // Pick an option that is not correct
        const wrongOpt = interactive.optionsPool.find((o) => o !== interactive.cases[i].correctAnswer) || interactive.optionsPool[0];
        const btn = screen.getByRole('button', { name: new RegExp(wrongOpt, 'i') });
        fireEvent.click(btn);

        const nextBtn = screen.getByRole('button', { name: /СЛЕДУЮЩИЙ КЕЙС|ИТОГИ ТРЕНАЖЁРА/i });
        fireEvent.click(nextBtn);
      }

      // Finish screen: 0% < 50%
      expect(screen.getByText(/ТЕСТ НЕ СДАН \(МЕНЕЕ 50%\)/i)).toBeDefined();
      expect(screen.getByText(/Порог не пройден \(требуется минимум 50%\)/i)).toBeDefined();
      expect(screen.queryByRole('button', { name: /ПРОДОЛЖИТЬ/i })).toBeNull();
      expect(onComplete).not.toHaveBeenCalled();

      // Retry button exists and resets
      const retryBtn = screen.getByRole('button', { name: /ПОВТОРИТЬ/i });
      fireEvent.click(retryBtn);
      expect(screen.getByText(/КЕЙС 1 ИЗ 6/i)).toBeDefined();
    });

    it('IncidentTriageLab: blocks continuation when score is below 50%', () => {
      const onComplete = vi.fn();
      const interactive = MODULE_01_DATA.lessons[2].interactive as IncidentTriageInteractive;

      render(<IncidentTriageLab interactive={interactive} onComplete={onComplete} />);

      // Answer all 4 incidents incorrectly
      for (let i = 0; i < interactive.incidents.length; i++) {
        const wrongPillar = ['Confidentiality', 'Integrity', 'Availability'].find((p) => p !== interactive.incidents[i].violatedPillar) as string;
        const btn = screen.getByRole('button', { name: new RegExp(wrongPillar, 'i') });
        fireEvent.click(btn);

        const nextBtn = screen.getByRole('button', { name: /СЛЕДУЮЩИЙ ИНЦИДЕНТ|ИТОГИ ТРИАЖА/i });
        fireEvent.click(nextBtn);
      }

      // Finish screen: 0% < 50%
      expect(screen.getByText(/ТРИАЖ НЕ СДАН \(МЕНЕЕ 50%\)/i)).toBeDefined();
      expect(screen.getByText(/Порог не пройден \(требуется минимум 50%\)/i)).toBeDefined();
      expect(screen.queryByRole('button', { name: /ПРОДОЛЖИТЬ/i })).toBeNull();
      expect(onComplete).not.toHaveBeenCalled();
    });
  });

  describe('ErrorBoundary Terminal Fallback', () => {
    it('catches render errors and displays cyberpunk terminal fallback screen with reload button', () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const reloadMock = vi.fn();
      const originalLocation = window.location;
      Object.defineProperty(window, 'location', {
        value: { ...originalLocation, reload: reloadMock },
        writable: true
      });

      const BrokenComponent: React.FC = () => {
        throw new Error('CORRUPTED_CYBERDECK_MEMORY_DUMP');
      };

      render(
        <ErrorBoundary>
          <BrokenComponent />
        </ErrorBoundary>
      );

      // Terminal header
      expect(screen.getByText(/СИСТЕМНЫЙ СБОЙ \/\/ КРИТИЧЕСКАЯ ОШИБКА ЯДРА/i)).toBeDefined();
      expect(screen.getByText(/KERNEL_PANIC: RENDER_FAULT_DETECTED/i)).toBeDefined();

      // Error message
      expect(screen.getByText(/CORRUPTED_CYBERDECK_MEMORY_DUMP/i)).toBeDefined();

      // Reload button
      const reloadBtn = screen.getByRole('button', { name: /Перезапустить/i });
      expect(reloadBtn).toBeDefined();

      fireEvent.click(reloadBtn);
      expect(reloadMock).toHaveBeenCalledTimes(1);

      consoleErrorSpy.mockRestore();
      Object.defineProperty(window, 'location', {
        value: originalLocation,
        writable: true
      });
    });
  });

  describe('ProfileView Leaderboard Demo Banner', () => {
    it('renders explicit DEMO badge above network tiers table', async () => {
      const { ProfileView } = await import('../components/ProfileView');
      render(
        <GameProvider>
          <ProfileView />
        </GameProvider>
      );

      const demoNotice = screen.getByText(/ДЕМО: рейтинг будет доступен позже/i);
      expect(demoNotice).toBeDefined();
    });
  });

  describe('App URL Case Import with window.confirm', () => {
    beforeEach(() => {
      localStorage.clear();
      vi.clearAllMocks();
    });

    it('prompts window.confirm and imports case only when confirmed', async () => {
      const { compressToEncodedURIComponent } = await import('lz-string');
      const App = (await import('../App')).default;

      const validPayload = {
        v: 1,
        title: 'Custom Infiltration',
        author: 'GhostSec',
        diff: 'Hard' as const,
        scen: 'Investigate infiltration',
        sys: 'Debian 12 Target',
        logs: [{ src: 'auth.log', text: 'accepted password' }],
        tasks: [{ id: 't1', q: 'Target?', hint: 'look at log', hash: 'a'.repeat(64) }]
      };
      const token = compressToEncodedURIComponent(JSON.stringify(validPayload));

      // 1. User cancels confirm
      const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
      const originalLocation = window.location;

      // Mock URL hash with #case=...
      Object.defineProperty(window, 'location', {
        value: {
          ...originalLocation,
          search: '',
          hash: `#case=${token}`
        },
        writable: true
      });

      const { unmount } = render(<App />);

      expect(confirmSpy).toHaveBeenCalledWith(
        'Импортировать кейс "[COMMUNITY] Custom Infiltration" от GhostSec?'
      );
      // Case not activated because user refused
      expect(screen.queryByText(/РЕДАКТОР ОТЧЕТА/i)).toBeNull();

      unmount();

      // 2. User accepts confirm
      confirmSpy.mockReturnValue(true);
      Object.defineProperty(window, 'location', {
        value: {
          ...originalLocation,
          search: `?case=${token}`,
          hash: ''
        },
        writable: true
      });

      render(<App />);
      expect(confirmSpy).toHaveBeenCalledWith(
        'Импортировать кейс "[COMMUNITY] Custom Infiltration" от GhostSec?'
      );

      // Restoring location
      Object.defineProperty(window, 'location', {
        value: originalLocation,
        writable: true
      });
    });

    it('prompts window.confirm when hashchange event fires with #case=...', async () => {
      const { compressToEncodedURIComponent } = await import('lz-string');
      const App = (await import('../App')).default;

      const dynamicPayload = {
        v: 1,
        title: 'Dynamic Hash Case',
        author: 'NetRunner',
        diff: 'Easy' as const,
        scen: 'Investigate dynamic case',
        sys: 'Alpine Linux',
        logs: [{ src: 'syslog', text: 'error found' }],
        tasks: [{ id: 't1', q: 'What error?', hint: 'check log', hash: 'b'.repeat(64) }]
      };
      const token = compressToEncodedURIComponent(JSON.stringify(dynamicPayload));

      const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
      const originalLocation = window.location;

      Object.defineProperty(window, 'location', {
        value: {
          ...originalLocation,
          search: '',
          hash: ''
        },
        writable: true
      });

      const { unmount } = render(<App />);
      expect(confirmSpy).not.toHaveBeenCalled();

      // Trigger hashchange event
      Object.defineProperty(window, 'location', {
        value: {
          ...originalLocation,
          search: '',
          hash: `#case=${token}`
        },
        writable: true
      });
      fireEvent(window, new Event('hashchange'));

      expect(confirmSpy).toHaveBeenCalledWith(
        'Импортировать кейс "[COMMUNITY] Dynamic Hash Case" от NetRunner?'
      );

      unmount();
      Object.defineProperty(window, 'location', {
        value: originalLocation,
        writable: true
      });
    });
  });
});
