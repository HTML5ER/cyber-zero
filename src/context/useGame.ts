import { createContext, useContext } from 'react';
import type { IncidentReport, PracticeCase, SpecializationTrack, ThemeType, UserProfile } from '../types';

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
  setSelectedTrack: (track: SpecializationTrack) => void;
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

export const GameContext = createContext<GameContextType | undefined>(undefined);

export const useGame = () => {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
};
