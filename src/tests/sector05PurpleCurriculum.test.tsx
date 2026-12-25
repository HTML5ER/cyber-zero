import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { GameProvider } from '../context/GameContext';
import { ModularLessonPlayer } from '../components/curriculum/ModularLessonPlayer';
import { MODULE_P21_DATA } from '../data/moduleP21Data';
import { MODULE_P22_DATA } from '../data/moduleP22Data';
import { MODULE_P23_DATA } from '../data/moduleP23Data';
import { MODULE_P24_DATA } from '../data/moduleP24Data';
import { MODULE_P25_DATA } from '../data/moduleP25Data';
import { SECTORS_DATA } from '../data/roadmapData';
import { REPORT_RUBRICS, evaluateIncidentReport } from '../utils/reportEvaluator';
import {
  CURRICULUM_MODULES_LIST,
  SECTOR_0_MODULES_LIST,
  SECTOR_1_MODULES_LIST,
  SECTOR_2_MODULES_LIST,
  SECTOR_3_MODULES_LIST,
  SECTOR_4_MODULES_LIST,
  SECTOR_5_MODULES_LIST,
  getModuleCode,
  getModuleQuizNodeId,
  getNextRecommendedNode,
  resolveModuleByNodeId
} from '../data/curriculumRegistry';

const EXPECTED_PURPLE_MODULES = [
  MODULE_P21_DATA,
  MODULE_P22_DATA,
  MODULE_P23_DATA,
  MODULE_P24_DATA,
  MODULE_P25_DATA
];

describe('Sector 5 Purple AppSec, Cloud & Career Curriculum (P21-P25 + Boss Raid 5)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('registers all 5 Purple modules (P21-P25) in SECTOR_5_MODULES_LIST and resolves all node/quiz aliases', () => {
    expect(SECTOR_5_MODULES_LIST).toHaveLength(5);
    expect(SECTOR_5_MODULES_LIST).toEqual(EXPECTED_PURPLE_MODULES);
    expect(CURRICULUM_MODULES_LIST).toHaveLength(28);

    for (const mod of EXPECTED_PURPLE_MODULES) {
      const code = getModuleCode(mod);
      expect(code).toMatch(/^P(21|22|23|24|25)$/);
      expect(getModuleQuizNodeId(mod)).toBe(`${mod.moduleId}_quiz`);

      expect(resolveModuleByNodeId(mod.moduleId)?.module).toBe(mod);
      expect(resolveModuleByNodeId(mod.lessons[0].lessonId)?.lessonId).toBe(mod.lessons[0].lessonId);
      expect(resolveModuleByNodeId(`${mod.moduleId}_quiz`)?.mode).toBe('quiz');
      expect(resolveModuleByNodeId(`module_${mod.moduleNumber}_quiz`)?.module).toBe(mod);
    }
  });

  it('validates P21-P25 structural integrity, unique IDs, interactives, and quizzes', () => {
    const seenLessonIds = new Set<string>();
    const seenQuizIds = new Set<string>();
    const seenCaseIds = new Set<string>();
    let totalHttpInspectCases = 0;

    for (const mod of EXPECTED_PURPLE_MODULES) {
      expect(mod.sectorId).toBe(5);
      expect(mod.track).toBe('purple');
      expect(mod.examXp).toBe(600);
      expect(mod.lessons).toHaveLength(4);
      expect(mod.quiz).toHaveLength(15);

      if (mod.externalLab) {
        expect(mod.externalLab.url.startsWith('https://')).toBe(true);
        expect(mod.externalLab.isFree).toBe(true);
      }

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

        if (lesson.interactive?.type === 'role_matcher') {
          for (const c of lesson.interactive.cases) {
            expect(lesson.interactive.optionsPool).toContain(c.correctAnswer);
          }
        }

        if (lesson.interactive?.type === 'vector_triage') {
          for (const sc of lesson.interactive.scenarios) {
            expect(sc.options.filter((o) => o.isOptimal).length).toBe(1);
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
    expect(totalHttpInspectCases).toBeGreaterThanOrEqual(20);
  });

  it('populates Sector 5 Purple Boss Raid (boss_fight_5) and validates its report rubric', () => {
    const sec5 = SECTORS_DATA.find((s) => s.id === 5);
    expect(sec5).toBeDefined();
    expect(sec5?.track).toBe('purple');
    expect(sec5?.bossChallenge.logs.length).toBeGreaterThan(200);
    expect(sec5?.bossChallenge.questions).toHaveLength(5);
    expect(sec5?.bossChallenge.requiredReport).toBe(true);

    for (const q of sec5!.bossChallenge.questions) {
      expect(q.options).toHaveLength(4);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThan(4);
      expect((q.topicTags || []).length).toBeGreaterThanOrEqual(1);
    }

    const rubric = REPORT_RUBRICS.boss_fight_5;
    expect(rubric).toBeDefined();

    const approved = evaluateIncidentReport(
      {
        caseId: 'boss_fight_5',
        executiveSummary:
          'Подтверждён сквозной инцидент компрометации CI/CD и облачного S3-бакета FinPay с утечкой базы персональных данных клиентов.',
        timelineIoCs:
          '14:08 актор ext-fork-user атаковал release.yml; 14:11 роль ci-deploy-admin открыла бакет finpay-prod-backups; 14:14 с IP 203.0.113.77 скачан дамп customers_2026.sql.gz; в коде ordersRepo.ts найден finpay-dev-secret.',
        rootCauseAnalysis:
          'Первопричиной стали дефолтный JWT секрет и ORDER BY без allowlist, Script Injection в pull_request_target с permissions write-all, wildcard политика IAM и отсутствие защиты публичного S3.',
        remediationPlan:
          'Отозвать и провести ротацию IAM-ключей, включить S3 Block Public Access, перевести CI на OIDC и Semgrep/Trivy, закрыть ORDER BY через allowlist и KMS, выполнить уведомление по 152-ФЗ/GDPR и аудит прав по ISO 27001.'
      },
      rubric
    );
    expect(approved.status).toBe('APPROVED');
    expect(approved.percentage).toBeGreaterThanOrEqual(90);

    const rejected = evaluateIncidentReport(
      {
        caseId: 'boss_fight_5',
        executiveSummary: 'Взлом',
        timelineIoCs: 'ничего',
        rootCauseAnalysis: 'баг',
        remediationPlan: 'починить'
      },
      rubric
    );
    expect(rejected.status).toBe('REJECTED');
  });

  it('routes purple-track users sequentially through P21 -> P25 after SEC-0..SEC-4', () => {
    const completedBeforeP21 = [
      ...SECTOR_0_MODULES_LIST.map((m) => m.moduleId),
      ...SECTOR_1_MODULES_LIST.map((m) => m.moduleId),
      ...SECTOR_2_MODULES_LIST.map((m) => m.moduleId),
      ...SECTOR_3_MODULES_LIST.map((m) => m.moduleId),
      ...SECTOR_4_MODULES_LIST.map((m) => m.moduleId)
    ];

    expect(getNextRecommendedNode(completedBeforeP21, 'purple').module.moduleId).toBe('mod_p21');
    expect(
      getNextRecommendedNode([...completedBeforeP21, 'mod_p21'], 'purple').module.moduleId
    ).toBe('mod_p22');
    expect(
      getNextRecommendedNode(
        [...completedBeforeP21, 'mod_p21', 'mod_p22', 'mod_p23', 'mod_p24'],
        'purple'
      ).module.moduleId
    ).toBe('mod_p25');

    const allDone = CURRICULUM_MODULES_LIST.map((m) => m.moduleId);
    expect(getNextRecommendedNode(allDone, 'purple').isAllCompleted).toBe(true);
  });

  it('renders ModularLessonPlayer cleanly for P21 and P25', () => {
    const { unmount } = render(
      <GameProvider>
        <ModularLessonPlayer
          moduleData={MODULE_P21_DATA}
          initialLessonId="les_p21_1"
          onBackToRoadmap={() => {}}
        />
      </GameProvider>
    );
    expect(screen.getByText(/Зачем нужен режим AEAD/i)).toBeInTheDocument();
    unmount();

    render(
      <GameProvider>
        <ModularLessonPlayer
          moduleData={MODULE_P25_DATA}
          initialLessonId="les_p25_1"
          onBackToRoadmap={() => {}}
        />
      </GameProvider>
    );
    expect(screen.getByText(/Куда реально зайти на позицию Junior/i)).toBeInTheDocument();
  });
});
