import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { GameProvider } from '../context/GameContext';
import { useGame } from '../context/useGame';
import { TrackSelectorCard } from '../components/TrackSelectorCard';
import { Dashboard } from '../components/Dashboard';
import { RoadmapView } from '../components/RoadmapView';
import { ProfileView } from '../components/ProfileView';
import { SECTOR_0_MODULES_LIST, SECTOR_1_MODULES_LIST } from '../data/curriculumRegistry';
import { MODULE_11_DATA } from '../data/module11Data';
import { MODULE_12_DATA } from '../data/module12Data';
import type { SpecializationTrack } from '../types';
import React, { useEffect } from 'react';

const SEC0_AND_SEC1_IDS = [...SECTOR_0_MODULES_LIST, ...SECTOR_1_MODULES_LIST].map(
  (m) => m.moduleId
);

function seedUser(overrides: {
  completedNodes?: string[];
  selectedTrack?: SpecializationTrack;
  affinityStats?: { redScore: number; blueScore: number; redAttempts: number; blueAttempts: number };
}) {
  localStorage.setItem(
    'cyberzero_player_state_v1',
    JSON.stringify({
      user: {
        id: 'usr_ui_test',
        username: 'ui_tester',
        rank: 'trainee',
        xp: 500,
        lives: 5,
        maxLives: 5,
        streak: 1,
        lastActiveDate: '2026-01-01',
        completedNodes: overrides.completedNodes ?? [],
        completedCases: [],
        claimedRewards: [],
        solvedBlitzCount: 0,
        savedReports: [],
        unlockedBadges: ['badge_first_boot'],
        soundEnabled: false,
        theme: 'matrix',
        selectedTrack: overrides.selectedTrack ?? 'core',
        affinityStats: overrides.affinityStats ?? {
          redScore: 0,
          blueScore: 0,
          redAttempts: 0,
          blueAttempts: 0
        }
      }
    })
  );
}

const RoadmapSector2Harness: React.FC = () => {
  const { setActiveSectorId } = useGame();
  useEffect(() => {
    setActiveSectorId(2);
  }, [setActiveSectorId]);
  return <RoadmapView />;
};

describe('Stage 2 Specialization Branching UI', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe('TrackSelectorCard', () => {
    it('renders fork_prompt mode with 3 track cards and affinity recommendation', () => {
      const onSelectTrack = vi.fn();
      render(
        <TrackSelectorCard
          mode="fork_prompt"
          selectedTrack="core"
          isSec1Done={true}
          affinityHint="blue"
          onSelectTrack={onSelectTrack}
        />
      );

      expect(screen.getByText('BLUE TEAM')).toBeInTheDocument();
      expect(screen.getByText('RED TEAM')).toBeInTheDocument();
      expect(screen.getByText('PURPLE')).toBeInTheDocument();
      expect(screen.getByText('ПО ПРОФИЛЮ')).toBeInTheDocument();
      expect(screen.getByText(/Выбор мягкий/i)).toBeInTheDocument();

      fireEvent.click(screen.getByText('RED TEAM'));
      expect(onSelectTrack).toHaveBeenCalledWith('red');
    });

    it('renders switcher mode with aria-pressed state and triggers onSelectTrack', () => {
      const onSelectTrack = vi.fn();
      render(
        <TrackSelectorCard
          mode="switcher"
          selectedTrack="blue"
          isSec1Done={true}
          onSelectTrack={onSelectTrack}
        />
      );

      const blueBtn = screen.getByRole('button', { name: 'BLUE' });
      const redBtn = screen.getByRole('button', { name: 'RED' });
      const purpleBtn = screen.getByRole('button', { name: 'PURPLE' });

      expect(blueBtn).toHaveAttribute('aria-pressed', 'true');
      expect(redBtn).toHaveAttribute('aria-pressed', 'false');
      expect(purpleBtn).toHaveAttribute('aria-pressed', 'false');

      fireEvent.click(purpleBtn);
      expect(onSelectTrack).toHaveBeenCalledWith('purple');
    });
  });

  describe('Dashboard', () => {
    it('hides fork prompt before SEC-1 completion and shows it after SEC-1', () => {
      seedUser({ completedNodes: [] });
      const { unmount } = render(
        <GameProvider>
          <Dashboard />
        </GameProvider>
      );
      expect(screen.queryByLabelText('Выбор специализации после SEC-1')).not.toBeInTheDocument();
      unmount();

      seedUser({
        completedNodes: [...SEC0_AND_SEC1_IDS, MODULE_11_DATA.moduleId, MODULE_12_DATA.moduleId],
        selectedTrack: 'core'
      });
      render(
        <GameProvider>
          <Dashboard />
        </GameProvider>
      );

      expect(screen.getByLabelText('Выбор специализации после SEC-1')).toBeInTheDocument();
      // Currently core recommends M13
      expect(screen.getByText(/АКТИВНЫЙ МОДУЛЬ 13/i)).toBeInTheDocument();

      // Selecting BLUE TEAM hides fork prompt, shows BLUE TEAM pill, and switches Next Step to M15
      fireEvent.click(screen.getByText('BLUE TEAM'));
      expect(screen.queryByLabelText('Выбор специализации после SEC-1')).not.toBeInTheDocument();
      expect(screen.getByText('BLUE TEAM')).toBeInTheDocument();
      expect(screen.getByText(/АКТИВНЫЙ МОДУЛЬ 15/i)).toBeInTheDocument();
    });
  });

  describe('RoadmapView SEC-2', () => {
    it('shows track badges, keeps all 5 slots clickable, and auto-focuses first incomplete track module', () => {
      seedUser({
        completedNodes: [...SEC0_AND_SEC1_IDS, MODULE_11_DATA.moduleId, MODULE_12_DATA.moduleId],
        selectedTrack: 'red'
      });

      render(
        <GameProvider>
          <RoadmapSector2Harness />
        </GameProvider>
      );

      // Red track after M11+M12 auto-focuses M13, while M15 is badged ДОП.
      expect(screen.getByText(/ФЛАГМАНСКИЙ МОДУЛЬ 13/i)).toBeInTheDocument();
      expect(screen.getByText('ДОП.')).toBeInTheDocument();

      // Switch to BLUE -> auto-focuses M15, and M13/M14 become ДОП.
      fireEvent.click(screen.getByRole('button', { name: 'BLUE' }));
      expect(screen.getByText(/ФЛАГМАНСКИЙ МОДУЛЬ 15/i)).toBeInTheDocument();
      expect(screen.getAllByText('ДОП.').length).toBe(2);

      // Soft choice: M13 slot is still clickable!
      fireEvent.click(screen.getByRole('button', { name: /M13/i }));
      expect(screen.getByText(/ФЛАГМАНСКИЙ МОДУЛЬ 13/i)).toBeInTheDocument();
    });
  });

  describe('ProfileView', () => {
    it('displays active track badge and allows switching specialization track', () => {
      seedUser({
        completedNodes: SEC0_AND_SEC1_IDS,
        selectedTrack: 'core'
      });

      render(
        <GameProvider>
          <ProfileView />
        </GameProvider>
      );

      expect(screen.getByText('CORE')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'RED' }));
      expect(screen.getByText('RED TEAM')).toBeInTheDocument();
    });
  });
});
