import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { GameProvider } from '../context/GameContext';
import { ModularLessonPlayer } from '../components/curriculum/ModularLessonPlayer';
import { MODULE_R16_DATA } from '../data/moduleR16Data';
import { MODULE_R17_DATA } from '../data/moduleR17Data';
import { MODULE_R18_DATA } from '../data/moduleR18Data';
import { MODULE_R19_DATA } from '../data/moduleR19Data';
import { MODULE_R20_DATA } from '../data/moduleR20Data';
import { SECTORS_DATA } from '../data/roadmapData';
import { REPORT_RUBRICS, evaluateIncidentReport } from '../utils/reportEvaluator';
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

const EXPECTED_RED_MODULES = [
  MODULE_R16_DATA,
  MODULE_R17_DATA,
  MODULE_R18_DATA,
  MODULE_R19_DATA,
  MODULE_R20_DATA
];

describe('Sector 3 Red Web Security Curriculum (R16-R20 + Boss Raid 3)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('registers all 5 Red modules (R16-R20) in SECTOR_3_MODULES_LIST and resolves all node/quiz aliases', () => {
    expect(SECTOR_3_MODULES_LIST).toHaveLength(5);
    expect(SECTOR_3_MODULES_LIST).toEqual(EXPECTED_RED_MODULES);

    for (const mod of EXPECTED_RED_MODULES) {
      const code = getModuleCode(mod);
      expect(code).toMatch(/^R(16|17|18|19|20)$/);
      expect(getModuleQuizNodeId(mod)).toBe(`${mod.moduleId}_quiz`);

      expect(resolveModuleByNodeId(mod.moduleId)?.module).toBe(mod);
      expect(resolveModuleByNodeId(mod.lessons[0].lessonId)?.lessonId).toBe(mod.lessons[0].lessonId);
      expect(resolveModuleByNodeId(`${mod.moduleId}_quiz`)?.mode).toBe('quiz');
      expect(resolveModuleByNodeId(`module_${mod.moduleNumber}_quiz`)?.module).toBe(mod);
    }
  });

  it('validates R16-R20 structural integrity, unique IDs, interactives, quizzes, and PortSwigger externalLabs', () => {
    const seenLessonIds = new Set<string>();
    const seenQuizIds = new Set<string>();
    const seenCaseIds = new Set<string>();
    let totalHttpInspectCases = 0;

    for (const mod of EXPECTED_RED_MODULES) {
      expect(mod.sectorId).toBe(3);
      expect(mod.track).toBe('red');
      expect(mod.examXp).toBe(550);
      expect(mod.lessons).toHaveLength(4);
      expect(mod.quiz).toHaveLength(15);
      expect(mod.externalLab?.platform).toBe('PortSwigger');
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

    expect(seenLessonIds.size).toBe(20);
    expect(seenQuizIds.size).toBe(75);
    expect(totalHttpInspectCases).toBeGreaterThanOrEqual(30);
  });

  it('populates Sector 3 Red Boss Raid (boss_fight_3) and validates its report rubric', () => {
    const sec3 = SECTORS_DATA.find((s) => s.id === 3);
    expect(sec3).toBeDefined();
    expect(sec3?.track).toBe('red');
    expect(sec3?.bossChallenge.logs.length).toBeGreaterThan(200);
    expect(sec3?.bossChallenge.questions).toHaveLength(5);
    expect(sec3?.bossChallenge.requiredReport).toBe(true);

    for (const q of sec3!.bossChallenge.questions) {
      expect(q.options).toHaveLength(4);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThan(4);
      expect((q.topicTags || []).length).toBeGreaterThanOrEqual(1);
    }

    const rubric = REPORT_RUBRICS.boss_fight_3;
    expect(rubric).toBeDefined();

    const approved = evaluateIncidentReport(
      {
        caseId: 'boss_fight_3',
        executiveSummary:
          'В ходе расследования подтверждена сквозная компрометация веб-API, облачного узла web-app-01 и доменной среды Active Directory через цепочку атак.',
        timelineIoCs:
          '18:10 атака с внешнего IP 203.0.113.77 по BOLA и SQLi; 18:15 SSRF на 169.254.169.254; 18:21 запуск SUID /usr/bin/find; 18:27 Event ID 4769 (0x17) к MSSQLSvc/db01.corp.local:1433.',
        rootCauseAnalysis:
          'Первопричиной стали отсутствие проверки авторизации (BOLA) и параметризации SQL, незащищённый SSRF к IMDSv1, лишний SUID root на бинарнике find и RC4-шифрование при Kerberoasting.',
        remediationPlan:
          'Внедрить параметризованные запросы и проверку tenantId, перевести облако на IMDSv2 с блокировкой приватных IP в egress, снять SUID с find, перевести MSSQLSvc на gMSA с AES и провести ротацию токенов.'
      },
      rubric
    );
    expect(approved.status).toBe('APPROVED');
    expect(approved.percentage).toBeGreaterThanOrEqual(90);

    const rejected = evaluateIncidentReport(
      {
        caseId: 'boss_fight_3',
        executiveSummary: 'Все сломалось',
        timelineIoCs: 'нет логов',
        rootCauseAnalysis: 'хакеры',
        remediationPlan: 'перезагрузить'
      },
      rubric
    );
    expect(rejected.status).toBe('REJECTED');
  });

  it('routes red-track users sequentially through R16 -> R20 after SEC-0, SEC-1, and Red SEC-2', () => {
    const completedBeforeR16 = [
      ...SECTOR_0_MODULES_LIST.map((m) => m.moduleId),
      ...SECTOR_1_MODULES_LIST.map((m) => m.moduleId),
      ...SECTOR_2_MODULES_LIST.filter((m) => m.track !== 'blue').map((m) => m.moduleId)
    ];

    expect(getNextRecommendedNode(completedBeforeR16, 'red').module.moduleId).toBe('mod_r16');
    expect(
      getNextRecommendedNode([...completedBeforeR16, 'mod_r16'], 'red').module.moduleId
    ).toBe('mod_r17');
    expect(
      getNextRecommendedNode([...completedBeforeR16, 'mod_r16', 'mod_r17', 'mod_r18', 'mod_r19'], 'red')
        .module.moduleId
    ).toBe('mod_r20');

    const allDone = CURRICULUM_MODULES_LIST.map((m) => m.moduleId);
    expect(getNextRecommendedNode(allDone, 'red').isAllCompleted).toBe(true);
  });

  it('renders ModularLessonPlayer cleanly for R17 and R20', () => {
    const { unmount } = render(
      <GameProvider>
        <ModularLessonPlayer
          moduleData={MODULE_R17_DATA}
          initialLessonId="les_r17_1"
          onBackToRoadmap={() => {}}
        />
      </GameProvider>
    );
    expect(screen.getByText(/Смешение кода и данных в SQL-запросе/i)).toBeInTheDocument();
    unmount();

    render(
      <GameProvider>
        <ModularLessonPlayer
          moduleData={MODULE_R20_DATA}
          initialLessonId="les_r20_1"
          onBackToRoadmap={() => {}}
        />
      </GameProvider>
    );
    expect(screen.getByText(/Зачем нужен системный Web Recon/i)).toBeInTheDocument();
  });
});
