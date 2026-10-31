import type { CurriculumModule } from '../types';
import { MODULE_01_DATA } from './module01Data';
import { MODULE_02_DATA } from './module02Data';

/**
 * Universal Registry of CYBER//ZERO Curriculum Modules (M01..M05).
 * Eliminates hardcoded if/else routing across the app.
 */
export const CURRICULUM_MODULES_LIST: CurriculumModule[] = [
  MODULE_01_DATA,
  MODULE_02_DATA
];

export const CURRICULUM_MODULES_MAP: Record<string, CurriculumModule> = {
  [MODULE_01_DATA.moduleId]: MODULE_01_DATA,
  [MODULE_02_DATA.moduleId]: MODULE_02_DATA
};

export interface ResolvedCurriculumTarget {
  module: CurriculumModule;
  mode: 'lesson' | 'quiz';
  lessonId?: string;
}

/**
 * Resolves a nodeId (module ID, lesson ID, or quiz alias) to a curriculum module and target mode.
 */
export function resolveModuleByNodeId(nodeId?: string | null): ResolvedCurriculumTarget | null {
  if (!nodeId) {
    return {
      module: MODULE_01_DATA,
      mode: 'lesson',
      lessonId: MODULE_01_DATA.lessons[0].lessonId
    };
  }

  // 1. Direct quiz alias checks
  if (nodeId === 'module_quiz' || nodeId === 'module_01_quiz' || nodeId === 'module_quiz_1') {
    return { module: MODULE_01_DATA, mode: 'quiz' };
  }
  if (nodeId === 'module_02_quiz' || nodeId === 'module_quiz_2') {
    return { module: MODULE_02_DATA, mode: 'quiz' };
  }

  // Generic numbered quiz pattern: module_0{N}_quiz or module_quiz_{N}
  const quizMatch = nodeId.match(/^module_0?(\d+)_quiz$/) || nodeId.match(/^module_quiz_(\d+)$/);
  if (quizMatch) {
    const modNum = parseInt(quizMatch[1], 10);
    const matchedModule = CURRICULUM_MODULES_LIST.find((m) => m.moduleNumber === modNum);
    if (matchedModule) {
      return { module: matchedModule, mode: 'quiz' };
    }
  }

  // 2. Direct module ID match
  if (CURRICULUM_MODULES_MAP[nodeId]) {
    const mod = CURRICULUM_MODULES_MAP[nodeId];
    return {
      module: mod,
      mode: 'lesson',
      lessonId: mod.lessons[0].lessonId
    };
  }

  // 3. Lesson ID match across all registered modules
  for (const mod of CURRICULUM_MODULES_LIST) {
    const matchedLesson = mod.lessons.find((l) => l.lessonId === nodeId);
    if (matchedLesson) {
      return {
        module: mod,
        mode: 'lesson',
        lessonId: matchedLesson.lessonId
      };
    }
  }

  // 4. Module prefix fallback (e.g. les_1_* -> Module 1, les_2_* -> Module 2)
  if (nodeId.startsWith('les_1_') || nodeId.startsWith('mod_01')) {
    return {
      module: MODULE_01_DATA,
      mode: 'lesson',
      lessonId: nodeId
    };
  }
  if (nodeId.startsWith('les_2_') || nodeId.startsWith('mod_02')) {
    return {
      module: MODULE_02_DATA,
      mode: 'lesson',
      lessonId: nodeId
    };
  }

  return null;
}

export interface NextCurriculumAction {
  module: CurriculumModule;
  targetNodeId: string;
  label: string;
  isAllCompleted: boolean;
}

/**
 * Determines the next required curriculum action for the user (used on Dashboard).
 */
export function getNextIncompleteCurriculumAction(completedNodes: string[] = []): NextCurriculumAction {
  for (const mod of CURRICULUM_MODULES_LIST) {
    const isModuleExamDone = completedNodes.includes(mod.moduleId);
    if (!isModuleExamDone) {
      // Find first incomplete lesson in this module
      const incompleteLesson = mod.lessons.find((l) => !completedNodes.includes(l.lessonId));
      if (incompleteLesson) {
        return {
          module: mod,
          targetNodeId: incompleteLesson.lessonId,
          label: incompleteLesson.title,
          isAllCompleted: false
        };
      }
      // All lessons done -> exam is next!
      return {
        module: mod,
        targetNodeId: `module_0${mod.moduleNumber}_quiz`,
        label: `ФИНАЛЬНЫЙ ЭКЗАМЕН МОДУЛЯ ${mod.moduleNumber} (${mod.quiz.length} ВОПРОСОВ)`,
        isAllCompleted: false
      };
    }
  }

  // All registered modules are fully completed!
  const lastModule = CURRICULUM_MODULES_LIST[CURRICULUM_MODULES_LIST.length - 1];
  return {
    module: lastModule,
    targetNodeId: `module_0${lastModule.moduleNumber}_quiz`,
    label: 'КУРС ПОЛНОСТЬЮ ЗАВЕРШЁН!',
    isAllCompleted: true
  };
}
