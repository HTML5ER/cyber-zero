import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  TELEMETRY_STORAGE_KEY,
  MAX_TELEMETRY_EVENTS,
  trackEvent,
  trackAppOpenOnce,
  getFunnelSummary,
  getTelemetryEvents,
  resetTelemetry,
  parseCampaignDeepLink,
  sanitizeRefToken,
  type FunnelEventProps
} from '../utils/telemetry';

describe('stage2Telemetry: zero-PII local funnel telemetry', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    localStorage.clear();
    resetTelemetry();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    resetTelemetry();
  });

  it('records all 5 funnel events in localStorage under TELEMETRY_STORAGE_KEY with ephemeral sessionId', () => {
    trackAppOpenOnce({ track: 'core' });
    trackEvent('lesson_start', {
      track: 'blue',
      sectorId: 2,
      moduleNumber: 15,
      nodeId: 'sec2_mod15_l1',
      mode: 'lesson'
    });
    trackEvent('lesson_complete', {
      track: 'blue',
      sectorId: 2,
      moduleNumber: 15,
      nodeId: 'sec2_mod15_l1',
      mode: 'lesson',
      status: 'passed',
      scorePct: 92,
      durationSec: 145
    });
    trackEvent('incident_submit', {
      track: 'red',
      caseId: 'case_ssh_cron_persistence',
      isCommunity: false,
      status: 'approved',
      scorePct: 100
    });
    trackEvent('blitz_finish', {
      track: 'purple',
      mode: 'sprint',
      status: 'passed',
      scorePct: 80,
      durationSec: 42
    });

    const events = getTelemetryEvents();
    expect(events).toHaveLength(5);
    expect(events.map((e) => e.event)).toEqual([
      'app_open',
      'lesson_start',
      'lesson_complete',
      'incident_submit',
      'blitz_finish'
    ]);

    for (const ev of events) {
      expect(ev.sessionId).toMatch(/^ses_[a-z0-9]+_[a-z0-9]+$/);
      expect(typeof ev.ts).toBe('number');
    }

    const raw = localStorage.getItem(TELEMETRY_STORAGE_KEY);
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw!);
    expect(parsed.events).toHaveLength(5);
  });

  it('strips all PII and unknown keys and clamps numeric/enum props', () => {
    const dirtyProps = {
      track: 'blue',
      sectorId: 2.9,
      moduleNumber: 11.2,
      nodeId: '  node_m11_01  ',
      status: 'approved',
      scorePct: 134.7,
      durationSec: -12,
      mode: 'exam',
      username: 'alice_tg',
      userId: 999888777,
      telegramId: '123456789',
      executiveSummary: 'Attacker compromised host 10.0.0.5',
      timelineIoCs: '192.168.1.100, evil.exe',
      rootCauseAnalysis: 'Weak SSH password',
      remediationPlan: 'Rotate keys immediately',
      arbitraryExtra: 'should_not_persist'
    } as unknown as FunnelEventProps;

    const record = trackEvent('incident_submit', dirtyProps);
    expect(record).not.toBeNull();
    expect(record!.props).toEqual({
      track: 'blue',
      sectorId: 2,
      moduleNumber: 11,
      nodeId: 'node_m11_01',
      status: 'approved',
      scorePct: 100,
      durationSec: 0,
      mode: 'exam'
    });

    const raw = localStorage.getItem(TELEMETRY_STORAGE_KEY) ?? '';
    expect(raw).not.toContain('alice_tg');
    expect(raw).not.toContain('999888777');
    expect(raw).not.toContain('123456789');
    expect(raw).not.toContain('executiveSummary');
    expect(raw).not.toContain('timelineIoCs');
    expect(raw).not.toContain('rootCauseAnalysis');
    expect(raw).not.toContain('remediationPlan');
    expect(raw).not.toContain('arbitraryExtra');

    const invalidEnumRecord = trackEvent('lesson_complete', {
      track: 'invalid_track' as FunnelEventProps['track'],
      status: 'unknown_status' as FunnelEventProps['status'],
      mode: 'unknown_mode' as FunnelEventProps['mode'],
      scorePct: -15
    });
    expect(invalidEnumRecord!.props).toEqual({ scorePct: 0 });
  });

  it('scrubs community caseId to community_case while preserving built-in caseId', () => {
    const communityRecord = trackEvent('incident_submit', {
      caseId: 'custom_user_authored_secret_slug',
      isCommunity: true,
      status: 'approved'
    });
    expect(communityRecord!.props.caseId).toBe('community_case');
    expect(communityRecord!.props.isCommunity).toBe(true);

    const communityNoId = trackEvent('incident_submit', {
      isCommunity: true,
      status: 'rejected'
    });
    expect(communityNoId!.props.caseId).toBe('community_case');

    const builtinRecord = trackEvent('incident_submit', {
      caseId: 'case_ad_kerberoasting',
      isCommunity: false,
      status: 'approved'
    });
    expect(builtinRecord!.props.caseId).toBe('case_ad_kerberoasting');

    const raw = localStorage.getItem(TELEMETRY_STORAGE_KEY) ?? '';
    expect(raw).not.toContain('custom_user_authored_secret_slug');
  });

  it('caps ring buffer at MAX_TELEMETRY_EVENTS (100) and unique node arrays at 200', () => {
    for (let i = 0; i < 125; i++) {
      trackEvent('blitz_finish', {
        mode: 'assembly',
        status: 'passed',
        scorePct: i % 101,
        durationSec: i
      });
    }

    const events = getTelemetryEvents();
    expect(events).toHaveLength(MAX_TELEMETRY_EVENTS);
    expect(events[0].props.durationSec).toBe(25);
    expect(events[events.length - 1].props.durationSec).toBe(124);

    let summary = getFunnelSummary();
    expect(summary.bufferLength).toBe(100);
    expect(summary.totalEventsRecorded).toBe(125);
    expect(summary.counts.blitz_finish).toBe(125);

    for (let i = 0; i < 210; i++) {
      trackEvent('lesson_start', { nodeId: `node_${i}` });
    }
    // Duplicate node should not increase uniqueNodesStarted
    trackEvent('lesson_start', { nodeId: 'node_0' });

    summary = getFunnelSummary();
    expect(summary.uniqueNodesStarted).toBe(200);
    expect(summary.counts.lesson_start).toBe(211);
  });

  it('deduplicates trackAppOpenOnce across StrictMode double-calls and resets on resetTelemetry()', () => {
    const first = trackAppOpenOnce({ track: 'core' });
    const second = trackAppOpenOnce({ track: 'core' });

    expect(first).not.toBeNull();
    expect(second).toBeNull();
    expect(getFunnelSummary().counts.app_open).toBe(1);
    expect(getTelemetryEvents()).toHaveLength(1);

    resetTelemetry();
    const afterReset = trackAppOpenOnce({ track: 'red' });
    expect(afterReset).not.toBeNull();
    expect(getFunnelSummary().counts.app_open).toBe(1);
    expect(afterReset!.props.track).toBe('red');
  });

  it('computes accurate FunnelSummary counts for starts, completions, and incident approvals/rejections', () => {
    expect(getFunnelSummary()).toEqual({
      counts: {
        app_open: 0,
        lesson_start: 0,
        lesson_complete: 0,
        incident_submit: 0,
        blitz_finish: 0
      },
      uniqueNodesStarted: 0,
      uniqueNodesCompleted: 0,
      incidentApproved: 0,
      incidentRejected: 0,
      totalEventsRecorded: 0,
      bufferLength: 0,
      firstEventAt: null,
      lastEventAt: null,
      firstTouchRef: null,
      lastTouchRef: null,
      refCounts: {}
    });

    trackAppOpenOnce({ track: 'core' });
    trackEvent('lesson_start', { nodeId: 'm01_l1' });
    trackEvent('lesson_start', { nodeId: 'm01_l1' });
    trackEvent('lesson_start', { nodeId: 'm01_l2' });
    trackEvent('lesson_complete', { nodeId: 'm01_l1', status: 'passed' });
    trackEvent('incident_submit', { caseId: 'case_1', status: 'approved' });
    trackEvent('incident_submit', { caseId: 'case_2', status: 'approved' });
    trackEvent('incident_submit', { caseId: 'case_3', status: 'rejected' });
    trackEvent('blitz_finish', { mode: 'sprint', status: 'passed', scorePct: 90 });

    const summary = getFunnelSummary();
    expect(summary.counts).toEqual({
      app_open: 1,
      lesson_start: 3,
      lesson_complete: 1,
      incident_submit: 3,
      blitz_finish: 1
    });
    expect(summary.uniqueNodesStarted).toBe(2);
    expect(summary.uniqueNodesCompleted).toBe(1);
    expect(summary.incidentApproved).toBe(2);
    expect(summary.incidentRejected).toBe(1);
    expect(summary.totalEventsRecorded).toBe(9);
    expect(summary.bufferLength).toBe(9);
    expect(summary.firstEventAt).not.toBeNull();
    expect(summary.lastEventAt).not.toBeNull();
    expect(summary.lastEventAt!).toBeGreaterThanOrEqual(summary.firstEventAt!);
  });

  it('handles localStorage errors and corrupted JSON gracefully without throwing', () => {
    localStorage.setItem(TELEMETRY_STORAGE_KEY, '{not-valid-json');
    expect(getTelemetryEvents()).toEqual([]);
    expect(getFunnelSummary().totalEventsRecorded).toBe(0);

    const getItemSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });
    const removeItemSpy = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });

    expect(() => trackAppOpenOnce({ track: 'core' })).not.toThrow();
    expect(() => trackEvent('lesson_start', { nodeId: 'n1' })).not.toThrow();
    expect(() => getFunnelSummary()).not.toThrow();
    expect(() => getTelemetryEvents()).not.toThrow();
    expect(() => resetTelemetry()).not.toThrow();

    getItemSpy.mockRestore();
    setItemSpy.mockRestore();
    removeItemSpy.mockRestore();
  });

  it('never touches Telegram.WebApp.CloudStorage', () => {
    const cloudGetItem = vi.fn();
    const cloudSetItem = vi.fn();
    const cloudRemoveItem = vi.fn();
    const cloudGetKeys = vi.fn();

    const win = window as unknown as {
      Telegram?: {
        WebApp?: {
          CloudStorage?: {
            getItem: typeof cloudGetItem;
            setItem: typeof cloudSetItem;
            removeItem: typeof cloudRemoveItem;
            getKeys: typeof cloudGetKeys;
          };
        };
      };
    };

    const prevTelegram = win.Telegram;
    win.Telegram = {
      WebApp: {
        CloudStorage: {
          getItem: cloudGetItem,
          setItem: cloudSetItem,
          removeItem: cloudRemoveItem,
          getKeys: cloudGetKeys
        }
      }
    };

    try {
      trackAppOpenOnce({ track: 'blue' });
      trackEvent('lesson_start', { nodeId: 'm01_l1' });
      trackEvent('lesson_complete', { nodeId: 'm01_l1', status: 'passed' });
      trackEvent('incident_submit', { caseId: 'case_1', status: 'approved' });
      trackEvent('blitz_finish', { mode: 'sprint', status: 'passed' });
      getFunnelSummary();
      getTelemetryEvents();
      resetTelemetry();

      expect(cloudGetItem).not.toHaveBeenCalled();
      expect(cloudSetItem).not.toHaveBeenCalled();
      expect(cloudRemoveItem).not.toHaveBeenCalled();
      expect(cloudGetKeys).not.toHaveBeenCalled();
    } finally {
      win.Telegram = prevTelegram;
    }
  });

  it('sends optional remote telemetry when VITE_TELEMETRY_ENDPOINT is configured and fails silently on error', () => {
    vi.stubEnv('VITE_TELEMETRY_ENDPOINT', 'https://telemetry.example.invalid/collect');
    const sendBeaconMock = vi.fn().mockReturnValue(true);
    Object.defineProperty(navigator, 'sendBeacon', {
      configurable: true,
      value: sendBeaconMock
    });

    trackEvent('app_open', { track: 'core' });
    expect(sendBeaconMock).toHaveBeenCalledTimes(1);
    expect(sendBeaconMock.mock.calls[0][0]).toBe('https://telemetry.example.invalid/collect');

    // Fallback to fetch if sendBeacon returns false, and swallow rejection
    sendBeaconMock.mockReturnValueOnce(false);
    const fetchMock = vi.fn().mockRejectedValue(new Error('Network down'));
    vi.stubGlobal('fetch', fetchMock);

    expect(() => trackEvent('blitz_finish', { mode: 'sprint', status: 'timeout' })).not.toThrow();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('parses campaign deep-links (?ref=, ?utm_source=, startapp=ref_*, and <case>__ref_<src>) safely', () => {
    expect(parseCampaignDeepLink({ search: '?ref=Reels_Stuxnet_01', hash: '', tgStartParam: null })).toEqual({
      casePayload: null,
      ref: 'reels_stuxnet_01'
    });

    expect(
      parseCampaignDeepLink({
        search: '?case=case_linux_suid_cron&ref=shorts_02',
        hash: '',
        tgStartParam: null
      })
    ).toEqual({
      casePayload: 'case_linux_suid_cron',
      ref: 'shorts_02'
    });

    expect(
      parseCampaignDeepLink({
        search: '',
        hash: '',
        tgStartParam: 'case_web_sqli_webshell__ref_tg_post_04'
      })
    ).toEqual({
      casePayload: 'case_web_sqli_webshell',
      ref: 'tg_post_04'
    });

    expect(
      parseCampaignDeepLink({
        search: '',
        hash: '#ref_habr_01',
        tgStartParam: null
      })
    ).toEqual({
      casePayload: null,
      ref: 'habr_01'
    });

    // Rejects invalid / XSS / PII-like tokens
    expect(sanitizeRefToken('user@example.com')).toBeNull();
    expect(sanitizeRefToken('<script>alert(1)</script>')).toBeNull();
  });

  it('tracks firstTouchRef, lastTouchRef, and per-source refCounts on app_open without PII', () => {
    trackEvent('app_open', { track: 'core', ref: 'Reels_V01_Stuxnet' });
    trackEvent('app_open', { track: 'core', ref: 'habr_article_01' });
    trackEvent('app_open', { track: 'core', ref: 'reels_v01_stuxnet' });

    const summary = getFunnelSummary();
    expect(summary.firstTouchRef).toBe('reels_v01_stuxnet');
    expect(summary.lastTouchRef).toBe('reels_v01_stuxnet');
    expect(summary.refCounts).toEqual({
      reels_v01_stuxnet: 2,
      habr_article_01: 1
    });
  });
});
