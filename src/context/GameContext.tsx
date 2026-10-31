import React, { createContext, useContext, useEffect, useState } from 'react';
import type { IncidentReport, PracticeCase, ThemeType, UserProfile, UserRank } from '../types';
import { sound } from '../utils/soundEffects';
import { computeStateIntegrity, verifyStateIntegrity } from '../utils/cryptoValidator';
import { setStorageItem, syncUserProgressWithCloud } from '../utils/storage';
import { computeUserRank } from '../data/rankRegistry';

export interface GameContextType {
  user: UserProfile;
  deductLife: () => boolean; // returns true if still alive
  restoreLives: (amount?: number) => void;
  addXp: (amount: number) => void;
  completeNode: (nodeId: string) => void;
  completeCase: (caseId: string) => void;
  saveReport: (report: Omit<IncidentReport, 'id' | 'createdAt'>) => void;
  toggleSound: () => void;
  setTheme: (theme: ThemeType) => void;
  recordQuizAttempt: (tags: string[], isSuccess: boolean) => void;
  activeSectorId: number;
  setActiveSectorId: (id: number) => void;
  activeNodeId: string | null;
  setActiveNodeId: (id: string | null) => void;
  currentView: 'dashboard' | 'roadmap' | 'lesson' | 'incidents' | 'blitz' | 'profile';
  setCurrentView: (view: 'dashboard' | 'roadmap' | 'lesson' | 'incidents' | 'blitz' | 'profile') => void;
  dismissTamperWarning: () => void;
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

const INITIAL_USER: UserProfile = {
  id: 'usr_' + Math.random().toString(36).substring(2, 9),
  username: 'net_intruder_0x',
  rank: 'trainee',
  xp: 0,
  lives: 5,
  maxLives: 5,
  streak: 1,
  lastActiveDate: new Date().toISOString().split('T')[0],
  completedNodes: [],
  completedCases: [],
  solvedBlitzCount: 0,
  savedReports: [],
  unlockedBadges: ['badge_first_boot'],
  soundEnabled: true,
  theme: 'matrix',
  skillTelemetry: {},
  tamperDetected: false
};

const GameContext = createContext<GameContextType | undefined>(undefined);

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile>(() => {
    let baseUser = INITIAL_USER;
    if (typeof window !== 'undefined') {
      const tg = (window as unknown as { Telegram?: { WebApp?: { initDataUnsafe?: { user?: { username?: string; first_name?: string } } } } }).Telegram?.WebApp;
      const tgUser = tg?.initDataUnsafe?.user;
      if (tgUser && (tgUser.username || tgUser.first_name)) {
        baseUser = {
          ...INITIAL_USER,
          username: tgUser.username || tgUser.first_name || INITIAL_USER.username
        };
      }
    }

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Check signed payload format
        if (parsed && parsed.integritySignature && parsed.user) {
          const isValid = verifyStateIntegrity(parsed.user, parsed.integritySignature);
          if (isValid) {
            const restoredUser = {
              ...baseUser,
              ...parsed.user,
              skillTelemetry: parsed.user.skillTelemetry || {},
              tamperDetected: false
            };
            return {
              ...restoredUser,
              rank: computeUserRank(restoredUser).id
            };
          } else {
            // Tamper detected! Rollback illegitimately patched XP/lives
            const legitimateMaxXp =
              (parsed.user.completedNodes?.length || 0) * 150 +
              (parsed.user.completedCases?.length || 0) * 250 +
              (parsed.user.savedReports?.length || 0) * 200 +
              (parsed.user.solvedBlitzCount || 0) * 75;

            const safeXp = Math.min(parsed.user.xp || 0, legitimateMaxXp);
            const restoredUser = {
              ...baseUser,
              ...parsed.user,
              xp: safeXp,
              lives: 5,
              skillTelemetry: parsed.user.skillTelemetry || {},
              tamperDetected: true
            };
            return {
              ...restoredUser,
              rank: computeUserRank(restoredUser).id
            };
          }
        } else if (parsed && typeof parsed.xp === 'number') {
          // Backward compatibility for unsigned first-load state
          const restoredUser = {
            ...baseUser,
            ...parsed,
            skillTelemetry: parsed.skillTelemetry || {},
            tamperDetected: false
          };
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
  useEffect(() => {
    syncUserProgressWithCloud(STORAGE_KEY, user).then((merged) => {
      if (merged) {
        setUser(merged);
      }
    });
  }, []);

  // Save signed state to localStorage and sync to Telegram CloudStorage on change
  useEffect(() => {
    try {
      const integritySignature = computeStateIntegrity(user);
      setStorageItem(STORAGE_KEY, JSON.stringify({ user, integritySignature }));
    } catch {
      // Ignore quota exceeded
    }
  }, [user]);

  // Sync sound setting
  useEffect(() => {
    sound.enabled = user.soundEnabled;
  }, [user.soundEnabled]);

  const addXp = (amount: number) => {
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
  };

  const deductLife = (): boolean => {
    sound.playError();
    let stillAlive = true;
    setUser((prev) => {
      const newLives = Math.max(0, prev.lives - 1);
      stillAlive = newLives > 0;
      return {
        ...prev,
        lives: newLives,
        lastLifeLostTimestamp: Date.now()
      };
    });
    return stillAlive;
  };

  const restoreLives = (amount: number = 5) => {
    sound.playSuccess();
    setUser((prev) => ({
      ...prev,
      lives: Math.min(prev.maxLives, prev.lives + amount)
    }));
  };

  const checkAndUpdateStreak = () => {
    const today = new Date().toISOString().split('T')[0];
    setUser((prev) => {
      if (prev.lastActiveDate === today) return prev;
      
      const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
      const newStreak = prev.lastActiveDate === yesterday ? prev.streak + 1 : 1;
      
      return {
        ...prev,
        streak: newStreak,
        lastActiveDate: today
      };
    });
  };

  const completeNode = (nodeId: string) => {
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
  };

  const completeCase = (caseId: string) => {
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
  };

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

  const dismissTamperWarning = () => {
    setUser((prev) => ({ ...prev, tamperDetected: false }));
  };

  return (
    <GameContext.Provider
      value={{
        user,
        deductLife,
        restoreLives,
        addXp,
        completeNode,
        completeCase,
        saveReport,
        toggleSound,
        setTheme,
        recordQuizAttempt,
        activeSectorId,
        setActiveSectorId,
        activeNodeId,
        setActiveNodeId,
        currentView,
        setCurrentView,
        dismissTamperWarning,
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
