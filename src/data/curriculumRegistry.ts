import type { CurriculumModule } from '../types';
import { MODULE_01_DATA } from './module01Data';
import { MODULE_02_DATA } from './module02Data';
import { MODULE_03_DATA } from './module03Data';
import { MODULE_04_DATA } from './module04Data';
import { MODULE_05_DATA } from './module05Data';
import { MODULE_06_DATA } from './module06Data';
import { MODULE_07_DATA } from './module07Data';
import { MODULE_08_DATA } from './module08Data';
import { MODULE_09_DATA } from './module09Data';
import { MODULE_10_DATA } from './module10Data';
import { MODULE_11_DATA } from './module11Data';
import { MODULE_12_DATA } from './module12Data';
import { MODULE_13_DATA } from './module13Data';
import { MODULE_14_DATA } from './module14Data';
import { MODULE_15_DATA } from './module15Data';

/**
 * Sector 0 Modules (M01..M05: Fundamental IT Skills)
 */
export const SECTOR_0_MODULES_LIST: CurriculumModule[] = [
  MODULE_01_DATA,
  MODULE_02_DATA,
  MODULE_03_DATA,
  MODULE_04_DATA,
  MODULE_05_DATA
];

/**
 * Sector 1 Modules (M06..M10: Network Security & Traffic Analysis)
 */
export const SECTOR_1_MODULES_LIST: CurriculumModule[] = [
  MODULE_06_DATA,
  MODULE_07_DATA,
  MODULE_08_DATA,
  MODULE_09_DATA,
  MODULE_10_DATA
];

/**
 * Sector 2 Modules (M11..M15: Hacking Tools & Digital Forensics)
 */
export const SECTOR_2_MODULES_LIST: CurriculumModule[] = [
  MODULE_11_DATA,
  MODULE_12_DATA,
  MODULE_13_DATA,
  MODULE_14_DATA,
  MODULE_15_DATA
];

/**
 * Universal Registry of CYBER//ZERO Curriculum Modules (M01..M15).
 * Fully dynamic architecture without hardcoded module if/else checks.
 */
export const CURRICULUM_MODULES_LIST: CurriculumModule[] = [
  ...SECTOR_0_MODULES_LIST,
  ...SECTOR_1_MODULES_LIST,
  ...SECTOR_2_MODULES_LIST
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

  // 1. Generic quiz alias matching (e.g. module_quiz, module_01_quiz, module_quiz_02, module_quiz_3, module_10_quiz)
  if (nodeId === 'module_quiz') {
    return { module: CURRICULUM_MODULES_LIST[0], mode: 'quiz' };
  }

  const quizMatch = nodeId.match(/^module_(?:0*(\d+)_quiz|quiz_0*(\d+))$/);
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

  // 4. Dynamic module/lesson prefix matching (e.g. les_1_*, les_6_*, les_10_*, mod_01_*, mod_10_*)
  const prefixMatch = nodeId.match(/^(?:les|mod)_0*(\d+)/);
  if (prefixMatch) {
    const modNum = parseInt(prefixMatch[1], 10);
    const matchedModule = CURRICULUM_MODULES_LIST.find((m) => m.moduleNumber === modNum);
    if (matchedModule) {
      const exactLesson = matchedModule.lessons.find((l) => l.lessonId === nodeId);
      return {
        module: matchedModule,
        mode: 'lesson',
        lessonId: exactLesson ? exactLesson.lessonId : matchedModule.lessons[0]?.lessonId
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
    const pad = String(mod.moduleNumber).padStart(2, '0');
    const raw = String(mod.moduleNumber);
    const isModuleExamDone =
      completedNodes.includes(mod.moduleId) ||
      completedNodes.includes(`module_${pad}_quiz`) ||
      completedNodes.includes(`module_${raw}_quiz`) ||
      completedNodes.includes(`module_quiz_${pad}`) ||
      completedNodes.includes(`module_quiz_${raw}`) ||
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
        targetNodeId: `module_${String(mod.moduleNumber).padStart(2, '0')}_quiz`,
        label: `ФИНАЛЬНЫЙ ЭКЗАМЕН МОДУЛЯ ${mod.moduleNumber} (${mod.quiz.length} ВОПРОСОВ)`,
        isAllCompleted: false
      };
    }
  }

  // All registered modules are fully completed!
  const lastModule = CURRICULUM_MODULES_LIST[CURRICULUM_MODULES_LIST.length - 1];
  return {
    module: lastModule,
    targetNodeId: `module_${String(lastModule.moduleNumber).padStart(2, '0')}_quiz`,
    label: 'КУРС ПОЛНОСТЬЮ ЗАВЕРШЁН!',
    isAllCompleted: true
  };
}
