import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { GameProvider } from '../context/GameContext';
import { ModularLessonPlayer } from '../components/curriculum/ModularLessonPlayer';
import { MODULE_R16_DATA } from '../data/moduleR16Data';
import {
  CURRICULUM_MODULES_LIST,
  SECTOR_0_MODULES_LIST,
  SECTOR_1_MODULES_LIST,
  SECTOR_2_MODULES_LIST,
  SECTOR_3_MODULES_LIST,
  getModuleCode,
  getModuleQuizNodeId,
  getNextRecommendedNode,
  resolveModuleByNodeId
} from '../data/curriculumRegistry';

describe('Sector 3 Red Web Security Curriculum (R16)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('registers R16 in SECTOR_3_MODULES_LIST and resolves all node/quiz aliases', () => {
    expect(SECTOR_3_MODULES_LIST).toContain(MODULE_R16_DATA);
    expect(getModuleCode(MODULE_R16_DATA)).toBe('R16');
    expect(getModuleQuizNodeId(MODULE_R16_DATA)).toBe('mod_r16_quiz');

    expect(resolveModuleByNodeId('mod_r16')?.module).toBe(MODULE_R16_DATA);
    expect(resolveModuleByNodeId('les_r16_3')?.lessonId).toBe('les_r16_3');
    expect(resolveModuleByNodeId('mod_r16_quiz')?.mode).toBe('quiz');
    expect(resolveModuleByNodeId('module_16_quiz')?.module).toBe(MODULE_R16_DATA);
  });

  it('validates R16 structural integrity, http_inspect cases, quiz, and PortSwigger externalLab', () => {
    expect(MODULE_R16_DATA.sectorId).toBe(3);
    expect(MODULE_R16_DATA.track).toBe('red');
    expect(MODULE_R16_DATA.lessons).toHaveLength(4);
    expect(MODULE_R16_DATA.quiz).toHaveLength(15);
    expect(MODULE_R16_DATA.externalLab?.url.startsWith('https://')).toBe(true);
    expect(MODULE_R16_DATA.externalLab?.isFree).toBe(true);

    let httpInspectCount = 0;
    for (const lesson of MODULE_R16_DATA.lessons) {
      expect(lesson.screens.length).toBeGreaterThanOrEqual(2);
      for (const s of lesson.screens) {
        expect((s.bullets || []).length).toBeGreaterThanOrEqual(2);
      }
      if (lesson.interactive?.type === 'http_inspect') {
        for (const c of lesson.interactive.cases) {
          httpInspectCount += 1;
          expect(c.vulnerableLineIndex).toBeGreaterThanOrEqual(0);
          expect(c.vulnerableLineIndex).toBeLessThan(c.lines.length);
          expect(c.patches.length).toBeGreaterThanOrEqual(2);
          expect(c.patches.filter((p) => p.isSecure).length).toBe(1);
        }
      }
    }
    expect(httpInspectCount).toBeGreaterThanOrEqual(8);

    for (const q of MODULE_R16_DATA.quiz) {
      expect(q.options).toHaveLength(4);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThan(4);
      expect(q.explanation.length).toBeGreaterThan(15);
      expect((q.topicTags || []).length).toBeGreaterThanOrEqual(1);
    }
  });

  it('routes red-track users to R16 right after completing SEC-0, SEC-1, and Red SEC-2 modules', () => {
    const completedBeforeR16 = [
      ...SECTOR_0_MODULES_LIST.map((m) => m.moduleId),
      ...SECTOR_1_MODULES_LIST.map((m) => m.moduleId),
      ...SECTOR_2_MODULES_LIST.filter((m) => m.track !== 'blue').map((m) => m.moduleId)
    ];

    const next = getNextRecommendedNode(completedBeforeR16, 'red');
    expect(next.module.moduleId).toBe('mod_r16');
    expect(next.targetNodeId).toBe('les_r16_1');
    expect(next.isAllCompleted).toBe(false);

    const allDone = CURRICULUM_MODULES_LIST.map((m) => m.moduleId);
    expect(getNextRecommendedNode(allDone, 'red').isAllCompleted).toBe(true);
  });

  it('renders ModularLessonPlayer cleanly for R16', () => {
    render(
      <GameProvider>
        <ModularLessonPlayer
          moduleData={MODULE_R16_DATA}
          initialLessonId="les_r16_1"
          onBackToRoadmap={() => {}}
        />
      </GameProvider>
    );

    expect(screen.getByText(/Сырой HTTP-запрос и граница доверия/i)).toBeInTheDocument();
  });
});
