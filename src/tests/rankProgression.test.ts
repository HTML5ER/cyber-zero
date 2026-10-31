import { describe, it, expect } from 'vitest';
import type { UserProfile } from '../types';
import {
  RANKS_REGISTRY,
  computeUserRank,
  getRankDefinition,
  getNextRankProgress
} from '../data/rankRegistry';

describe('CyberZero Qualification & Rank Engine (rankRegistry)', () => {
  const createBaseUser = (overrides: Partial<UserProfile> = {}): UserProfile => ({
    id: 'test_user_01',
    username: 'net_intruder',
    rank: 'trainee',
    xp: 0,
    lives: 5,
    maxLives: 5,
    streak: 1,
    lastActiveDate: new Date().toISOString(),
    completedNodes: [],
    completedCases: [],
    savedReports: [],
    unlockedBadges: [],
    skillTelemetry: {},
    solvedBlitzCount: 0,
    soundEnabled: true,
    theme: 'matrix',
    tamperDetected: false,
    ...overrides
  });

  describe('Rank Definitions & Metadata Lookup', () => {
    it('should have all 7 qualification tiers defined in order from Level 0 to 6', () => {
      expect(RANKS_REGISTRY).toHaveLength(7);
      RANKS_REGISTRY.forEach((rank, idx) => {
        expect(rank.level).toBe(idx);
        expect(rank.titleRu).toBeTruthy();
        expect(rank.competencies.length).toBeGreaterThan(0);
      });
    });

    it('should resolve modern rank IDs correctly', () => {
      const trainee = getRankDefinition('trainee');
      expect(trainee.level).toBe(0);
      expect(trainee.titleRu).toBe('Стажёр ИБ');

      const junior = getRankDefinition('junior_analyst');
      expect(junior.level).toBe(1);
      expect(junior.shortTitle).toBe('Мл. аналитик');

      const commander = getRankDefinition('secops_commander');
      expect(commander.level).toBe(6);
    });

    it('should resolve legacy rank aliases for backwards compatibility', () => {
      expect(getRankDefinition('Lurker').id).toBe('trainee');
      expect(getRankDefinition('Script Kiddie').id).toBe('junior_analyst');
      expect(getRankDefinition('Packet Sniffer').id).toBe('threat_hunter');
      expect(getRankDefinition('Byte Operator').id).toBe('network_defender');
      expect(getRankDefinition('Penetration Tester').id).toBe('incident_responder');
      expect(getRankDefinition('Ghost in the Shell').id).toBe('secops_commander');
    });

    it('should fallback to Level 0 trainee for null or unknown ranks', () => {
      expect(getRankDefinition(null).id).toBe('trainee');
      expect(getRankDefinition('unknown_rank_xyz').id).toBe('trainee');
    });
  });

  describe('Educational Gating & Competence Promotion (computeUserRank)', () => {
    it('should start brand new user at Level 0 (trainee)', () => {
      const user = createBaseUser({ xp: 0 });
      const rank = computeUserRank(user);
      expect(rank.id).toBe('trainee');
      expect(rank.level).toBe(0);
    });

    it('should BLOCK promotion to Level 1 if user has 5000 XP but has NOT passed Module 1', () => {
      // Simulating user who farmed XP purely through arcade or repeats without passing Module 1 exam
      const farmingUser = createBaseUser({
        xp: 5000,
        completedNodes: ['les_1_1', 'les_1_2'] // Missing mod_01_need_for_cybersecurity
      });
      const rank = computeUserRank(farmingUser);
      expect(rank.id).toBe('trainee');
      expect(rank.level).toBe(0);
    });

    it('should PROMOTE to Level 1 (junior_analyst) when user has 250+ XP AND completed Module 1', () => {
      const qualifiedUser = createBaseUser({
        xp: 250,
        completedNodes: ['les_1_1', 'les_1_2', 'les_1_3', 'les_1_4', 'mod_01_need_for_cybersecurity']
      });
      const rank = computeUserRank(qualifiedUser);
      expect(rank.id).toBe('junior_analyst');
      expect(rank.level).toBe(1);
      expect(rank.competencies).toContain('CIA Triad (C-I-A)');
    });

    it('should BLOCK promotion to Level 2 (threat_hunter) if Module 2 or Blitz is missing', () => {
      // Has 750 XP and Module 1, but no Module 2
      const candidateUser = createBaseUser({
        xp: 750,
        completedNodes: ['mod_01_need_for_cybersecurity'],
        solvedBlitzCount: 1
      });
      expect(computeUserRank(candidateUser).id).toBe('junior_analyst');

      // Has Module 1 and Module 2, but 0 blitz solved
      const missingBlitzUser = createBaseUser({
        xp: 750,
        completedNodes: ['mod_01_need_for_cybersecurity', 'mod_02_attacks_concepts_techniques'],
        solvedBlitzCount: 0
      });
      expect(computeUserRank(missingBlitzUser).id).toBe('junior_analyst');
    });

    it('should PROMOTE to Level 2 (threat_hunter) when Module 1 + 2 and Blitz requirements are met', () => {
      const qualifiedUser = createBaseUser({
        xp: 700,
        completedNodes: ['mod_01_need_for_cybersecurity', 'mod_02_attacks_concepts_techniques'],
        solvedBlitzCount: 1
      });
      const rank = computeUserRank(qualifiedUser);
      expect(rank.id).toBe('threat_hunter');
      expect(rank.level).toBe(2);
      expect(rank.competencies).toContain('Malware Classification');
      expect(rank.competencies).toContain('Password Salting');
    });

    it('should PROMOTE to Level 3 (network_defender) with 1600+ XP, 6+ lessons, and 3+ blitz', () => {
      const qualifiedUser = createBaseUser({
        xp: 1600,
        completedNodes: [
          'mod_01_need_for_cybersecurity',
          'mod_02_attacks_concepts_techniques',
          'les_1_1', 'les_1_2', 'les_1_3', 'les_1_4',
          'les_2_1', 'les_2_2'
        ],
        solvedBlitzCount: 3
      });
      const rank = computeUserRank(qualifiedUser);
      expect(rank.id).toBe('network_defender');
      expect(rank.level).toBe(3);
    });

    it('should PROMOTE to Level 4 (incident_responder) with 3200+ XP, 2 cases, and 1 report', () => {
      const mockReport = {
        id: 'rep_1',
        caseId: 'case_stuxnet_01',
        caseTitle: 'Stuxnet Analysis',
        author: 'net_intruder',
        createdAt: new Date().toISOString(),
        executiveSummary: 'Summary',
        timelineIoCs: 'IoCs',
        rootCauseAnalysis: 'Root Cause',
        remediationPlan: 'Remediation',
        grade: 'APPROVED' as const,
        scoreXp: 200
      };
      const qualifiedUser = createBaseUser({
        xp: 3200,
        completedNodes: ['mod_01_need_for_cybersecurity', 'mod_02_attacks_concepts_techniques'],
        completedCases: ['case_stuxnet_01', 'case_target_breach_02'],
        savedReports: [mockReport],
        solvedBlitzCount: 3
      });
      const rank = computeUserRank(qualifiedUser);
      expect(rank.id).toBe('incident_responder');
      expect(rank.level).toBe(4);
    });

    it('should PROMOTE to Level 6 (secops_commander) when all peak criteria are met', () => {
      const mockReport = {
        id: 'rep_1',
        caseId: 'case_1',
        caseTitle: 'Report',
        author: 'net_intruder',
        createdAt: new Date().toISOString(),
        executiveSummary: 'Summary',
        timelineIoCs: 'IoCs',
        rootCauseAnalysis: 'Root Cause',
        remediationPlan: 'Remediation',
        grade: 'APPROVED' as const,
        scoreXp: 200
      };
      const maxUser = createBaseUser({
        xp: 10000,
        completedNodes: ['mod_01_need_for_cybersecurity', 'mod_02_attacks_concepts_techniques'],
        completedCases: ['case_1', 'case_2'],
        savedReports: [mockReport],
        streak: 3
      });
      const rank = computeUserRank(maxUser);
      expect(rank.id).toBe('secops_commander');
      expect(rank.level).toBe(6);
    });
  });

  describe('Next Rank Progress & Checklist (getNextRankProgress)', () => {
    it('should generate accurate checklist items for Level 0 trainee targeting Level 1', () => {
      const user = createBaseUser({
        xp: 150,
        completedNodes: ['les_1_1']
      });
      const progress = getNextRankProgress(user);

      expect(progress.currentRank.id).toBe('trainee');
      expect(progress.nextRank?.id).toBe('junior_analyst');
      expect(progress.checklist.length).toBeGreaterThan(0);

      const moduleItem = progress.checklist.find((c) => c.label.includes('Модуль 1'));
      expect(moduleItem).toBeDefined();
      expect(moduleItem?.completed).toBe(false);

      const xpItem = progress.checklist.find((c) => c.label.includes('опыт'));
      expect(xpItem).toBeDefined();
      expect(xpItem?.completed).toBe(false);
      expect(xpItem?.currentValue).toBe(150);
      expect(xpItem?.targetValue).toBe(250);

      expect(progress.overallPercentage).toBe(0);
    });

    it('should report 50% progress when 1 of 2 requirements is fulfilled', () => {
      const user = createBaseUser({
        xp: 300, // XP satisfied (>= 250)
        completedNodes: [] // Module 1 exam not yet completed
      });
      const progress = getNextRankProgress(user);

      expect(progress.nextRank?.id).toBe('junior_analyst');
      const xpItem = progress.checklist.find((c) => c.label.includes('опыт'));
      const modItem = progress.checklist.find((c) => c.label.includes('Модуль 1'));

      expect(xpItem?.completed).toBe(true);
      expect(modItem?.completed).toBe(false);
      expect(progress.overallPercentage).toBe(50);
    });

    it('should return 100% and null nextRank for Level 6 secops_commander', () => {
      const maxUser = createBaseUser({
        xp: 15000,
        completedNodes: ['mod_01_need_for_cybersecurity', 'mod_02_attacks_concepts_techniques'],
        completedCases: ['case_1', 'case_2'],
        streak: 5
      });
      const progress = getNextRankProgress(maxUser);

      expect(progress.currentRank.id).toBe('secops_commander');
      expect(progress.nextRank).toBeNull();
      expect(progress.overallPercentage).toBe(100);
      expect(progress.checklist).toHaveLength(0);
    });
  });
});
