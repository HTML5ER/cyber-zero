import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { IncidentReport, PracticeCase, ThemeType, UserProfile, UserRank } from '../types';
import { sound } from '../utils/soundEffects';
import { setStorageItem, syncUserProgressWithCloud } from '../utils/storage';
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
  completeNode: (nodeId: string) => void;
  completeCase: (caseId: string) => void;
  incrementSolvedBlitz: () => void;
  saveReport: (report: Omit<IncidentReport, 'id' | 'createdAt'>) => void;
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
  addCommunityCase: (newCase: PracticeCase) => void;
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


const GameContext = createContext<GameContextType | undefined>(undefined);

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile>(() => {
    let baseUser = createInitialUser();
    if (typeof window !== 'undefined') {
      const tg = (window as unknown as { Telegram?: { WebApp?: { initDataUnsafe?: { user?: { username?: string; first_name?: string } } } } }).Telegram?.WebApp;
      const tgUser = tg?.initDataUnsafe?.user;
      if (tgUser && (tgUser.username || tgUser.first_name)) {
        baseUser = {
          ...baseUser,
          username: tgUser.username || tgUser.first_name || baseUser.username
        };
      }
    }

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const loadedUser = parsed && typeof parsed === 'object'
          ? (parsed.user || (typeof parsed.xp === 'number' ? parsed : null))
          : null;

        if (loadedUser) {
          const { tamperDetected: _obsoleteTamper, ...sanitizedUser } = loadedUser as Record<string, unknown>;
          const restoredUser: UserProfile = {
            ...baseUser,
            ...(sanitizedUser as unknown as Partial<UserProfile>),
            claimedRewards: Array.isArray(loadedUser.claimedRewards) ? loadedUser.claimedRewards : [],
            completedNodes: Array.isArray(loadedUser.completedNodes) ? loadedUser.completedNodes : [],
            completedCases: Array.isArray(loadedUser.completedCases) ? loadedUser.completedCases : [],
            savedReports: Array.isArray(loadedUser.savedReports) ? loadedUser.savedReports : [],
            unlockedBadges: Array.isArray(loadedUser.unlockedBadges) ? loadedUser.unlockedBadges : ['badge_first_boot'],
            streak: typeof loadedUser.streak === 'number' && !isNaN(loadedUser.streak) ? loadedUser.streak : 1,
            skillTelemetry: loadedUser.skillTelemetry || {},
            affinityStats: loadedUser.affinityStats && typeof loadedUser.affinityStats === 'object'
              ? {
                  redScore: Number(loadedUser.affinityStats.redScore) || 0,
                  blueScore: Number(loadedUser.affinityStats.blueScore) || 0,
                  redAttempts: Number(loadedUser.affinityStats.redAttempts) || 0,
                  blueAttempts: Number(loadedUser.affinityStats.blueAttempts) || 0
                }
              : { redScore: 0, blueScore: 0, redAttempts: 0, blueAttempts: 0 }
          };
          delete (restoredUser as unknown as { tamperDetected?: boolean }).tamperDetected;
          return {
            ...restoredUser,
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
      const saved = localStorage.getItem('cyberzero_community_cases_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [activeCaseId, setActiveCaseId] = useState<string | null>(null);

  const addCommunityCase = (newCase: PracticeCase) => {
    setCommunityCases((prev) => {
      const exists = prev.some((c) => c.id === newCase.id || c.title === newCase.title);
      const updated = exists ? prev : [newCase, ...prev];
      try {
        localStorage.setItem('cyberzero_community_cases_v1', JSON.stringify(updated));
      } catch {
        // Ignore quota error
      }
      return updated;
    });
  };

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

  // CloudStorage hydration check
  const initialUserRef = React.useRef(user);
  useEffect(() => {
    syncUserProgressWithCloud(STORAGE_KEY, initialUserRef.current).then((merged) => {
      if (merged) {
        setUser(merged);
      }
    });
  }, []);

  // Save state to localStorage and sync to Telegram CloudStorage on change
  useEffect(() => {
    try {
      setStorageItem(STORAGE_KEY, JSON.stringify({ user }));
    } catch {
      // Ignore quota exceeded
    }
  }, [user]);

  // Sync sound setting
  useEffect(() => {
    sound.enabled = user.soundEnabled;
  }, [user.soundEnabled]);

  const addXp = useCallback((amount: number) => {
    setUser((prev) => {
      const newXp = prev.xp + amount;
      const candidateUser = { ...prev, xp: newXp };
      const newRank = computeUserRank(candidateUser).id;
      if (newRank !== prev.rank) {
        sound.playSuccess();
      }
      return {
        ...candidateUser,
        rank: newRank
      };
    });
  }, []);

  const claimedRewardsRef = React.useRef<Set<string>>(new Set(user.claimedRewards || []));
  useEffect(() => {
    claimedRewardsRef.current = new Set(user.claimedRewards || []);
  }, [user.claimedRewards]);

  const claimReward = (id: string, xpAmount: number): boolean => {
    if (!id || typeof id !== 'string') return false;
    if (claimedRewardsRef.current.has(id) || (user.claimedRewards && user.claimedRewards.includes(id))) {
      return false;
    }
    claimedRewardsRef.current.add(id);
    setUser((prev) => {
      const existing = prev.claimedRewards || [];
      if (existing.includes(id)) {
        return prev;
      }
      const newXp = prev.xp + xpAmount;
      const candidateUser = {
        ...prev,
        claimedRewards: [...existing, id],
        xp: newXp
      };
      const newRank = computeUserRank(candidateUser).id;
      if (newRank !== prev.rank) {
        sound.playSuccess();
      }
      return {
        ...candidateUser,
        rank: newRank
      };
    });
    return true;
  };

  const livesRef = React.useRef(user.lives);
  useEffect(() => {
    livesRef.current = user.lives;
  }, [user.lives]);

  const deductLife = (): boolean => {
    sound.playError();
    const currentLives = typeof livesRef.current === 'number' ? Math.min(user.lives, livesRef.current) : user.lives;
    const stillAlive = currentLives > 1;
    livesRef.current = Math.max(0, currentLives - 1);
    setUser((prev) => ({
      ...prev,
      lives: Math.max(0, prev.lives - 1),
      lastLifeLostTimestamp: Date.now()
    }));
    return stillAlive;
  };

  const restoreLives = useCallback((amount: number = 5) => {
    sound.playSuccess();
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

  const completeNode = useCallback((nodeId: string) => {
    sound.playSuccess();
    checkAndUpdateStreak();
    setUser((prev) => {
      if (prev.completedNodes.includes(nodeId)) return prev;
      const nextNodes = [...prev.completedNodes, nodeId];
      const nextXp = prev.xp + 150;
      const candidateUser = {
        ...prev,
        completedNodes: nextNodes,
        xp: nextXp
      };
      const newRank = computeUserRank(candidateUser).id;
      if (newRank !== prev.rank) {
        sound.playSuccess();
      }
      return {
        ...candidateUser,
        rank: newRank
      };
    });
  }, [checkAndUpdateStreak]);

  const completeCase = useCallback((caseId: string) => {
    sound.playSuccess();
    checkAndUpdateStreak();
    setUser((prev) => {
      if (prev.completedCases.includes(caseId)) return prev;
      const nextCases = [...prev.completedCases, caseId];
      const nextXp = prev.xp + 250;
      const candidateUser = {
        ...prev,
        completedCases: nextCases,
        xp: nextXp
      };
      const newRank = computeUserRank(candidateUser).id;
      if (newRank !== prev.rank) {
        sound.playSuccess();
      }
      return {
        ...candidateUser,
        rank: newRank
      };
    });
  }, [checkAndUpdateStreak]);

  const incrementSolvedBlitz = useCallback(() => {
    sound.playSuccess();
    checkAndUpdateStreak();
    setUser((prev) => {
      const nextCount = (prev.solvedBlitzCount || 0) + 1;
      const nextXp = prev.xp + 50;
      const candidateUser = {
        ...prev,
        solvedBlitzCount: nextCount,
        xp: nextXp
      };
      const newRank = computeUserRank(candidateUser).id;
      if (newRank !== prev.rank) {
        sound.playSuccess();
      }
      return {
        ...candidateUser,
        rank: newRank
      };
    });
  }, [checkAndUpdateStreak]);

  const saveReport = (reportData: Omit<IncidentReport, 'id' | 'createdAt'>) => {
    sound.playSuccess();
    const newReport: IncidentReport = {
      ...reportData,
      id: 'rep_' + Math.random().toString(36).substring(2, 9),
      createdAt: new Date().toISOString()
    };
    setUser((prev) => {
      const nextReports = [newReport, ...prev.savedReports];
      const nextXp = prev.xp + 200;
      const candidateUser = {
        ...prev,
        savedReports: nextReports,
        xp: nextXp
      };
      const newRank = computeUserRank(candidateUser).id;
      if (newRank !== prev.rank) {
        sound.playSuccess();
      }
      return {
        ...candidateUser,
        rank: newRank
      };
    });
  };

  const recordQuizAttempt = (tags: string[], isSuccess: boolean) => {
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
  };

  const recordAffinityAttempt = (side: 'red' | 'blue', isSuccess: boolean) => {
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
  };

  const toggleSound = () => {
    setUser((prev) => {
      const nextVal = !prev.soundEnabled;
      sound.enabled = nextVal;
      if (nextVal) sound.playBeep(880, 0.05);
      return { ...prev, soundEnabled: nextVal };
    });
  };

  const setTheme = (theme: ThemeType) => {
    sound.playBeep(1100, 0.04);
    setUser((prev) => ({ ...prev, theme }));
  };

  return (
    <GameContext.Provider
      value={{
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
      }}
    >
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
