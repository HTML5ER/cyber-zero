import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { GameProvider } from '../context/GameContext';
import { ProfileView } from '../components/ProfileView';
import { Dashboard } from '../components/Dashboard';
import {
  HUGINN_EVOLUTION_TIERS,
  HUGINN_FEED_QUOTES,
  HUGINN_POKE_QUOTES
} from '../data/huginnDialogues';

function seedUser(overrides: {
  xp?: number;
  streak?: number;
  lives?: number;
  completedNodes?: string[];
  completedCases?: string[];
} = {}) {
  localStorage.setItem(
    'cyberzero_player_state_v1',
    JSON.stringify({
      user: {
        id: 'usr_huginn_test',
        username: 'huginn_tester',
        rank: 'trainee',
        xp: overrides.xp ?? 100,
        lives: overrides.lives ?? 5,
        maxLives: 5,
        streak: overrides.streak ?? 2,
        lastActiveDate: '2026-01-01',
        completedNodes: overrides.completedNodes ?? [],
        completedCases: overrides.completedCases ?? [],
        claimedRewards: [],
        solvedBlitzCount: 0,
        savedReports: [],
        unlockedBadges: ['badge_first_boot'],
        soundEnabled: false,
        theme: 'matrix',
        selectedTrack: 'core',
        affinityStats: {
          redScore: 0,
          blueScore: 0,
          redAttempts: 0,
          blueAttempts: 0
        }
      }
    })
  );
}

describe('Huginn Views Integration', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders ProfileView Huginn Evolution showcase with tier 0 for L0 trainee and all 4 evolution tiers', () => {
    seedUser({ xp: 100, streak: 2 });

    render(
      <GameProvider>
        <ProfileView />
      </GameProvider>
    );

    expect(screen.getByText(/Эволюция Хугина \(L0 → L6\)/i)).toBeTruthy();

    const avatars = screen.getAllByRole('img', { name: /Huginn/i });
    expect(avatars.some((a) => a.getAttribute('data-tier') === '0')).toBe(true);

    for (const tier of HUGINN_EVOLUTION_TIERS) {
      expect(screen.getByText(tier.titleRu)).toBeTruthy();
      expect(screen.getByText(tier.rankRangeLabel)).toBeTruthy();
    }
  });

  it('renders HuginnAvatar with data-tier="3" for L6 secops_commander', () => {
    seedUser({
      xp: 12000,
      streak: 5,
      completedNodes: [
        'mod_01_need_for_cybersecurity',
        'mod_02_attacks_concepts_techniques'
      ],
      completedCases: ['case_1', 'case_2']
    });

    render(
      <GameProvider>
        <ProfileView />
      </GameProvider>
    );

    const avatars = screen.getAllByRole('img', { name: /Huginn/i });
    expect(avatars.some((a) => a.getAttribute('data-tier') === '3')).toBe(true);
  });

  it('switches Huginn to proud emotion and shows a feed quote when clicking "Угостить пакетом"', () => {
    seedUser({ xp: 200, streak: 2 });

    render(
      <GameProvider>
        <ProfileView />
      </GameProvider>
    );

    const feedBtn = screen.getByRole('button', { name: /Угостить пакетом/i });
    fireEvent.click(feedBtn);

    const avatars = screen.getAllByRole('img', { name: /Huginn/i });
    expect(avatars.some((a) => a.getAttribute('data-emotion') === 'proud')).toBe(true);
    expect(HUGINN_FEED_QUOTES.some((q) => screen.queryByText(q) !== null)).toBe(true);
  });

  it('triggers angry/glitch poke reaction after 5 rapid clicks on Huginn avatar', () => {
    seedUser({ xp: 200, streak: 2 });

    render(
      <GameProvider>
        <ProfileView />
      </GameProvider>
    );

    const pokeBtn = screen.getByRole('button', { name: /Взаимодействовать с Хугином/i });
    for (let i = 0; i < 5; i++) {
      fireEvent.click(pokeBtn);
    }

    const avatars = screen.getAllByRole('img', { name: /Huginn/i });
    expect(
      avatars.some((a) => {
        const emotion = a.getAttribute('data-emotion');
        return emotion === 'angry' || emotion === 'glitch';
      })
    ).toBe(true);
    expect(HUGINN_POKE_QUOTES.some((q) => screen.queryByText(q) !== null)).toBe(true);
  });

  it('renders Dashboard with Huginn context and primary CTA intact', () => {
    seedUser({ xp: 150, streak: 3 });

    render(
      <GameProvider>
        <Dashboard />
      </GameProvider>
    );

    expect(screen.getByText(/Продолжить операцию/i)).toBeTruthy();
    expect(screen.getByText(/Активный модуль/i)).toBeTruthy();
  });
});
