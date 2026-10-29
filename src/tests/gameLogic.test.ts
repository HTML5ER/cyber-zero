import { describe, it, expect, beforeEach } from 'vitest';
import type { UserProfile } from '../types';
import { computeStateIntegrity, verifyStateIntegrity } from '../utils/cryptoValidator';
import { getRankByXp } from '../context/GameContext';

describe('CyberZero Gamification Engine (gameLogic)', () => {
  beforeEach(() => {
    localStorage.clear();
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

  describe('Daily Streak Tracking', () => {
    const calculateStreak = (lastActiveDate: string, currentStreak: number, today: string): number => {
      if (lastActiveDate === today) return currentStreak;
      const yesterday = new Date(new Date(today).getTime() - 86400000).toISOString().split('T')[0];
      return lastActiveDate === yesterday ? currentStreak + 1 : 1;
    };

    it('should increment streak when active on consecutive days', () => {
      const yesterday = '2026-10-28';
      const today = '2026-10-29';
      expect(calculateStreak(yesterday, 3, today)).toBe(4);
    });

    it('should keep current streak if already active today', () => {
      const today = '2026-10-29';
      expect(calculateStreak(today, 4, today)).toBe(4);
    });

    it('should reset streak to 1 if more than 1 day was missed', () => {
      const twoDaysAgo = '2026-10-27';
      const today = '2026-10-29';
      expect(calculateStreak(twoDaysAgo, 15, today)).toBe(1);
    });
  });

  describe('Storage Anti-Tamper & State Integrity', () => {
    it('should compute and verify valid signature for legitimate state', () => {
      const state: Partial<UserProfile> = {
        id: 'usr_valid_01',
        xp: 450,
        lives: 5,
        streak: 3,
        completedNodes: ['node_0_1', 'node_0_2'],
        completedCases: []
      };

      const sig = computeStateIntegrity(state as UserProfile);
      expect(verifyStateIntegrity(state as UserProfile, sig)).toBe(true);
    });

    it('should reject state when XP or lives are manually forged without signature', () => {
      const legitState: Partial<UserProfile> = {
        id: 'usr_player_01',
        xp: 300,
        lives: 5,
        streak: 1,
        completedNodes: ['node_0_1'],
        completedCases: []
      };

      const sig = computeStateIntegrity(legitState as UserProfile);

      // Hacker changes XP in localStorage directly to 99999
      const hackedState = { ...legitState, xp: 99999 };
      expect(verifyStateIntegrity(hackedState as UserProfile, sig)).toBe(false);

      // Hacker gives himself 99 lives
      const hackedLives = { ...legitState, lives: 99 };
      expect(verifyStateIntegrity(hackedLives as UserProfile, sig)).toBe(false);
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
});
