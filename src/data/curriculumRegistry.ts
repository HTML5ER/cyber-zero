import type { CurriculumModule } from '../types';
import { MODULE_01_DATA } from './module01Data';
import { MODULE_02_DATA } from './module02Data';
import { MODULE_03_DATA } from './module03Data';
import { MODULE_04_DATA } from './module04Data';

/**
 * Universal Registry of CYBER//ZERO Curriculum Modules (M01..M05).
 * Fully dynamic architecture without hardcoded module if/else checks.
 */
export const CURRICULUM_MODULES_LIST: CurriculumModule[] = [
  MODULE_01_DATA,
  MODULE_02_DATA,
  MODULE_03_DATA,
  MODULE_04_DATA
];

export const CURRICULUM_MODULES_MAP: Record<string, CurriculumModule> = Object.fromEntries(
  CURRICULUM_MODULES_LIST.map((m) => [m.moduleId, m])
);

export interface ResolvedCurriculumTarget {
  module: CurriculumModule;
  mode: 'lesson' | 'quiz';
  lessonId?: string;
}

/**
 * Resolves a nodeId (module ID, lesson ID, or quiz alias) to a curriculum module and target mode.
 * Fully dynamic across all modules in CURRICULUM_MODULES_LIST.
 */
export function resolveModuleByNodeId(nodeId?: string | null): ResolvedCurriculumTarget | null {
  if (!nodeId) {
    const firstMod = CURRICULUM_MODULES_LIST[0];
    return {
      module: firstMod,
      mode: 'lesson',
      lessonId: firstMod.lessons[0].lessonId
    };
  }

  // 1. Generic quiz alias matching (e.g. module_quiz, module_01_quiz, module_quiz_02, module_quiz_3)
  if (nodeId === 'module_quiz') {
    return { module: CURRICULUM_MODULES_LIST[0], mode: 'quiz' };
  }

  const quizMatch = nodeId.match(/^module_(?:0?(\d+)_quiz|quiz_0?(\d+))$/);
  if (quizMatch) {
    const modNum = parseInt(quizMatch[1] || quizMatch[2], 10);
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
      lessonId: mod.lessons[0]?.lessonId
    };
  }

  // 3. Exact lesson ID match across all registered modules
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

  // 4. Dynamic module/lesson prefix matching (e.g. les_1_*, les_2_*, les_3_*, mod_01_*)
  const prefixMatch = nodeId.match(/^(?:les|mod)_0?(\d+)/);
  if (prefixMatch) {
    const modNum = parseInt(prefixMatch[1], 10);
    const matchedModule = CURRICULUM_MODULES_LIST.find((m) => m.moduleNumber === modNum);
    if (matchedModule) {
      return {
        module: matchedModule,
        mode: 'lesson',
        lessonId: nodeId.startsWith('mod_')
          ? matchedModule.lessons[0]?.lessonId
          : nodeId
      };
    }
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
 * Automatically steps through all modules in CURRICULUM_MODULES_LIST.
 */
export function getNextIncompleteCurriculumAction(completedNodes: string[] = []): NextCurriculumAction {
  for (const mod of CURRICULUM_MODULES_LIST) {
    const isModuleExamDone =
      completedNodes.includes(mod.moduleId) ||
      completedNodes.includes(`module_0${mod.moduleNumber}_quiz`);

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
