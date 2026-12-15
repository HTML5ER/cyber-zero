import React, { createContext, useContext, useEffect, useState, useCallback, useMemo, useRef } from 'react';
import type { IncidentReport, PracticeCase, ThemeType, UserProfile, UserRank } from '../types';
import { sound } from '../utils/soundEffects';
import { fetchCloudUser, mergeUserProfiles, removeStorageItem, setStorageItem } from '../utils/storage';
import { computeUserRank } from '../data/rankRegistry';

export function getLocalDateString(d: Date = new Date()): string {
  const targetDate = isNaN(d.getTime()) ? new Date() : d;
  const year = targetDate.getFullYear();
  const month = String(targetDate.getMonth() + 1).padStart(2, '0');
  const day = String(targetDate.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export interface GameContextType {
  user: UserProfile;
  deductLife: () => boolean; // returns true if still alive
  restoreLives: (amount?: number) => void;
  addXp: (amount: number) => void;
  claimReward: (id: string, xp: number) => boolean;
  checkAndUpdateStreak: () => void;
  completeNode: (nodeId: string, customXp?: number) => void;
  completeCase: (caseId: string, customXp?: number) => void;
  incrementSolvedBlitz: (customXp?: number) => void;
  saveReport: (report: Omit<IncidentReport, 'id' | 'createdAt'>) => void;
  resetProgress: () => void;
  toggleSound: () => void;
  setTheme: (theme: ThemeType) => void;
  recordQuizAttempt: (tags: string[], isSuccess: boolean) => void;
  recordAffinityAttempt: (side: 'red' | 'blue', isSuccess: boolean) => void;
  activeSectorId: number;
  setActiveSectorId: (id: number) => void;
  activeNodeId: string | null;
  setActiveNodeId: (id: string | null) => void;
  currentView: 'dashboard' | 'roadmap' | 'lesson' | 'incidents' | 'blitz' | 'profile';
  setCurrentView: (view: 'dashboard' | 'roadmap' | 'lesson' | 'incidents' | 'blitz' | 'profile') => void;
  communityCases: PracticeCase[];
  addCommunityCase: (newCase: PracticeCase) => string;
  activeCaseId: string | null;
  setActiveCaseId: (id: string | null) => void;
}

const STORAGE_KEY = 'cyberzero_player_state_v1';

/**
 * Legacy helper for pure XP threshold mapping.
 * Preserved for backwards compatibility with legacy tests.
 * For true competence-based rank determination, use computeUserRank(user).
 */
export const getRankByXp = (xp: number): UserRank => {
  if (xp < 250) return 'Lurker';
  if (xp < 700) return 'Script Kiddie';
  if (xp < 1600) return 'Packet Sniffer';
  if (xp < 3200) return 'Byte Operator';
  if (xp < 6000) return 'Penetration Tester';
  if (xp < 10000) return 'Security Architect';
  return 'Ghost in the Shell';
};

const createInitialUser = (): UserProfile => ({
  id: 'usr_' + Math.random().toString(36).substring(2, 9),
  username: 'net_intruder_0x',
  rank: 'trainee',
  xp: 0,
  lives: 5,
  maxLives: 5,
  streak: 1,
  lastActiveDate: getLocalDateString(),
  completedNodes: [],
  completedCases: [],
  claimedRewards: [],
  solvedBlitzCount: 0,
  savedReports: [],
  unlockedBadges: ['badge_first_boot'],
  soundEnabled: true,
  theme: 'matrix',
  skillTelemetry: {},
  affinityStats: {
    redScore: 0,
    blueScore: 0,
    redAttempts: 0,
    blueAttempts: 0
  }
});


const COMMUNITY_CASES_KEY = 'cyberzero_community_cases_v1';

const VALID_THEMES: ThemeType[] = ['matrix', 'amber', 'cyan'];

function applyEarnedBadges(profile: UserProfile): string[] {
  const badges = new Set<string>(profile.unlockedBadges || []);
  badges.add('badge_first_boot');

  if (
    profile.completedCases.includes('case_linux_suid_cron') ||
    profile.completedNodes.includes('node_0_4') ||
    profile.completedNodes.includes('node_0_6')
  ) {
    badges.add('badge_suid_hunter');
  }

  if (
    profile.claimedRewards.includes('dossier:dossier_stuxnet') ||
    profile.completedCases.some((c) => c.includes('stuxnet')) ||
    profile.completedNodes.includes('les_1_4')
  ) {
    badges.add('badge_stuxnet');
  }

  if ((profile.solvedBlitzCount || 0) >= 1) {
    badges.add('badge_speedrunner');
  }

  if ((profile.savedReports?.length || 0) >= 1) {
    badges.add('badge_report_lead');
  }

  return Array.from(badges);
}

const getTelegramDisplayName = (): string | null => {
  if (typeof window === 'undefined') return null;
  const tg = (window as unknown as { Telegram?: { WebApp?: { initDataUnsafe?: { user?: { username?: string; first_name?: string } } } } }).Telegram?.WebApp;
  const tgUser = tg?.initDataUnsafe?.user;
  if (tgUser && (tgUser.username || tgUser.first_name)) {
    return tgUser.username || tgUser.first_name || null;
  }
  return null;
};

const GameContext = createContext<GameContextType | undefined>(undefined);

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile>(() => {
    let baseUser = createInitialUser();
    const tgDisplayName = getTelegramDisplayName();
    if (tgDisplayName) {
      baseUser = {
        ...baseUser,
        username: tgDisplayName
      };
    }

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const loadedUser = parsed && typeof parsed === 'object'
          ? (parsed.user || (typeof parsed.xp === 'number' ? parsed : null))
          : null;

        if (loadedUser && typeof loadedUser === 'object') {
          const { tamperDetected: _obsoleteTamper, ...sanitizedUser } = loadedUser as Record<string, unknown>;
          const safeMaxLives = typeof loadedUser.maxLives === 'number' && !isNaN(loadedUser.maxLives)
            ? Math.max(1, Math.floor(loadedUser.maxLives))
            : baseUser.maxLives;
          const safeLives = typeof loadedUser.lives === 'number' && !isNaN(loadedUser.lives)
            ? Math.max(0, Math.min(safeMaxLives, Math.floor(loadedUser.lives)))
            : safeMaxLives;
          const safeXp = typeof loadedUser.xp === 'number' && !isNaN(loadedUser.xp)
            ? Math.max(0, loadedUser.xp)
            : 0;
          const safeStreak = typeof loadedUser.streak === 'number' && !isNaN(loadedUser.streak)
            ? Math.max(0, Math.floor(loadedUser.streak))
            : 1;
          const safeBlitz = typeof loadedUser.solvedBlitzCount === 'number' && !isNaN(loadedUser.solvedBlitzCount)
            ? Math.max(0, Math.floor(loadedUser.solvedBlitzCount))
            : 0;
          const safeTheme: ThemeType = VALID_THEMES.includes(loadedUser.theme)
            ? loadedUser.theme
            : 'matrix';

          const storedUsername = typeof loadedUser.username === 'string' ? loadedUser.username : '';
          const shouldUseTgName = Boolean(
            tgDisplayName && (!storedUsername || storedUsername === 'Agent_Zero' || storedUsername === 'net_intruder_0x')
          );

          const restoredUser: UserProfile = {
            ...baseUser,
            ...(sanitizedUser as unknown as Partial<UserProfile>),
            username: shouldUseTgName && tgDisplayName ? tgDisplayName : (storedUsername || baseUser.username),
            xp: safeXp,
            maxLives: safeMaxLives,
            lives: safeLives,
            streak: safeStreak,
            solvedBlitzCount: safeBlitz,
            theme: safeTheme,
            claimedRewards: Array.isArray(loadedUser.claimedRewards) ? loadedUser.claimedRewards : [],
            completedNodes: Array.isArray(loadedUser.completedNodes) ? loadedUser.completedNodes : [],
            completedCases: Array.isArray(loadedUser.completedCases) ? loadedUser.completedCases : [],
            savedReports: Array.isArray(loadedUser.savedReports) ? loadedUser.savedReports : [],
            unlockedBadges: Array.isArray(loadedUser.unlockedBadges) ? loadedUser.unlockedBadges : ['badge_first_boot'],
            skillTelemetry: loadedUser.skillTelemetry && typeof loadedUser.skillTelemetry === 'object' && !Array.isArray(loadedUser.skillTelemetry)
              ? loadedUser.skillTelemetry
              : {},
            affinityStats: loadedUser.affinityStats && typeof loadedUser.affinityStats === 'object'
              ? {
                  redScore: Math.max(0, Number(loadedUser.affinityStats.redScore) || 0),
                  blueScore: Math.max(0, Number(loadedUser.affinityStats.blueScore) || 0),
                  redAttempts: Math.max(0, Number(loadedUser.affinityStats.redAttempts) || 0),
                  blueAttempts: Math.max(0, Number(loadedUser.affinityStats.blueAttempts) || 0)
                }
              : { redScore: 0, blueScore: 0, redAttempts: 0, blueAttempts: 0 }
          };
          delete (restoredUser as unknown as { tamperDetected?: boolean }).tamperDetected;
          return {
            ...restoredUser,
            unlockedBadges: applyEarnedBadges(restoredUser),
            rank: computeUserRank(restoredUser).id
          };
        }
      }
    } catch {
      // Use initial state on parse error
    }
    return baseUser;
  });

  const [activeSectorId, setActiveSectorId] = useState<number>(0);
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);
  const [currentView, setCurrentView] = useState<'dashboard' | 'roadmap' | 'lesson' | 'incidents' | 'blitz' | 'profile'>('dashboard');

  const [communityCases, setCommunityCases] = useState<PracticeCase[]>(() => {
    try {
      const saved = localStorage.getItem(COMMUNITY_CASES_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [activeCaseId, setActiveCaseId] = useState<string | null>(null);

  const communityCasesRef = useRef<PracticeCase[]>(communityCases);
  useEffect(() => {
    communityCasesRef.current = communityCases;
  }, [communityCases]);

  const addCommunityCase = useCallback((newCase: PracticeCase): string => {
    const existing = communityCasesRef.current.find(
      (c) => c.id === newCase.id || c.title === newCase.title
    );
    if (existing) {
      return existing.id;
    }
    const updated = [...communityCasesRef.current, newCase];
    communityCasesRef.current = updated;
    setCommunityCases(updated);
    try {
      localStorage.setItem(COMMUNITY_CASES_KEY, JSON.stringify(updated));
    } catch {
      // Ignore quota error
    }
    return newCase.id;
  }, []);

  // Telegram WebApp lifecycle initialization
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const tg = (window as unknown as { Telegram?: { WebApp?: { ready?: () => void; expand?: () => void } } }).Telegram?.WebApp;
      if (tg) {
        if (typeof tg.ready === 'function') tg.ready();
        if (typeof tg.expand === 'function') tg.expand();
      }
    }
  }, []);

  // CloudStorage hydration check (gate cloud writes until hydration completes)
  const cloudHydratedRef = useRef(false);
  const latestUserRef = useRef(user);
  useEffect(() => {
    latestUserRef.current = user;
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    fetchCloudUser(STORAGE_KEY).then((cloudUser) => {
      if (cancelled) return;
      cloudHydratedRef.current = true;
      if (cloudUser) {
        setUser((prev) => mergeUserProfiles(prev, cloudUser));
      } else {
        setStorageItem(STORAGE_KEY, JSON.stringify({ user: latestUserRef.current }), true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Save state to localStorage immediately; sync to Telegram CloudStorage only after hydration
  useEffect(() => {
    try {
      setStorageItem(STORAGE_KEY, JSON.stringify({ user }), cloudHydratedRef.current);
    } catch {
      // Ignore quota exceeded
    }
  }, [user]);

  // Sync sound setting and play rank-up sound outside state updaters
  useEffect(() => {
    sound.enabled = user.soundEnabled;
  }, [user.soundEnabled]);

  const prevRankRef = useRef<UserRank>(user.rank);
  useEffect(() => {
    if (user.rank !== prevRankRef.current) {
      prevRankRef.current = user.rank;
      sound.playSuccess();
    }
  }, [user.rank]);

  const addXp = useCallback((amount: number) => {
    setUser((prev) => {
      const newXp = Math.max(0, prev.xp + amount);
      const candidateUser = { ...prev, xp: newXp };
      const newRank = computeUserRank(candidateUser).id;
      return {
        ...candidateUser,
        rank: newRank
      };
    });
  }, []);

  const claimedRewardsRef = useRef<Set<string>>(new Set(user.claimedRewards || []));
  useEffect(() => {
    claimedRewardsRef.current = new Set(user.claimedRewards || []);
  }, [user.claimedRewards]);

  const claimReward = useCallback((id: string, xpAmount: number): boolean => {
    if (!id || typeof id !== 'string') return false;
    if (claimedRewardsRef.current.has(id) || (latestUserRef.current.claimedRewards && latestUserRef.current.claimedRewards.includes(id))) {
      return false;
    }
    claimedRewardsRef.current.add(id);
    setUser((prev) => {
      const existing = prev.claimedRewards || [];
      if (existing.includes(id)) {
        return prev;
      }
      const newXp = Math.max(0, prev.xp + xpAmount);
      const candidateUser = {
        ...prev,
        claimedRewards: [...existing, id],
        xp: newXp
      };
      return {
        ...candidateUser,
        unlockedBadges: applyEarnedBadges(candidateUser),
        rank: computeUserRank(candidateUser).id
      };
    });
    return true;
  }, []);

  const livesRef = useRef(user.lives);
  useEffect(() => {
    livesRef.current = user.lives;
  }, [user.lives]);

  const deductLife = useCallback((): boolean => {
    sound.playError();
    const currentLives = typeof livesRef.current === 'number'
      ? Math.min(latestUserRef.current.lives, livesRef.current)
      : latestUserRef.current.lives;
    const stillAlive = currentLives > 1;
    livesRef.current = Math.max(0, currentLives - 1);
    setUser((prev) => ({
      ...prev,
      lives: Math.max(0, prev.lives - 1),
      lastLifeLostTimestamp: Date.now()
    }));
    return stillAlive;
  }, []);

  const restoreLives = useCallback((amount: number = 5) => {
    sound.playSuccess();
    livesRef.current = Math.min(latestUserRef.current.maxLives, Math.max(0, livesRef.current + amount));
    setUser((prev) => ({
      ...prev,
      lives: Math.min(prev.maxLives, prev.lives + amount)
    }));
  }, []);

  const checkAndUpdateStreak = useCallback(() => {
    const now = new Date();
    const today = getLocalDateString(now);
    setUser((prev) => {
      if (prev.lastActiveDate === today) return prev;
      
      const yesterdayDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 12, 0, 0);
      const yesterday = getLocalDateString(yesterdayDate);
      const currentStreak = typeof prev.streak === 'number' && !isNaN(prev.streak) ? prev.streak : 0;
      const newStreak = prev.lastActiveDate === yesterday ? currentStreak + 1 : 1;
      
      return {
        ...prev,
        streak: newStreak,
        lastActiveDate: today
      };
    });
  }, []);

  const completeNode = useCallback((nodeId: string, customXp?: number) => {
    sound.playSuccess();
    checkAndUpdateStreak();
    const xpAward = customXp ?? 150;
    setUser((prev) => {
      if (prev.completedNodes.includes(nodeId)) return prev;
      const nextNodes = [...prev.completedNodes, nodeId];
      const nextXp = Math.max(0, prev.xp + xpAward);
      const candidateUser = {
        ...prev,
        completedNodes: nextNodes,
        xp: nextXp
      };
      return {
        ...candidateUser,
        unlockedBadges: applyEarnedBadges(candidateUser),
        rank: computeUserRank(candidateUser).id
      };
    });
  }, [checkAndUpdateStreak]);

  const completeCase = useCallback((caseId: string, customXp?: number) => {
    sound.playSuccess();
    checkAndUpdateStreak();
    const xpAward = customXp ?? 250;
    setUser((prev) => {
      if (prev.completedCases.includes(caseId)) return prev;
      const nextCases = [...prev.completedCases, caseId];
      const nextXp = Math.max(0, prev.xp + xpAward);
      const candidateUser = {
        ...prev,
        completedCases: nextCases,
        xp: nextXp
      };
      return {
        ...candidateUser,
        unlockedBadges: applyEarnedBadges(candidateUser),
        rank: computeUserRank(candidateUser).id
      };
    });
  }, [checkAndUpdateStreak]);

  const incrementSolvedBlitz = useCallback((customXp?: number) => {
    sound.playSuccess();
    checkAndUpdateStreak();
    const xpAward = customXp ?? 50;
    setUser((prev) => {
      const nextCount = (prev.solvedBlitzCount || 0) + 1;
      const nextXp = Math.max(0, prev.xp + xpAward);
      const candidateUser = {
        ...prev,
        solvedBlitzCount: nextCount,
        xp: nextXp
      };
      return {
        ...candidateUser,
        unlockedBadges: applyEarnedBadges(candidateUser),
        rank: computeUserRank(candidateUser).id
      };
    });
  }, [checkAndUpdateStreak]);

  const saveReport = useCallback((reportData: Omit<IncidentReport, 'id' | 'createdAt'>) => {
    sound.playSuccess();
    const createdAt = new Date().toISOString();
    const newId = 'rep_' + Math.random().toString(36).substring(2, 9);
    setUser((prev) => {
      const existingIdx = prev.savedReports.findIndex((r) => r.caseId === reportData.caseId);
      let nextReports: IncidentReport[];
      if (existingIdx >= 0) {
        const existing = prev.savedReports[existingIdx];
        const updatedReport: IncidentReport = {
          ...existing,
          ...reportData,
          id: existing.id,
          createdAt
        };
        nextReports = prev.savedReports.map((r, idx) => (idx === existingIdx ? updatedReport : r));
      } else {
        const newReport: IncidentReport = {
          ...reportData,
          id: newId,
          createdAt
        };
        nextReports = [newReport, ...prev.savedReports];
      }
      const candidateUser = {
        ...prev,
        savedReports: nextReports
      };
      return {
        ...candidateUser,
        unlockedBadges: applyEarnedBadges(candidateUser),
        rank: computeUserRank(candidateUser).id
      };
    });
  }, []);

  const resetProgress = useCallback(() => {
    let freshUser = createInitialUser();
    const tgDisplayName = getTelegramDisplayName();
    if (tgDisplayName) {
      freshUser = { ...freshUser, username: tgDisplayName };
    }

    removeStorageItem(STORAGE_KEY);
    try {
      localStorage.removeItem(COMMUNITY_CASES_KEY);
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('cz_module_session_')) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
    } catch {
      // Ignore storage errors
    }

    livesRef.current = freshUser.lives;
    claimedRewardsRef.current = new Set();
    communityCasesRef.current = [];
    prevRankRef.current = freshUser.rank;

    setUser(freshUser);
    setCommunityCases([]);
    setActiveNodeId(null);
    setActiveCaseId(null);
    setActiveSectorId(0);
    setCurrentView('dashboard');
  }, []);

  const recordQuizAttempt = useCallback((tags: string[], isSuccess: boolean) => {
    if (!tags || tags.length === 0) return;
    setUser((prev) => {
      const nextTelemetry = { ...(prev.skillTelemetry || {}) };
      tags.forEach((tag) => {
        const cur = nextTelemetry[tag] || { errors: 0, streak: 0, lastSeen: Date.now(), weight: 1.0 };
        if (isSuccess) {
          const newStreak = cur.streak + 1;
          const newWeight = newStreak >= 3 ? Math.max(1.0, cur.weight - 0.5) : cur.weight;
          nextTelemetry[tag] = {
            ...cur,
            streak: newStreak,
            lastSeen: Date.now(),
            weight: newWeight
          };
        } else {
          nextTelemetry[tag] = {
            errors: cur.errors + 1,
            streak: 0,
            lastSeen: Date.now(),
            weight: Math.min(5.0, cur.weight + 1.5)
          };
        }
      });
      return {
        ...prev,
        skillTelemetry: nextTelemetry
      };
    });
  }, []);

  const recordAffinityAttempt = useCallback((side: 'red' | 'blue', isSuccess: boolean) => {
    setUser((prev) => {
      const cur = prev.affinityStats || { redScore: 0, blueScore: 0, redAttempts: 0, blueAttempts: 0 };
      const nextStats = {
        ...cur,
        redAttempts: side === 'red' ? cur.redAttempts + 1 : cur.redAttempts,
        blueAttempts: side === 'blue' ? cur.blueAttempts + 1 : cur.blueAttempts,
        redScore: side === 'red' && isSuccess ? cur.redScore + 10 : cur.redScore,
        blueScore: side === 'blue' && isSuccess ? cur.blueScore + 10 : cur.blueScore
      };
      return {
        ...prev,
        affinityStats: nextStats
      };
    });
  }, []);

  const toggleSound = useCallback(() => {
    const nextVal = !latestUserRef.current.soundEnabled;
    sound.enabled = nextVal;
    if (nextVal) sound.playBeep(880, 0.05);
    setUser((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  }, []);

  const setTheme = useCallback((theme: ThemeType) => {
    sound.playBeep(1100, 0.04);
    setUser((prev) => ({ ...prev, theme }));
  }, []);

  const contextValue = useMemo<GameContextType>(() => ({
    user,
    deductLife,
    restoreLives,
    addXp,
    claimReward,
    checkAndUpdateStreak,
    completeNode,
    completeCase,
    incrementSolvedBlitz,
    saveReport,
    resetProgress,
    toggleSound,
    setTheme,
    recordQuizAttempt,
    recordAffinityAttempt,
    activeSectorId,
    setActiveSectorId,
    activeNodeId,
    setActiveNodeId,
    currentView,
    setCurrentView,
    communityCases,
    addCommunityCase,
    activeCaseId,
    setActiveCaseId
  }), [
    user,
    deductLife,
    restoreLives,
    addXp,
    claimReward,
    checkAndUpdateStreak,
    completeNode,
    completeCase,
    incrementSolvedBlitz,
    saveReport,
    resetProgress,
    toggleSound,
    setTheme,
    recordQuizAttempt,
    recordAffinityAttempt,
    activeSectorId,
    activeNodeId,
    currentView,
    communityCases,
    addCommunityCase,
    activeCaseId
  ]);

  return (
    <GameContext.Provider value={contextValue}>
      {children}
    </GameContext.Provider>
  );
};

export const useGame = () => {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
};
