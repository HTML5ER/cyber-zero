import type { CurriculumModule, ModuleTrack, SpecializationTrack } from '../types';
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
import { MODULE_R16_DATA } from './moduleR16Data';
import { MODULE_R17_DATA } from './moduleR17Data';
import { MODULE_R18_DATA } from './moduleR18Data';
import { MODULE_R19_DATA } from './moduleR19Data';
import { MODULE_R20_DATA } from './moduleR20Data';
import { MODULE_B16_DATA } from './moduleB16Data';
import { MODULE_B17_DATA } from './moduleB17Data';
import { MODULE_B18_DATA } from './moduleB18Data';
import { MODULE_P21_DATA } from './moduleP21Data';
import { MODULE_P22_DATA } from './moduleP22Data';
import { MODULE_P23_DATA } from './moduleP23Data';
import { MODULE_P24_DATA } from './moduleP24Data';
import { MODULE_P25_DATA } from './moduleP25Data';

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
 * Sector 3 Modules (Red Web Security: R16..R20)
 */
export const SECTOR_3_MODULES_LIST: CurriculumModule[] = [
  MODULE_R16_DATA,
  MODULE_R17_DATA,
  MODULE_R18_DATA,
  MODULE_R19_DATA,
  MODULE_R20_DATA
];

/**
 * Sector 4 Modules (Blue Defense: B16..B18)
 */
export const SECTOR_4_MODULES_LIST: CurriculumModule[] = [
  MODULE_B16_DATA,
  MODULE_B17_DATA,
  MODULE_B18_DATA
];

/**
 * Sector 5 Modules (Purple AppSec, Cloud & Career: P21..P25)
 */
export const SECTOR_5_MODULES_LIST: CurriculumModule[] = [
  MODULE_P21_DATA,
  MODULE_P22_DATA,
  MODULE_P23_DATA,
  MODULE_P24_DATA,
  MODULE_P25_DATA
];

/**
 * Universal Registry of CYBER//ZERO Curriculum Modules.
 * Fully dynamic architecture without hardcoded module if/else checks.
 */
export const CURRICULUM_MODULES_LIST: CurriculumModule[] = [
  ...SECTOR_0_MODULES_LIST,
  ...SECTOR_1_MODULES_LIST,
  ...SECTOR_2_MODULES_LIST,
  ...SECTOR_3_MODULES_LIST,
  ...SECTOR_4_MODULES_LIST,
  ...SECTOR_5_MODULES_LIST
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

  // 1b. Alphanumeric branch quiz aliases (e.g. mod_r16_quiz, module_r16_quiz, mod_b16_quiz, mod_p21_quiz)
  const branchQuizMatch = nodeId.match(/^(?:mod|module)_([rbp]\d+)_quiz$/i);
  if (branchQuizMatch) {
    const code = branchQuizMatch[1].toUpperCase();
    const matchedModule = CURRICULUM_MODULES_LIST.find(
      (m) => (m.moduleCode || '').toUpperCase() === code || m.moduleId === `mod_${code.toLowerCase()}`
    );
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

  // 4. Dynamic module/lesson prefix matching (e.g. les_1_*, les_r16_*, mod_01_*, mod_r16)
  const branchPrefixMatch = nodeId.match(/^(?:les|mod)_([rbp]\d+)/i);
  if (branchPrefixMatch) {
    const code = branchPrefixMatch[1].toUpperCase();
    const matchedModule = CURRICULUM_MODULES_LIST.find(
      (m) => (m.moduleCode || '').toUpperCase() === code || m.moduleId === `mod_${code.toLowerCase()}`
    );
    if (matchedModule) {
      const exactLesson = matchedModule.lessons.find((l) => l.lessonId === nodeId);
      return {
        module: matchedModule,
        mode: 'lesson',
        lessonId: exactLesson ? exactLesson.lessonId : matchedModule.lessons[0]?.lessonId
      };
    }
  }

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

export interface TrackMetadata {
  id: SpecializationTrack;
  shortLabel: string;
  titleRu: string;
  subtitleRu: string;
  accentVar: string;
}

export const SPECIALIZATION_TRACKS: Record<SpecializationTrack, TrackMetadata> = {
  core: {
    id: 'core',
    shortLabel: 'CORE',
    titleRu: 'Базовый трек (Core)',
    subtitleRu: 'Последовательное прохождение всех фундаментальных модулей без фильтрации специализации.',
    accentVar: 'var(--accent)'
  },
  blue: {
    id: 'blue',
    shortLabel: 'BLUE TEAM',
    titleRu: 'Защита и SOC (Blue Team)',
    subtitleRu: 'Приоритет на ОС, DFIR, анализ логов Windows/Sysmon, SIEM и обнаружение атак по MITRE ATT&CK.',
    accentVar: 'var(--status-info)'
  },
  red: {
    id: 'red',
    shortLabel: 'RED TEAM',
    titleRu: 'Наступление и Пентест (Red Team)',
    subtitleRu: 'Приоритет на ОС, шеллы, пейлоады, LOLBins, Metasploit и атаки на учётные данные.',
    accentVar: 'var(--status-danger)'
  },
  purple: {
    id: 'purple',
    shortLabel: 'PURPLE',
    titleRu: 'Универсальный трек (Purple Team)',
    subtitleRu: 'Полный цикл: совместная отработка наступательных техник (Red) и детекта/защиты (Blue).',
    accentVar: 'var(--status-warn)'
  }
};

export const MODULE_TRACK_MAP: Record<number, ModuleTrack> = {
  1: 'core',
  2: 'core',
  3: 'core',
  4: 'core',
  5: 'core',
  6: 'core',
  7: 'core',
  8: 'core',
  9: 'core',
  10: 'core',
  11: 'shared',
  12: 'shared',
  13: 'red',
  14: 'red',
  15: 'blue'
};

export function getModuleCode(mod: Pick<CurriculumModule, 'moduleNumber' | 'moduleCode'>): string {
  return mod.moduleCode ?? `M${String(mod.moduleNumber).padStart(2, '0')}`;
}

export function getModuleQuizNodeId(mod: Pick<CurriculumModule, 'moduleNumber' | 'moduleCode'>): string {
  if (mod.moduleCode) {
    return `mod_${mod.moduleCode.toLowerCase()}_quiz`;
  }
  return `module_${String(mod.moduleNumber).padStart(2, '0')}_quiz`;
}

export function getModuleTrack(mod: Pick<CurriculumModule, 'moduleNumber' | 'track'>): ModuleTrack {
  return mod.track ?? MODULE_TRACK_MAP[mod.moduleNumber] ?? 'core';
}

export function isModuleCompleted(
  mod: Pick<CurriculumModule, 'moduleId' | 'moduleNumber' | 'moduleCode'>,
  completedNodes: string[] = []
): boolean {
  const pad = String(mod.moduleNumber).padStart(2, '0');
  const raw = String(mod.moduleNumber);
  const codeLower = mod.moduleCode?.toLowerCase();
  return (
    completedNodes.includes(mod.moduleId) ||
    completedNodes.includes(`module_${pad}_quiz`) ||
    completedNodes.includes(`module_${raw}_quiz`) ||
    completedNodes.includes(`module_quiz_${pad}`) ||
    completedNodes.includes(`module_quiz_${raw}`) ||
    completedNodes.includes(`module_0${mod.moduleNumber}_quiz`) ||
    (codeLower ? completedNodes.includes(`mod_${codeLower}_quiz`) || completedNodes.includes(`module_${codeLower}_quiz`) : false)
  );
}

export function isSec1Completed(completedNodes: string[] = []): boolean {
  return [...SECTOR_0_MODULES_LIST, ...SECTOR_1_MODULES_LIST].every((mod) =>
    isModuleCompleted(mod, completedNodes)
  );
}

export function isModuleInTrack(
  mod: CurriculumModule,
  track: SpecializationTrack = 'core'
): boolean {
  if (track === 'core' || track === 'purple') {
    return true;
  }
  const modTrack = getModuleTrack(mod);
  if (modTrack === 'core' || modTrack === 'shared') {
    return true;
  }
  return modTrack === track;
}

const SECTOR_MODULES_BY_ID: Record<number, CurriculumModule[]> = {
  0: SECTOR_0_MODULES_LIST,
  1: SECTOR_1_MODULES_LIST,
  2: SECTOR_2_MODULES_LIST,
  3: SECTOR_3_MODULES_LIST,
  4: SECTOR_4_MODULES_LIST,
  5: SECTOR_5_MODULES_LIST
};

export function getModulesBySectorId(sectorId: number): CurriculumModule[] {
  return SECTOR_MODULES_BY_ID[sectorId] ?? [];
}

export function getModulesForTrack(
  track: SpecializationTrack = 'core',
  options?: { sectorId?: number; includeOtherTracks?: boolean }
): CurriculumModule[] {
  const baseList =
    options?.sectorId !== undefined
      ? (SECTOR_MODULES_BY_ID[options.sectorId] ?? [])
      : CURRICULUM_MODULES_LIST;

  const primary = baseList.filter((mod) => isModuleInTrack(mod, track));
  if (!options?.includeOtherTracks) {
    return primary;
  }

  const secondary = baseList.filter((mod) => !isModuleInTrack(mod, track));
  return [...primary, ...secondary];
}

export interface NextCurriculumAction {
  module: CurriculumModule;
  targetNodeId: string;
  label: string;
  isAllCompleted: boolean;
  isTrackCompleted?: boolean;
}

function buildModuleNextAction(
  mod: CurriculumModule,
  completedNodes: string[],
  isTrackCompleted: boolean
): NextCurriculumAction {
  const incompleteLesson = mod.lessons.find((l) => !completedNodes.includes(l.lessonId));
  if (incompleteLesson) {
    return {
      module: mod,
      targetNodeId: incompleteLesson.lessonId,
      label: incompleteLesson.title,
      isAllCompleted: false,
      isTrackCompleted
    };
  }

  const displayLabel = mod.moduleCode ?? String(mod.moduleNumber);
  return {
    module: mod,
    targetNodeId: getModuleQuizNodeId(mod),
    label: `ФИНАЛЬНЫЙ ЭКЗАМЕН МОДУЛЯ ${displayLabel} (${mod.quiz.length} ВОПРОСОВ)`,
    isAllCompleted: false,
    isTrackCompleted
  };
}

/**
 * Determines the next recommended curriculum action for the user (used on Dashboard).
 * Always completes SEC-0 and SEC-1 first, then prioritizes the user's selectedTrack across SEC-2..SEC-5.
 */
export function getNextRecommendedNode(
  completedNodes: string[] = [],
  selectedTrack: SpecializationTrack = 'core'
): NextCurriculumAction {
  const foundationModules = [...SECTOR_0_MODULES_LIST, ...SECTOR_1_MODULES_LIST];
  for (const mod of foundationModules) {
    if (!isModuleCompleted(mod, completedNodes)) {
      return buildModuleNextAction(mod, completedNodes, false);
    }
  }

  const advancedModules = [
    ...SECTOR_2_MODULES_LIST,
    ...SECTOR_3_MODULES_LIST,
    ...SECTOR_4_MODULES_LIST,
    ...SECTOR_5_MODULES_LIST
  ];

  const primaryAdvanced = advancedModules.filter((mod) => isModuleInTrack(mod, selectedTrack));
  const isTrackDone = primaryAdvanced.every((mod) => isModuleCompleted(mod, completedNodes));
  const secondaryAdvanced = advancedModules.filter((mod) => !isModuleInTrack(mod, selectedTrack));

  for (const mod of [...primaryAdvanced, ...secondaryAdvanced]) {
    if (!isModuleCompleted(mod, completedNodes)) {
      return buildModuleNextAction(mod, completedNodes, isTrackDone);
    }
  }

  // All registered modules are fully completed!
  const lastModule = CURRICULUM_MODULES_LIST[CURRICULUM_MODULES_LIST.length - 1];
  return {
    module: lastModule,
    targetNodeId: getModuleQuizNodeId(lastModule),
    label: 'КУРС ПОЛНОСТЬЮ ЗАВЕРШЁН!',
    isAllCompleted: true,
    isTrackCompleted: true
  };
}

/**
 * Backward-compatible alias delegating to getNextRecommendedNode.
 */
export function getNextIncompleteCurriculumAction(
  completedNodes: string[] = [],
  selectedTrack: SpecializationTrack = 'core'
): NextCurriculumAction {
  return getNextRecommendedNode(completedNodes, selectedTrack);
}
