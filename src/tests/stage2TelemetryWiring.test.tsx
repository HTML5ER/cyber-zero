import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import React from 'react';
import App from '../App';
import { ModularLessonPlayer } from '../components/curriculum/ModularLessonPlayer';
import { BlitzArcade } from '../components/BlitzArcade';
import { GameProvider } from '../context/GameContext';
import { useGame } from '../context/useGame';
import { BLITZ_COMMANDS } from '../data/blitzData';
import type { CurriculumLesson, CurriculumModule } from '../types';
import { getFunnelSummary, getTelemetryEvents, resetTelemetry } from '../utils/telemetry';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

const MOCK_MODULE: CurriculumModule = {
  moduleId: 'mod_test_telemetry',
  moduleNumber: 7,
  sectorId: 1,
  track: 'core',
  title: 'Test Telemetry Module',
  subtitle: 'Testing lesson_start, lesson_complete, and bullet whitespace',
  estimatedMinutes: 5,
  examXp: 250,
  lessons: [
    {
      lessonId: 'test_lesson_1',
      title: '7.1 First Lesson',
      screens: [
        {
          screenId: 'scr_1',
          title: 'Screen One',
          content: 'Intro text for screen one.',
          bullets: ['Line one\nSub-bullet line two']
        }
      ],
      interactive: undefined as unknown as CurriculumLesson['interactive']
    },
    {
      lessonId: 'test_lesson_2',
      title: '7.2 Second Lesson',
      screens: [
        {
          screenId: 'scr_2',
          title: 'Screen Two',
          content: 'Intro text for screen two.'
        }
      ],
      interactive: undefined as unknown as CurriculumLesson['interactive']
    }
  ],
  quiz: [
    {
      id: 'q1',
      question: 'Sample question?',
      options: ['A', 'B', 'C', 'D'],
      correctIndex: 0,
      explanation: 'A is correct.',
      topicTags: ['test']
    }
  ]
};

describe('stage2TelemetryWiring: call-site telemetry & bullet formatting', () => {
  beforeEach(() => {
    localStorage.clear();
    resetTelemetry();
    vi.clearAllMocks();
  });

  it('tracks app_open exactly once on App mount even under React.StrictMode', async () => {
    render(
      <React.StrictMode>
        <App />
      </React.StrictMode>
    );

    await waitFor(() => {
      const summary = getFunnelSummary();
      expect(summary.counts.app_open).toBe(1);
    });

    const events = getTelemetryEvents().filter((e) => e.event === 'app_open');
    expect(events).toHaveLength(1);
    expect(events[0].props.track).toBe('core');
  });

  it('tracks lesson_start & lesson_complete in ModularLessonPlayer and renders bullets with whitespace-pre-line', () => {
    render(
      <React.StrictMode>
        <GameProvider>
          <ModularLessonPlayer moduleData={MOCK_MODULE} onBackToRoadmap={vi.fn()} />
        </GameProvider>
      </React.StrictMode>
    );

    // 1. lesson_start fired once despite StrictMode
    const starts = getTelemetryEvents().filter((e) => e.event === 'lesson_start');
    expect(starts).toHaveLength(1);
    expect(starts[0].props).toMatchObject({
      track: 'core',
      sectorId: 1,
      moduleNumber: 7,
      nodeId: 'test_lesson_1',
      mode: 'lesson'
    });

    // 2. Bullet div has whitespace-pre-line for embedded \n sub-lists
    const bulletText = screen.getByText(/Sub-bullet line two/);
    expect(bulletText.className).toContain('whitespace-pre-line');

    // 3. Advance from screen 0 to lesson complete screen
    const nextBtn = screen.getByRole('button', { name: /ЗАВЕРШИТЬ/i });
    fireEvent.click(nextBtn);

    // 4. Finish lesson 1 -> fires lesson_complete and transitions to lesson 2 (lesson_start)
    const finishBtn = screen.getByRole('button', { name: /СЛЕДУЮЩИЙ ШАГ/i });
    fireEvent.click(finishBtn);

    const completes = getTelemetryEvents().filter((e) => e.event === 'lesson_complete');
    expect(completes).toHaveLength(1);
    expect(completes[0].props).toMatchObject({
      track: 'core',
      sectorId: 1,
      moduleNumber: 7,
      nodeId: 'test_lesson_1',
      mode: 'lesson',
      status: 'passed'
    });

    const allStarts = getTelemetryEvents().filter((e) => e.event === 'lesson_start');
    expect(allStarts).toHaveLength(2);
    expect(allStarts[1].props.nodeId).toBe('test_lesson_2');
  });

  it('tracks blitz_finish on CLI Assembly success in BlitzArcade', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);

    const UnlockedBlitz: React.FC = () => {
      const { completeNode } = useGame();
      React.useEffect(() => {
        completeNode('les_01_01', 10);
        completeNode('les_01_02', 10);
      }, [completeNode]);
      return <BlitzArcade />;
    };

    render(
      <GameProvider>
        <UnlockedBlitz />
      </GameProvider>
    );

    // Start CLI Speed Assembly
    fireEvent.click(screen.getByRole('button', { name: /Запустить CLI Speed Assembly/i }));

    // Determine the rendered task by matching its scenario text
    const matchedTask = BLITZ_COMMANDS.find((cmd) => screen.queryByText(cmd.scenario) !== null);
    expect(matchedTask).toBeDefined();

    // Click each token of targetCommand in order
    const tokens = matchedTask!.targetCommand.split(' ');
    for (const token of tokens) {
      const tokenButtons = screen.getAllByRole('button', { name: token });
      const poolButton = tokenButtons.find((btn) => btn.textContent?.trim() === token);
      expect(poolButton).toBeDefined();
      fireEvent.click(poolButton!);
    }

    fireEvent.click(screen.getByRole('button', { name: /ВЫПОЛНИТЬ/i }));

    const blitzEvents = getTelemetryEvents().filter((e) => e.event === 'blitz_finish');
    expect(blitzEvents).toHaveLength(1);
    expect(blitzEvents[0].props).toMatchObject({
      track: 'core',
      mode: 'assembly',
      status: 'passed',
      scorePct: 100
    });
  });
});
