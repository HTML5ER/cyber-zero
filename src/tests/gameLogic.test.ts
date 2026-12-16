import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { GameProvider } from '../context/GameContext';
import { useGame } from '../context/useGame';
import { getRankByXp, getLocalDateString } from '../utils/gameHelpers';

describe('CyberZero Gamification Engine (gameLogic)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
    vi.useRealTimers();
  });

  describe('Rank Progression', () => {
    it('should assign Lurker for starting 0-249 XP', () => {
      expect(getRankByXp(0)).toBe('Lurker');
      expect(getRankByXp(100)).toBe('Lurker');
      expect(getRankByXp(249)).toBe('Lurker');
    });

    it('should promote to Script Kiddie at 250 XP', () => {
      expect(getRankByXp(250)).toBe('Script Kiddie');
      expect(getRankByXp(699)).toBe('Script Kiddie');
    });

    it('should promote through middle tiers correctly', () => {
      expect(getRankByXp(700)).toBe('Packet Sniffer');
      expect(getRankByXp(1600)).toBe('Byte Operator');
      expect(getRankByXp(3200)).toBe('Penetration Tester');
      expect(getRankByXp(6000)).toBe('Security Architect');
    });

    it('should grant ultimate Ghost in the Shell rank at 10000+ XP', () => {
      expect(getRankByXp(10000)).toBe('Ghost in the Shell');
      expect(getRankByXp(99999)).toBe('Ghost in the Shell');
    });
  });

  describe('System Integrity (Lives / Hearts)', () => {
    it('should deduct life and prevent negative values', () => {
      let lives = 5;
      const deduct = () => {
        lives = Math.max(0, lives - 1);
        return lives > 0;
      };

      expect(deduct()).toBe(true); // 4
      expect(deduct()).toBe(true); // 3
      expect(deduct()).toBe(true); // 2
      expect(deduct()).toBe(true); // 1
      expect(deduct()).toBe(false); // 0 (still alive is false)
      expect(lives).toBe(0);

      // Attempting further deduction should stay at 0
      expect(deduct()).toBe(false);
      expect(lives).toBe(0);
    });

    it('should return correct stillAlive boolean synchronously from deductLife in GameContext', () => {
      const { result } = renderHook(() => useGame(), { wrapper: GameProvider });

      // Start with 5 lives
      expect(result.current.user.lives).toBe(5);

      let alive: boolean = false;
      act(() => {
        alive = result.current.deductLife(); // 5 -> 4
      });
      expect(alive).toBe(true);
      expect(result.current.user.lives).toBe(4);

      act(() => {
        alive = result.current.deductLife(); // 4 -> 3
      });
      expect(alive).toBe(true);
      expect(result.current.user.lives).toBe(3);

      act(() => {
        alive = result.current.deductLife(); // 3 -> 2
      });
      expect(alive).toBe(true);
      expect(result.current.user.lives).toBe(2);

      act(() => {
        alive = result.current.deductLife(); // 2 -> 1
      });
      expect(alive).toBe(true);
      expect(result.current.user.lives).toBe(1);

      act(() => {
        alive = result.current.deductLife(); // 1 -> 0
      });
      expect(alive).toBe(false); // No lives left!
      expect(result.current.user.lives).toBe(0);

      // Deducting when already 0 lives remains dead and clamped at 0
      act(() => {
        alive = result.current.deductLife(); // 0 -> 0
      });
      expect(alive).toBe(false);
      expect(result.current.user.lives).toBe(0);
    });

    it('should accurately report stillAlive across rapid consecutive deductions in the same event tick', () => {
      localStorage.setItem(
        'cyberzero_player_state_v1',
        JSON.stringify({
          user: {
            id: 'usr_two_hp',
            username: 'fragile_net',
            xp: 50,
            lives: 2,
            maxLives: 5,
            streak: 1,
            lastActiveDate: '2026-11-05',
            completedNodes: [],
            completedCases: [],
            claimedRewards: [],
            solvedBlitzCount: 0,
            savedReports: [],
            unlockedBadges: [],
            soundEnabled: true,
            theme: 'matrix'
          }
        })
      );

      const { result } = renderHook(() => useGame(), { wrapper: GameProvider });
      expect(result.current.user.lives).toBe(2);

      let firstCallAlive = false;
      let secondCallAlive = true;

      act(() => {
        firstCallAlive = result.current.deductLife(); // 2 -> 1 (still alive!)
        secondCallAlive = result.current.deductLife(); // 1 -> 0 (dead!)
      });

      expect(firstCallAlive).toBe(true);
      expect(secondCallAlive).toBe(false);
      expect(result.current.user.lives).toBe(0);
    });

    it('should restore lives up to maximum (5 HP)', () => {
      let lives = 1;
      const maxLives = 5;
      const restore = (amount: number = 1) => {
        lives = Math.min(maxLives, lives + amount);
      };

      restore(2);
      expect(lives).toBe(3);

      restore(10);
      expect(lives).toBe(5);
    });
  });

  describe('Daily Streak Tracking with Local Date', () => {
    it('formats local Date correctly into YYYY-MM-DD', () => {
      const sample = new Date(2026, 9, 31, 23, 45, 0); // Oct 31, 2026
      expect(getLocalDateString(sample)).toBe('2026-10-31');

      const janSample = new Date(2027, 0, 5, 2, 10, 0); // Jan 5, 2027
      expect(getLocalDateString(janSample)).toBe('2027-01-05');
    });

    it('advances streak across days using vi.setSystemTime', () => {
      vi.useFakeTimers();
      const initialDate = new Date(2026, 10, 10, 10, 0, 0); // 2026-11-10
      vi.setSystemTime(initialDate);

      const { result } = renderHook(() => useGame(), { wrapper: GameProvider });
      expect(result.current.user.lastActiveDate).toBe('2026-11-10');
      expect(result.current.user.streak).toBe(1);

      // Calling checkAndUpdateStreak on the same day does not advance streak
      act(() => {
        result.current.checkAndUpdateStreak();
      });
      expect(result.current.user.streak).toBe(1);
      expect(result.current.user.lastActiveDate).toBe('2026-11-10');

      // Advance to the next day: 2026-11-11
      const nextDay = new Date(2026, 10, 11, 14, 0, 0);
      vi.setSystemTime(nextDay);

      act(() => {
        result.current.checkAndUpdateStreak();
      });
      expect(result.current.user.streak).toBe(2);
      expect(result.current.user.lastActiveDate).toBe('2026-11-11');

      // Advance 2 days ahead (missing Nov 12): 2026-11-13
      const skippedDay = new Date(2026, 10, 13, 9, 0, 0);
      vi.setSystemTime(skippedDay);

      act(() => {
        result.current.checkAndUpdateStreak();
      });
      // Streak broken, resets to 1
      expect(result.current.user.streak).toBe(1);
      expect(result.current.user.lastActiveDate).toBe('2026-11-13');
    });

    it('advances streak across new year boundary (Dec 31 -> Jan 01)', () => {
      vi.useFakeTimers();
      const dec31 = new Date(2026, 11, 31, 23, 30, 0); // 2026-12-31 late evening
      vi.setSystemTime(dec31);

      const { result } = renderHook(() => useGame(), { wrapper: GameProvider });
      expect(result.current.user.lastActiveDate).toBe('2026-12-31');
      expect(result.current.user.streak).toBe(1);

      // Roll clock into New Year: 2027-01-01 morning
      const jan01 = new Date(2027, 0, 1, 9, 15, 0);
      vi.setSystemTime(jan01);

      act(() => {
        result.current.checkAndUpdateStreak();
      });

      expect(result.current.user.streak).toBe(2);
      expect(result.current.user.lastActiveDate).toBe('2027-01-01');
    });
  });

  describe('Single-Claim Reward Engine (claimReward)', () => {
    it('grants XP and registers reward only once, refusing subsequent claims', () => {
      const { result } = renderHook(() => useGame(), { wrapper: GameProvider });

      expect(result.current.user.xp).toBe(0);
      expect(result.current.user.claimedRewards).toEqual([]);

      // 1. Claim dossier verdict reward (+100 XP)
      let claimed: boolean = false;
      act(() => {
        claimed = result.current.claimReward('dossier:dossier_stuxnet', 100);
      });
      expect(claimed).toBe(true);
      expect(result.current.user.xp).toBe(100);
      expect(result.current.user.claimedRewards).toContain('dossier:dossier_stuxnet');

      // 2. Attempt duplicate claim for same dossier
      act(() => {
        claimed = result.current.claimReward('dossier:dossier_stuxnet', 100);
      });
      expect(claimed).toBe(false);
      expect(result.current.user.xp).toBe(100); // XP unchanged!

      // 3. Claim different reward (task reward: +50 XP)
      act(() => {
        claimed = result.current.claimReward('task:case_apt29:task_01', 50);
      });
      expect(claimed).toBe(true);
      expect(result.current.user.xp).toBe(150);
      expect(result.current.user.claimedRewards).toContain('task:case_apt29:task_01');

      // 4. Duplicate task claim
      act(() => {
        claimed = result.current.claimReward('task:case_apt29:task_01', 50);
      });
      expect(claimed).toBe(false);
      expect(result.current.user.xp).toBe(150);

      // 5. Custom case publish claim (+150 XP)
      act(() => {
        claimed = result.current.claimReward('publish:hash_abc_123', 150);
      });
      expect(claimed).toBe(true);
      expect(result.current.user.xp).toBe(300);
      expect(result.current.user.claimedRewards).toHaveLength(3);
    });

    it('rejects duplicate claims attempted within the exact same event loop batch', () => {
      const { result } = renderHook(() => useGame(), { wrapper: GameProvider });

      let r1 = false;
      let r2 = true;

      act(() => {
        r1 = result.current.claimReward('dossier:dossier_batch_test', 100);
        r2 = result.current.claimReward('dossier:dossier_batch_test', 100);
      });

      expect(r1).toBe(true);
      expect(r2).toBe(false);
      expect(result.current.user.xp).toBe(100);
      expect(result.current.user.claimedRewards).toEqual(['dossier:dossier_batch_test']);
    });

    it('safely handles empty or invalid reward IDs without modifying state', () => {
      const { result } = renderHook(() => useGame(), { wrapper: GameProvider });

      let res = true;
      act(() => {
        res = result.current.claimReward('', 100);
      });
      expect(res).toBe(false);
      expect(result.current.user.xp).toBe(0);
      expect(result.current.user.claimedRewards).toEqual([]);
    });
  });

  describe('Legacy Save State Migration', () => {
    const STORAGE_KEY = 'cyberzero_player_state_v1';

    it('seamlessly loads old saves with integritySignature without rolling back', () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          user: {
            id: 'usr_legacy_signed',
            username: 'agent_zero',
            xp: 1500,
            lives: 4,
            maxLives: 5,
            streak: 7,
            lastActiveDate: '2026-11-01',
            completedNodes: ['node_0_1', 'node_0_2'],
            completedCases: ['case_stuxnet'],
            solvedBlitzCount: 5,
            savedReports: [],
            unlockedBadges: [],
            soundEnabled: true,
            theme: 'cyan'
          },
          integritySignature: '9f8a3c4b1234567890abcdef'
        })
      );

      const { result } = renderHook(() => useGame(), { wrapper: GameProvider });
      expect(result.current.user.id).toBe('usr_legacy_signed');
      expect(result.current.user.xp).toBe(1500);
      expect(result.current.user.lives).toBe(4);
      expect(result.current.user.streak).toBe(7);
      expect(result.current.user.theme).toBe('cyan');
      expect(result.current.user.claimedRewards).toEqual([]);
      expect((result.current.user as unknown as { tamperDetected?: boolean }).tamperDetected).toBeUndefined();
    });

    it('seamlessly loads old saves packaged as { user, signature }', () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          user: {
            id: 'usr_legacy_alt_sig',
            username: 'cyber_phoenix',
            xp: 750,
            lives: 3,
            maxLives: 5,
            streak: 3,
            lastActiveDate: '2026-10-30',
            completedNodes: ['mod_01'],
            completedCases: [],
            solvedBlitzCount: 2,
            savedReports: [],
            unlockedBadges: [],
            soundEnabled: false,
            theme: 'amber'
          },
          signature: 'legacy_signature_token'
        })
      );

      const { result } = renderHook(() => useGame(), { wrapper: GameProvider });
      expect(result.current.user.id).toBe('usr_legacy_alt_sig');
      expect(result.current.user.xp).toBe(750);
      expect(result.current.user.soundEnabled).toBe(false);
      expect(result.current.user.theme).toBe('amber');
      expect(result.current.user.claimedRewards).toEqual([]);
    });

    it('seamlessly loads direct UserProfile objects saved without wrapper', () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          id: 'usr_direct_profile',
          username: 'direct_operator',
          xp: 2200,
          lives: 5,
          maxLives: 5,
          streak: 12,
          lastActiveDate: '2026-11-05',
          completedNodes: ['mod_01', 'mod_02'],
          completedCases: ['case_solarwinds'],
          claimedRewards: ['dossier:dossier_stuxnet'],
          solvedBlitzCount: 4,
          savedReports: [],
          unlockedBadges: ['badge_first_boot'],
          soundEnabled: true,
          theme: 'matrix'
        })
      );

      const { result } = renderHook(() => useGame(), { wrapper: GameProvider });
      expect(result.current.user.id).toBe('usr_direct_profile');
      expect(result.current.user.xp).toBe(2200);
      expect(result.current.user.streak).toBe(12);
      expect(result.current.user.claimedRewards).toContain('dossier:dossier_stuxnet');
    });

    it('sanitizes legacy save containing tamperDetected flag and uninitialized arrays', () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          user: {
            id: 'usr_tampered_legacy',
            username: 'reformed_hacker',
            xp: 9999,
            lives: 5,
            maxLives: 5,
            streak: 5,
            lastActiveDate: '2026-11-04',
            tamperDetected: true // Old anti-cheat flag
            // claimedRewards, completedNodes, skillTelemetry omitted on purpose
          },
          integritySignature: 'invalid_old_hash'
        })
      );

      const { result } = renderHook(() => useGame(), { wrapper: GameProvider });
      expect(result.current.user.id).toBe('usr_tampered_legacy');
      expect(result.current.user.xp).toBe(9999);
      expect(result.current.user.claimedRewards).toEqual([]);
      expect(result.current.user.completedNodes).toEqual([]);
      expect(result.current.user.skillTelemetry).toEqual({});
      expect((result.current.user as unknown as { tamperDetected?: boolean }).tamperDetected).toBeUndefined();
    });
  });

  describe('Spaced Repetition & Skill Telemetry Weighting', () => {
    it('should increase weight and reset streak on error', () => {
      const telemetry: Record<string, { errors: number; streak: number; lastSeen: number; weight: number }> = {};
      const tag = 'linux-perms';

      const recordAttempt = (isSuccess: boolean) => {
        const cur = telemetry[tag] || { errors: 0, streak: 0, lastSeen: Date.now(), weight: 1.0 };
        if (isSuccess) {
          const newStreak = cur.streak + 1;
          const newWeight = newStreak >= 3 ? Math.max(1.0, cur.weight - 0.5) : cur.weight;
          telemetry[tag] = { ...cur, streak: newStreak, weight: newWeight };
        } else {
          telemetry[tag] = {
            errors: cur.errors + 1,
            streak: 0,
            lastSeen: Date.now(),
            weight: Math.min(5.0, cur.weight + 1.5)
          };
        }
      };

      // Initial error: weight increases from 1.0 to 2.5
      recordAttempt(false);
      expect(telemetry[tag].errors).toBe(1);
      expect(telemetry[tag].weight).toBe(2.5);
      expect(telemetry[tag].streak).toBe(0);

      // Second error: weight increases to 4.0
      recordAttempt(false);
      expect(telemetry[tag].errors).toBe(2);
      expect(telemetry[tag].weight).toBe(4.0);

      // 3 successes in a row: weight starts decreasing
      recordAttempt(true); // streak 1
      recordAttempt(true); // streak 2
      recordAttempt(true); // streak 3 -> weight drops from 4.0 to 3.5
      expect(telemetry[tag].streak).toBe(3);
      expect(telemetry[tag].weight).toBe(3.5);
    });
  });

  describe('incrementSolvedBlitz & Level 2 threat_hunter Rank Progression', () => {
    it('should increment solvedBlitzCount, add 50 XP, and promote junior_analyst to threat_hunter when qualified', () => {
      // User has completed Module 1 and 2, has 650 XP, but solvedBlitzCount = 0 (stuck at junior_analyst)
      localStorage.setItem(
        'cyberzero_player_state_v1',
        JSON.stringify({
          xp: 650,
          rank: 'junior_analyst',
          completedNodes: ['mod_01_need_for_cybersecurity', 'mod_02_attacks_concepts_techniques'],
          solvedBlitzCount: 0
        })
      );

      const { result } = renderHook(() => useGame(), { wrapper: GameProvider });
      expect(result.current.user.rank).toBe('junior_analyst');
      expect(result.current.user.solvedBlitzCount).toBe(0);

      act(() => {
        result.current.incrementSolvedBlitz();
      });

      // After blitz solve: +50 XP (total 700), solvedBlitzCount = 1 -> fulfills threat_hunter requirements!
      expect(result.current.user.solvedBlitzCount).toBe(1);
      expect(result.current.user.xp).toBe(700);
      expect(result.current.user.rank).toBe('threat_hunter');
    });
  });
});
