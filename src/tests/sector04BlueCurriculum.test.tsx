import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { GameProvider } from '../context/GameContext';
import { ModularLessonPlayer } from '../components/curriculum/ModularLessonPlayer';
import { MODULE_B16_DATA } from '../data/moduleB16Data';
import { MODULE_B17_DATA } from '../data/moduleB17Data';
import { MODULE_B18_DATA } from '../data/moduleB18Data';
import { SECTORS_DATA } from '../data/roadmapData';
import { REPORT_RUBRICS, evaluateIncidentReport } from '../utils/reportEvaluator';
import {
  CURRICULUM_MODULES_LIST,
  SECTOR_0_MODULES_LIST,
  SECTOR_1_MODULES_LIST,
  SECTOR_2_MODULES_LIST,
  SECTOR_4_MODULES_LIST,
  getModuleCode,
  getModuleQuizNodeId,
  getNextRecommendedNode,
  resolveModuleByNodeId
} from '../data/curriculumRegistry';

const EXPECTED_BLUE_MODULES = [MODULE_B16_DATA, MODULE_B17_DATA, MODULE_B18_DATA];

describe('Sector 4 Blue Defense Curriculum (B16-B18 + Boss Raid 4)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('registers all 3 Blue modules (B16-B18) in SECTOR_4_MODULES_LIST and resolves all node/quiz aliases', () => {
    expect(SECTOR_4_MODULES_LIST).toHaveLength(3);
    expect(SECTOR_4_MODULES_LIST).toEqual(EXPECTED_BLUE_MODULES);

    for (const mod of EXPECTED_BLUE_MODULES) {
      const code = getModuleCode(mod);
      expect(code).toMatch(/^B(16|17|18)$/);
      expect(getModuleQuizNodeId(mod)).toBe(`${mod.moduleId}_quiz`);

      expect(resolveModuleByNodeId(mod.moduleId)?.module).toBe(mod);
      expect(resolveModuleByNodeId(mod.lessons[0].lessonId)?.lessonId).toBe(mod.lessons[0].lessonId);
      expect(resolveModuleByNodeId(`${mod.moduleId}_quiz`)?.mode).toBe('quiz');
      expect(resolveModuleByNodeId(`module_${mod.moduleNumber}_quiz`)?.module).toBe(mod);
    }
  });

  it('validates B16-B18 structural integrity, unique IDs, interactives, quizzes, and CyberDefenders/LetsDefend externalLabs', () => {
    const seenLessonIds = new Set<string>();
    const seenQuizIds = new Set<string>();
    const seenCaseIds = new Set<string>();
    let totalHttpInspectCases = 0;

    for (const mod of EXPECTED_BLUE_MODULES) {
      expect(mod.sectorId).toBe(4);
      expect(mod.track).toBe('blue');
      expect(mod.examXp).toBe(550);
      expect(mod.lessons).toHaveLength(4);
      expect(mod.quiz).toHaveLength(15);
      expect(['CyberDefenders', 'LetsDefend']).toContain(mod.externalLab?.platform);
      expect(mod.externalLab?.url.startsWith('https://')).toBe(true);
      expect(mod.externalLab?.isFree).toBe(true);

      for (const lesson of mod.lessons) {
        expect(seenLessonIds.has(lesson.lessonId)).toBe(false);
        seenLessonIds.add(lesson.lessonId);
        expect(lesson.screens.length).toBeGreaterThanOrEqual(2);
        for (const s of lesson.screens) {
          expect((s.bullets || []).length).toBeGreaterThanOrEqual(2);
        }

        if (lesson.interactive?.type === 'http_inspect') {
          for (const c of lesson.interactive.cases) {
            expect(seenCaseIds.has(c.caseId)).toBe(false);
            seenCaseIds.add(c.caseId);
            totalHttpInspectCases += 1;
            expect(c.vulnerableLineIndex).toBeGreaterThanOrEqual(0);
            expect(c.vulnerableLineIndex).toBeLessThan(c.lines.length);
            expect(c.patches.length).toBeGreaterThanOrEqual(3);
            expect(c.patches.filter((p) => p.isSecure).length).toBe(1);
          }
        }
      }

      for (const q of mod.quiz) {
        expect(seenQuizIds.has(q.id)).toBe(false);
        seenQuizIds.add(q.id);
        expect(q.options).toHaveLength(4);
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(4);
        expect(q.explanation.length).toBeGreaterThan(15);
        expect((q.topicTags || []).length).toBeGreaterThanOrEqual(1);
      }
    }

    expect(seenLessonIds.size).toBe(12);
    expect(seenQuizIds.size).toBe(45);
    expect(totalHttpInspectCases).toBeGreaterThanOrEqual(10);
  });

  it('populates Sector 4 Blue Boss Raid (boss_fight_4) and validates its report rubric', () => {
    const sec4 = SECTORS_DATA.find((s) => s.id === 4);
    expect(sec4).toBeDefined();
    expect(sec4?.track).toBe('blue');
    expect(sec4?.bossChallenge.logs.length).toBeGreaterThan(200);
    expect(sec4?.bossChallenge.questions).toHaveLength(5);
    expect(sec4?.bossChallenge.requiredReport).toBe(true);

    for (const q of sec4!.bossChallenge.questions) {
      expect(q.options).toHaveLength(4);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThan(4);
      expect((q.topicTags || []).length).toBeGreaterThanOrEqual(1);
    }

    const rubric = REPORT_RUBRICS.boss_fight_4;
    expect(rubric).toBeDefined();

    const approved = evaluateIncidentReport(
      {
        caseId: 'boss_fight_4',
        executiveSummary:
          'Подтверждён критический APT-инцидент с компрометацией рабочей станции WS-FIN-08, файлового сервера FS-CORP-02 и эксфильтрацией финансового архива.',
        timelineIoCs:
          '09:12 запуск mshta.exe на WS-FIN-08; 09:14 C2-маяк к 198.51.100.91 (cdn-fin-sync.example); 09:28 вход svc_backup_fin на FS-CORP-02; 09:33 закрепление sync_agent.exe; 09:41 выгрузка finance_q4_archive.7z.',
        rootCauseAnalysis:
          'Первопричиной стали фишинг через Excel с запуском mshta.exe, отсутствие блокировки C2-маяка, боковое перемещение под сервисной учёткой и закрепление через schtasks.',
        remediationPlan:
          'Выполнить EDR-изоляцию обоих хостов с сохранением RAM, заблокировать C2-домен и IP, провести отзыв и ротацию паролей, удалить задачу schtasks, внедрить правило Sigma и микросегментацию Zero Trust.'
      },
      rubric
    );
    expect(approved.status).toBe('APPROVED');
    expect(approved.percentage).toBeGreaterThanOrEqual(90);

    const rejected = evaluateIncidentReport(
      {
        caseId: 'boss_fight_4',
        executiveSummary: 'Инцидент',
        timelineIoCs: 'пусто',
        rootCauseAnalysis: 'вирус',
        remediationPlan: 'выключить'
      },
      rubric
    );
    expect(rejected.status).toBe('REJECTED');
  });

  it('routes blue-track users sequentially through B16 -> B18 after SEC-0, SEC-1, and Blue SEC-2', () => {
    const completedBeforeB16 = [
      ...SECTOR_0_MODULES_LIST.map((m) => m.moduleId),
      ...SECTOR_1_MODULES_LIST.map((m) => m.moduleId),
      ...SECTOR_2_MODULES_LIST.filter((m) => m.track !== 'red').map((m) => m.moduleId)
    ];

    expect(getNextRecommendedNode(completedBeforeB16, 'blue').module.moduleId).toBe('mod_b16');
    expect(
      getNextRecommendedNode([...completedBeforeB16, 'mod_b16'], 'blue').module.moduleId
    ).toBe('mod_b17');
    expect(
      getNextRecommendedNode([...completedBeforeB16, 'mod_b16', 'mod_b17'], 'blue').module.moduleId
    ).toBe('mod_b18');

    const allDone = CURRICULUM_MODULES_LIST.map((m) => m.moduleId);
    expect(getNextRecommendedNode(allDone, 'blue').isAllCompleted).toBe(true);
  });

  it('renders ModularLessonPlayer cleanly for B16 and B18', () => {
    const { unmount } = render(
      <GameProvider>
        <ModularLessonPlayer
          moduleData={MODULE_B16_DATA}
          initialLessonId="les_b16_1"
          onBackToRoadmap={() => {}}
        />
      </GameProvider>
    );
    expect(screen.getByText(/От реактивных алертов к проактивной охоте/i)).toBeInTheDocument();
    unmount();

    render(
      <GameProvider>
        <ModularLessonPlayer
          moduleData={MODULE_B18_DATA}
          initialLessonId="les_b18_1"
          onBackToRoadmap={() => {}}
        />
      </GameProvider>
    );
    expect(screen.getByText(/Зачем нужны CIS Benchmarks/i)).toBeInTheDocument();
  });
});
