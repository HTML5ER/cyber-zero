import { describe, it, expect } from 'vitest';
import { compactCloudPayload, expandCloudUser } from '../utils/storage';
import { CURRICULUM_MODULES_LIST } from '../data/curriculumRegistry';
import type { UserProfile } from '../types';

function utf8Bytes(str: string): number {
  return new TextEncoder().encode(str).length;
}

describe('Telegram CloudStorage Scale & Lossless Compaction (Stage 3)', () => {
  it('losslessly collapses completed module lessons and restores them via expandCloudUser', () => {
    const allCompletedNodes: string[] = [];
    for (const mod of CURRICULUM_MODULES_LIST) {
      allCompletedNodes.push(mod.moduleId);
      for (const l of mod.lessons) {
        allCompletedNodes.push(l.lessonId);
      }
    }
    allCompletedNodes.push('boss_fight_0', 'boss_fight_1', 'boss_fight_2', 'boss_fight_3');

    const profile: UserProfile = {
      id: 'tg_999001',
      username: 'CyberOperator',
      rank: 'secops_commander',
      xp: 18500,
      lives: 5,
      maxLives: 5,
      streak: 42,
      lastActiveDate: '2026-12-25',
      completedNodes: allCompletedNodes,
      completedCases: [
        'case_linux_suid_cron',
        'case_windows_registry_persistence',
        'case_web_sqli_webshell',
        'case_phishing_email_powershell',
        'case_ssh_cron_persistence',
        'case_ad_kerberoasting'
      ],
      claimedRewards: ['reward_sec0', 'reward_sec1', 'reward_sec2', 'reward_sec3'],
      solvedBlitzCount: 64,
      savedReports: Array.from({ length: 4 }, (_, i) => ({
        id: `rep_${i}`,
        caseId: `case_${i}`,
        caseTitle: `Incident Case ${i}`,
        author: 'CyberOperator',
        createdAt: `2026-12-2${i}T10:00:00.000Z`,
        executiveSummary: 'A'.repeat(220),
        timelineIoCs: 'B'.repeat(220),
        rootCauseAnalysis: 'C'.repeat(220),
        remediationPlan: 'D'.repeat(220),
        grade: 'PERFECT',
        scoreXp: 0
      })),
      unlockedBadges: ['first_blood', 'sec0_clear', 'sec1_clear', 'sec2_clear', 'red_web_specialist'],
      soundEnabled: true,
      theme: 'matrix',
      selectedTrack: 'purple',
      affinityStats: { redScore: 40, blueScore: 38, redAttempts: 45, blueAttempts: 42 }
    };

    const raw = JSON.stringify({ user: profile });
    expect(utf8Bytes(raw)).toBeGreaterThan(3900);

    const compacted = compactCloudPayload(raw, 3900);
    expect(utf8Bytes(compacted)).toBeLessThanOrEqual(3900);

    const parsed = JSON.parse(compacted) as { user: UserProfile & { cm?: number[] } };
    expect(Array.isArray(parsed.user.cm)).toBe(true);
    expect(parsed.user.cm?.length).toBe(CURRICULUM_MODULES_LIST.length);

    const restored = expandCloudUser(parsed.user);
    for (const expectedId of allCompletedNodes) {
      expect(restored.completedNodes).toContain(expectedId);
    }
    expect((restored as UserProfile & { cm?: number[] }).cm).toBeUndefined();
  });

  it('keeps a real 28-module + 112-lesson + 6-Boss-Raid full-course completion well under 3900 bytes with lossless restore', () => {
    expect(CURRICULUM_MODULES_LIST).toHaveLength(28);
    const completedNodes: string[] = [
      ...CURRICULUM_MODULES_LIST.map((m) => m.moduleId),
      ...CURRICULUM_MODULES_LIST.flatMap((m) => m.lessons.map((l) => l.lessonId)),
      'boss_fight_0',
      'boss_fight_1',
      'boss_fight_2',
      'boss_fight_3',
      'boss_fight_4',
      'boss_fight_5'
    ];

    const profile: UserProfile = {
      id: 'tg_999002',
      username: 'PurpleMaster',
      rank: 'secops_commander',
      xp: 32000,
      lives: 5,
      maxLives: 5,
      streak: 100,
      lastActiveDate: '2026-12-25',
      completedNodes,
      completedCases: [
        'case_linux_suid_cron',
        'case_windows_registry_persistence',
        'case_web_sqli_webshell',
        'case_phishing_email_powershell',
        'case_ssh_cron_persistence',
        'case_ad_kerberoasting'
      ],
      claimedRewards: ['r0', 'r1', 'r2', 'r3', 'r4', 'r5'],
      solvedBlitzCount: 120,
      savedReports: [],
      unlockedBadges: ['b1', 'b2', 'b3', 'b4', 'b5', 'b6'],
      soundEnabled: true,
      theme: 'matrix',
      selectedTrack: 'purple'
    };

    const compacted = compactCloudPayload(JSON.stringify({ user: profile }), 3900);
    expect(utf8Bytes(compacted)).toBeLessThanOrEqual(3900);

    const parsed = JSON.parse(compacted) as { user: UserProfile & { cm?: number[] } };
    if (parsed.user.cm) {
      expect(parsed.user.cm).toHaveLength(28);
    }
    const restored = expandCloudUser(parsed.user);
    for (const id of completedNodes) {
      expect(restored.completedNodes).toContain(id);
    }
  });
});
