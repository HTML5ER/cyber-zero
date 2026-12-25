import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { GameProvider } from '../context/GameContext';
import { useGame } from '../context/useGame';
import type { UserProfile } from '../types';
import {
  VALID_TRACKS,
  normalizeTrack,
  mergeUserProfiles,
  compactCloudPayload
} from '../utils/storage';
import {
  CURRICULUM_MODULES_LIST,
  CURRICULUM_MODULES_MAP,
  SECTOR_0_MODULES_LIST,
  SECTOR_1_MODULES_LIST,
  SECTOR_4_MODULES_LIST,
  SPECIALIZATION_TRACKS,
  MODULE_TRACK_MAP,
  getModuleTrack,
  isModuleCompleted,
  isSec1Completed,
  isModuleInTrack,
  getModulesForTrack,
  getNextRecommendedNode,
  getNextIncompleteCurriculumAction
} from '../data/curriculumRegistry';
import { SECTORS_DATA } from '../data/roadmapData';
import { MODULE_01_DATA } from '../data/module01Data';
import { MODULE_11_DATA } from '../data/module11Data';
import { MODULE_12_DATA } from '../data/module12Data';
import { MODULE_13_DATA } from '../data/module13Data';
import { MODULE_15_DATA } from '../data/module15Data';

function makeUser(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    id: 'usr_test',
    username: 'tester',
    rank: 'trainee',
    xp: 0,
    lives: 5,
    maxLives: 5,
    streak: 1,
    lastActiveDate: '2026-01-01',
    completedNodes: [],
    completedCases: [],
    claimedRewards: [],
    solvedBlitzCount: 0,
    savedReports: [],
    unlockedBadges: ['badge_first_boot'],
    soundEnabled: true,
    theme: 'matrix',
    ...overrides
  };
}

const SEC0_AND_SEC1_NODE_IDS = [...SECTOR_0_MODULES_LIST, ...SECTOR_1_MODULES_LIST].map(
  (m) => m.moduleId
);

describe('Stage 2 Specialization Track State & Registry', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe('normalizeTrack & VALID_TRACKS', () => {
    it('exports all 4 valid specialization tracks', () => {
      expect(VALID_TRACKS).toEqual(['core', 'blue', 'red', 'purple']);
      expect(Object.keys(SPECIALIZATION_TRACKS)).toEqual(['core', 'blue', 'red', 'purple']);
    });

    it('normalizes valid tracks and falls back to core for invalid values', () => {
      expect(normalizeTrack('core')).toBe('core');
      expect(normalizeTrack('blue')).toBe('blue');
      expect(normalizeTrack('red')).toBe('red');
      expect(normalizeTrack('purple')).toBe('purple');
      expect(normalizeTrack(undefined)).toBe('core');
      expect(normalizeTrack(null)).toBe('core');
      expect(normalizeTrack('invalid')).toBe('core');
      expect(normalizeTrack(123)).toBe('core');
    });
  });

  describe('mergeUserProfiles & compactCloudPayload', () => {
    it('preserves explicit local non-core track over cloud track', () => {
      const localUser = makeUser({ selectedTrack: 'red' });
      const cloudUser = makeUser({ selectedTrack: 'blue' });
      expect(mergeUserProfiles(localUser, cloudUser).selectedTrack).toBe('red');
    });

    it('adopts cloud track on a fresh device where local track is core or missing', () => {
      const freshLocal = makeUser({ selectedTrack: 'core' });
      const legacyLocal = makeUser();
      delete legacyLocal.selectedTrack;
      const cloudUser = makeUser({ selectedTrack: 'blue' });

      expect(mergeUserProfiles(freshLocal, cloudUser).selectedTrack).toBe('blue');
      expect(mergeUserProfiles(legacyLocal, cloudUser).selectedTrack).toBe('blue');
    });

    it('keeps compacted CloudStorage payload <= 3900 bytes including selectedTrack', () => {
      const bigReports = Array.from({ length: 20 }, (_, i) => ({
        id: `rep_${i}`,
        caseId: `case_${i}`,
        caseTitle: `Case ${i}`,
        author: 'tester',
        createdAt: new Date(2026, 0, i + 1).toISOString(),
        executiveSummary: 'A'.repeat(250),
        timelineIoCs: 'B'.repeat(250),
        rootCauseAnalysis: 'C'.repeat(250),
        remediationPlan: 'D'.repeat(250),
        grade: 'APPROVED' as const,
        scoreXp: 100
      }));
      const user = makeUser({
        selectedTrack: 'purple',
        savedReports: bigReports
      });

      const compacted = compactCloudPayload(JSON.stringify({ user }));
      const byteLength = new TextEncoder().encode(compacted).length;
      expect(byteLength).toBeLessThanOrEqual(3900);
      expect(JSON.parse(compacted).user.selectedTrack).toBe('purple');
    });
  });

  describe('GameContext setSelectedTrack & hydration', () => {
    it('initializes selectedTrack to core and updates via setSelectedTrack', () => {
      const { result } = renderHook(() => useGame(), { wrapper: GameProvider });
      expect(result.current.user.selectedTrack).toBe('core');

      act(() => {
        result.current.setSelectedTrack('blue');
      });
      expect(result.current.user.selectedTrack).toBe('blue');

      act(() => {
        result.current.setSelectedTrack('invalid' as never);
      });
      expect(result.current.user.selectedTrack).toBe('core');
    });

    it('hydrates legacy saved user without selectedTrack to core', () => {
      const legacy = makeUser();
      delete legacy.selectedTrack;
      localStorage.setItem('cyberzero_player_state_v1', JSON.stringify({ user: legacy }));

      const { result } = renderHook(() => useGame(), { wrapper: GameProvider });
      expect(result.current.user.selectedTrack).toBe('core');
    });
  });

  describe('Module & Sector track tags and strict identity', () => {
    it('preserves strict === reference identity in CURRICULUM_MODULES_MAP', () => {
      expect(CURRICULUM_MODULES_MAP[MODULE_01_DATA.moduleId]).toBe(MODULE_01_DATA);
      expect(CURRICULUM_MODULES_MAP[MODULE_11_DATA.moduleId]).toBe(MODULE_11_DATA);
      expect(CURRICULUM_MODULES_MAP[MODULE_13_DATA.moduleId]).toBe(MODULE_13_DATA);
      expect(CURRICULUM_MODULES_MAP[MODULE_15_DATA.moduleId]).toBe(MODULE_15_DATA);
    });

    it('tags M01-M15, Stage 3 branch modules, and SEC-0..SEC-5 with exact tracks', () => {
      for (const mod of CURRICULUM_MODULES_LIST) {
        if (mod.moduleNumber <= 15) {
          expect(getModuleTrack(mod)).toBe(MODULE_TRACK_MAP[mod.moduleNumber]);
        }
        if (mod.moduleNumber <= 10) {
          expect(getModuleTrack(mod)).toBe('core');
        } else if (mod.moduleNumber <= 12) {
          expect(getModuleTrack(mod)).toBe('shared');
        } else if (mod.moduleNumber <= 14) {
          expect(getModuleTrack(mod)).toBe('red');
        } else if (mod.moduleNumber === 15) {
          expect(getModuleTrack(mod)).toBe('blue');
        } else {
          expect(['red', 'blue', 'purple']).toContain(getModuleTrack(mod));
        }
      }

      expect(SECTORS_DATA.map((s) => [s.code, s.track])).toEqual([
        ['SEC-0', 'core'],
        ['SEC-1', 'core'],
        ['SEC-2', 'shared'],
        ['SEC-3', 'red'],
        ['SEC-4', 'blue'],
        ['SEC-5', 'purple']
      ]);
    });
  });

  describe('Registry helpers (isSec1Completed, isModuleInTrack, getModulesForTrack, getNextRecommendedNode)', () => {
    it('detects SEC-1 completion only when M01-M10 are all completed', () => {
      expect(isSec1Completed([])).toBe(false);
      expect(isSec1Completed(SEC0_AND_SEC1_NODE_IDS.slice(0, 9))).toBe(false);
      expect(isSec1Completed(SEC0_AND_SEC1_NODE_IDS)).toBe(true);
      expect(isModuleCompleted(MODULE_01_DATA, ['module_01_quiz'])).toBe(true);
    });

    it('evaluates isModuleInTrack accurately across all 4 tracks', () => {
      expect(isModuleInTrack(MODULE_13_DATA, 'core')).toBe(true);
      expect(isModuleInTrack(MODULE_13_DATA, 'purple')).toBe(true);
      expect(isModuleInTrack(MODULE_13_DATA, 'red')).toBe(true);
      expect(isModuleInTrack(MODULE_13_DATA, 'blue')).toBe(false);

      expect(isModuleInTrack(MODULE_15_DATA, 'blue')).toBe(true);
      expect(isModuleInTrack(MODULE_15_DATA, 'red')).toBe(false);
      expect(isModuleInTrack(MODULE_11_DATA, 'blue')).toBe(true);
      expect(isModuleInTrack(MODULE_11_DATA, 'red')).toBe(true);
    });

    it('returns SEC-2 modules without duplicating M11/M12', () => {
      const bluePrimary = getModulesForTrack('blue', { sectorId: 2 });
      expect(bluePrimary.map((m) => m.moduleNumber)).toEqual([11, 12, 15]);

      const blueAll = getModulesForTrack('blue', { sectorId: 2, includeOtherTracks: true });
      expect(blueAll.map((m) => m.moduleNumber)).toEqual([11, 12, 15, 13, 14]);
      expect(new Set(blueAll.map((m) => m.moduleNumber)).size).toBe(5);

      const redPrimary = getModulesForTrack('red', { sectorId: 2 });
      expect(redPrimary.map((m) => m.moduleNumber)).toEqual([11, 12, 13, 14]);

      const redAll = getModulesForTrack('red', { sectorId: 2, includeOtherTracks: true });
      expect(redAll.map((m) => m.moduleNumber)).toEqual([11, 12, 13, 14, 15]);
    });

    it('prioritizes SEC-0 + SEC-1 first, then branches by selectedTrack in SEC-2', () => {
      // Incomplete SEC-0/SEC-1 always recommends foundation first even on red/blue track
      expect(getNextRecommendedNode([], 'blue').module.moduleNumber).toBe(1);
      expect(getNextRecommendedNode([], 'red').module.moduleNumber).toBe(1);

      // After M01-M10, all tracks start M11
      expect(getNextRecommendedNode(SEC0_AND_SEC1_NODE_IDS, 'blue').module.moduleNumber).toBe(11);
      expect(getNextRecommendedNode(SEC0_AND_SEC1_NODE_IDS, 'red').module.moduleNumber).toBe(11);

      // After M01-M12: blue -> M15, red -> M13, core/purple -> M13
      const afterM12 = [
        ...SEC0_AND_SEC1_NODE_IDS,
        MODULE_11_DATA.moduleId,
        MODULE_12_DATA.moduleId
      ];
      const blueNext = getNextRecommendedNode(afterM12, 'blue');
      expect(blueNext.module.moduleNumber).toBe(15);
      expect(blueNext.isTrackCompleted).toBe(false);

      const redNext = getNextRecommendedNode(afterM12, 'red');
      expect(redNext.module.moduleNumber).toBe(13);
      expect(redNext.isTrackCompleted).toBe(false);

      expect(getNextRecommendedNode(afterM12, 'core').module.moduleNumber).toBe(13);
      expect(getNextRecommendedNode(afterM12, 'purple').module.moduleNumber).toBe(13);

      // After M15 on blue track: routes into SEC-4 Blue branch (B16)
      const afterM15 = [...afterM12, MODULE_15_DATA.moduleId];
      expect(getNextRecommendedNode(afterM15, 'blue').module.moduleId).toBe('mod_b16');

      // After completing all Blue track modules (M15 + SEC-4 B16..B18): isTrackCompleted=true and softly recommends M13
      const afterBlueTrack = [...afterM15, ...SECTOR_4_MODULES_LIST.map((m) => m.moduleId)];
      const blueAfterTrack = getNextRecommendedNode(afterBlueTrack, 'blue');
      expect(blueAfterTrack.module.moduleNumber).toBe(13);
      expect(blueAfterTrack.isTrackCompleted).toBe(true);
      expect(blueAfterTrack.isAllCompleted).toBe(false);

      // Backward-compatible alias delegates identically
      expect(getNextIncompleteCurriculumAction(afterM12, 'blue').module.moduleNumber).toBe(15);

      // All 15 modules completed
      const allCompleted = CURRICULUM_MODULES_LIST.map((m) => m.moduleId);
      const finished = getNextRecommendedNode(allCompleted, 'purple');
      expect(finished.isAllCompleted).toBe(true);
      expect(finished.isTrackCompleted).toBe(true);
    });
  });
});
