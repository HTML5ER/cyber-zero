import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { GameProvider } from '../context/GameContext';
import { ProfileView } from '../components/ProfileView';
import {
  CLOUD_STORAGE_LIMIT_BYTES,
  collectTmaDiagnostics,
  formatAnonymousFieldReport
} from '../utils/tmaDiagnostics';
import { resetTelemetry, trackEvent } from '../utils/telemetry';
import * as clipboardUtils from '../utils/clipboard';
import type { UserProfile } from '../types';

function makeUser(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    id: 'usr_diag_test',
    username: 'diag_operator',
    rank: 'trainee',
    xp: 250,
    lives: 5,
    maxLives: 5,
    streak: 3,
    lastActiveDate: '2026-03-01',
    completedNodes: ['node_1_1', 'node_1_2'],
    completedCases: ['case_1'],
    claimedRewards: [],
    solvedBlitzCount: 2,
    savedReports: [],
    unlockedBadges: ['badge_first_boot'],
    soundEnabled: false,
    theme: 'matrix',
    selectedTrack: 'blue',
    ...overrides
  };
}

describe('TMA Diagnostics & Field Report', () => {
  const originalTelegram = (window as unknown as { Telegram?: unknown }).Telegram;

  beforeEach(() => {
    localStorage.clear();
    resetTelemetry();
    delete (window as unknown as { Telegram?: unknown }).Telegram;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalTelegram === undefined) {
      delete (window as unknown as { Telegram?: unknown }).Telegram;
    } else {
      (window as unknown as { Telegram?: unknown }).Telegram = originalTelegram;
    }
  });

  it('collectTmaDiagnostics returns browser fallback values when window.Telegram is absent', () => {
    const user = makeUser();
    const snap = collectTmaDiagnostics(user);

    expect(snap.isTelegramWebApp).toBe(false);
    expect(snap.platform).toBe('web');
    expect(snap.tmaVersion).toBe('browser');
    expect(snap.colorScheme).toBe('dark');
    expect(snap.safeAreaTop).toBe(0);
    expect(snap.safeAreaBottom).toBe(0);
    expect(snap.hasBackButton).toBe(false);
    expect(snap.hasCloudStorage).toBe(false);
    expect(snap.cloudLimitBytes).toBe(CLOUD_STORAGE_LIMIT_BYTES);
    expect(snap.cloudPayloadBytes).toBeGreaterThan(0);
    expect(snap.cloudUsagePct).toBeGreaterThanOrEqual(0);
    expect(snap.cloudUsagePct).toBeLessThanOrEqual(100);
    expect(snap.selectedTrack).toBe('blue');
    expect(snap.completedNodesCount).toBe(2);
    expect(snap.completedCasesCount).toBe(1);
  });

  it('collectTmaDiagnostics reads mocked window.Telegram.WebApp (ios, safeAreaInset, BackButton, CloudStorage)', () => {
    (window as unknown as { Telegram?: unknown }).Telegram = {
      WebApp: {
        initData: 'query_id=test&user=%7B%22id%22%3A123%7D',
        platform: 'ios',
        version: '7.10',
        colorScheme: 'dark',
        viewportHeight: 844,
        viewportStableHeight: 810,
        isVersionAtLeast: (v: string) => v === '6.9',
        safeAreaInset: { top: 47, bottom: 34 },
        BackButton: { show: vi.fn(), hide: vi.fn() },
        CloudStorage: { getItem: vi.fn(), setItem: vi.fn() }
      }
    };

    const user = makeUser({ theme: 'cyan', selectedTrack: 'red' });
    const snap = collectTmaDiagnostics(user);

    expect(snap.isTelegramWebApp).toBe(true);
    expect(snap.platform).toBe('ios');
    expect(snap.tmaVersion).toBe('7.10');
    expect(snap.colorScheme).toBe('dark');
    expect(snap.viewportHeight).toBe(844);
    expect(snap.viewportStableHeight).toBe(810);
    expect(snap.safeAreaTop).toBe(47);
    expect(snap.safeAreaBottom).toBe(34);
    expect(snap.hasBackButton).toBe(true);
    expect(snap.hasCloudStorage).toBe(true);
    expect(snap.theme).toBe('cyan');
    expect(snap.selectedTrack).toBe('red');
  });

  it('formatAnonymousFieldReport contains zero PII even with sensitive username/id', () => {
    const user = makeUser({
      id: 'tg_99887766',
      username: 'secret_alice_99'
    });
    const snap = collectTmaDiagnostics(user);
    const jsonText = formatAnonymousFieldReport(snap);

    expect(jsonText).not.toContain('secret_alice_99');
    expect(jsonText).not.toContain('tg_99887766');

    const parsed = JSON.parse(jsonText) as Record<string, unknown>;
    expect(parsed.schema).toBe('cyberzero_field_report_v1');
    expect(typeof parsed.generatedAt).toBe('string');
    expect(parsed.environment).toBeDefined();
    expect(parsed.storage).toBeDefined();
    expect(parsed.progress).toBeDefined();
    expect(parsed.funnel).toBeDefined();
  });

  it('ProfileView diagnostics panel is collapsed by default, expands on click, shows budget & 5 funnel counters, and copies report', async () => {
    const user = makeUser();
    localStorage.setItem('cyberzero_player_state_v1', JSON.stringify({ user }));

    trackEvent('app_open', { track: 'blue' });
    trackEvent('lesson_start', { track: 'blue', nodeId: 'node_1_1' });
    trackEvent('lesson_complete', { track: 'blue', nodeId: 'node_1_1' });
    trackEvent('incident_submit', { track: 'blue', caseId: 'case_1', status: 'approved' });
    trackEvent('blitz_finish', { track: 'blue', mode: 'sprint' });

    const copySpy = vi.spyOn(clipboardUtils, 'copyToClipboard').mockResolvedValue(true);

    render(
      <GameProvider>
        <ProfileView />
      </GameProvider>
    );

    const toggleBtn = screen.getByRole('button', { name: /ДИАГНОСТИКА TMA И ВОРОНКА/i });
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText(/Скопировать анонимный отчёт тестера/i)).toBeNull();

    fireEvent.click(toggleBtn);
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('true');

    expect(screen.getByText(/\/ 4096 B/)).toBeDefined();
    for (const eventName of [
      'app_open',
      'lesson_start',
      'lesson_complete',
      'incident_submit',
      'blitz_finish'
    ]) {
      expect(screen.getByText(eventName)).toBeDefined();
    }

    const copyBtn = screen.getByRole('button', { name: /Скопировать анонимный отчёт тестера/i });
    fireEvent.click(copyBtn);

    await waitFor(() => {
      expect(copySpy).toHaveBeenCalledTimes(1);
      expect(screen.getByText(/Отчёт скопирован/i)).toBeDefined();
    });

    const copiedPayload = copySpy.mock.calls[0]?.[0] ?? '';
    expect(copiedPayload).toContain('cyberzero_field_report_v1');
    expect(copiedPayload).not.toContain('diag_operator');
  });
});
