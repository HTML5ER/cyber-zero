import type { SpecializationTrack, UserProfile, UserRank } from '../types';
import { compactCloudPayload, isCloudStorageAvailable, normalizeTrack } from './storage';
import { getFunnelSummary, type FunnelSummary } from './telemetry';

export const CLOUD_STORAGE_LIMIT_BYTES = 4096;

export interface TmaDiagnosticsSnapshot {
  isTelegramWebApp: boolean;
  platform: string;
  tmaVersion: string;
  colorScheme: string;
  viewportWidth: number;
  viewportHeight: number;
  viewportStableHeight: number | null;
  safeAreaTop: number;
  safeAreaBottom: number;
  hasBackButton: boolean;
  hasCloudStorage: boolean;
  cloudPayloadBytes: number;
  cloudLimitBytes: number;
  cloudUsagePct: number;
  theme: UserProfile['theme'];
  selectedTrack: SpecializationTrack;
  rank: UserRank;
  completedNodesCount: number;
  completedCasesCount: number;
  funnel: FunnelSummary;
}

interface SafeAreaInsetLike {
  top?: number;
  bottom?: number;
}

interface TelegramWebAppDiagLike {
  initData?: string;
  platform?: string;
  version?: string;
  colorScheme?: string;
  viewportHeight?: number;
  viewportStableHeight?: number;
  safeAreaInset?: SafeAreaInsetLike;
  contentSafeAreaInset?: SafeAreaInsetLike;
  BackButton?: {
    show?: () => void;
    hide?: () => void;
    onClick?: (cb: () => void) => void;
  };
  CloudStorage?: {
    getItem?: (...args: unknown[]) => void;
    setItem?: (...args: unknown[]) => void;
  };
}

function getUtf8ByteLength(str: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(str).length;
  }
  return unescape(encodeURIComponent(str)).length;
}

function toNonNegInt(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return 0;
  }
  return Math.round(value);
}

function getTelegramWebApp(): TelegramWebAppDiagLike | undefined {
  if (typeof window === 'undefined') {
    return undefined;
  }
  try {
    return (window as unknown as { Telegram?: { WebApp?: TelegramWebAppDiagLike } }).Telegram?.WebApp;
  } catch {
    return undefined;
  }
}

export function collectTmaDiagnostics(user: UserProfile): TmaDiagnosticsSnapshot {
  const tg = getTelegramWebApp();
  const hasPlatform =
    typeof tg?.platform === 'string' &&
    tg.platform.trim().length > 0 &&
    tg.platform.trim().toLowerCase() !== 'unknown';
  const hasInitData = typeof tg?.initData === 'string' && tg.initData.trim().length > 0;
  const isTelegramWebApp = Boolean(tg && (hasInitData || hasPlatform));

  const platform =
    isTelegramWebApp && typeof tg?.platform === 'string' && tg.platform.trim().length > 0
      ? tg.platform.trim()
      : 'web';

  const tmaVersion =
    isTelegramWebApp && typeof tg?.version === 'string' && tg.version.trim().length > 0
      ? tg.version.trim()
      : 'browser';

  const colorScheme =
    typeof tg?.colorScheme === 'string' && tg.colorScheme.trim().length > 0
      ? tg.colorScheme.trim()
      : 'dark';

  const viewportWidth =
    typeof window !== 'undefined' && typeof window.innerWidth === 'number' && Number.isFinite(window.innerWidth)
      ? Math.max(0, Math.round(window.innerWidth))
      : 0;

  const windowHeight =
    typeof window !== 'undefined' && typeof window.innerHeight === 'number' && Number.isFinite(window.innerHeight)
      ? Math.max(0, Math.round(window.innerHeight))
      : 0;

  const viewportHeight =
    typeof tg?.viewportHeight === 'number' && Number.isFinite(tg.viewportHeight)
      ? Math.max(0, Math.round(tg.viewportHeight))
      : windowHeight;

  const viewportStableHeight =
    typeof tg?.viewportStableHeight === 'number' && Number.isFinite(tg.viewportStableHeight)
      ? Math.max(0, Math.round(tg.viewportStableHeight))
      : null;

  const safeAreaTop =
    toNonNegInt(tg?.safeAreaInset?.top) || toNonNegInt(tg?.contentSafeAreaInset?.top);
  const safeAreaBottom =
    toNonNegInt(tg?.safeAreaInset?.bottom) || toNonNegInt(tg?.contentSafeAreaInset?.bottom);

  const hasBackButton = Boolean(
    tg?.BackButton &&
      (typeof tg.BackButton.show === 'function' || typeof tg.BackButton.onClick === 'function')
  );

  const hasCloudStorage =
    isCloudStorageAvailable() ||
    Boolean(
      tg?.CloudStorage &&
        typeof tg.CloudStorage.getItem === 'function' &&
        typeof tg.CloudStorage.setItem === 'function'
    );

  let cloudPayloadBytes = 0;
  try {
    const compacted = compactCloudPayload(JSON.stringify({ user }));
    cloudPayloadBytes = getUtf8ByteLength(compacted);
  } catch {
    cloudPayloadBytes = 0;
  }

  const cloudUsagePct = Math.min(
    100,
    Math.round((cloudPayloadBytes / CLOUD_STORAGE_LIMIT_BYTES) * 100)
  );

  return {
    isTelegramWebApp,
    platform,
    tmaVersion,
    colorScheme,
    viewportWidth,
    viewportHeight,
    viewportStableHeight,
    safeAreaTop,
    safeAreaBottom,
    hasBackButton,
    hasCloudStorage,
    cloudPayloadBytes,
    cloudLimitBytes: CLOUD_STORAGE_LIMIT_BYTES,
    cloudUsagePct,
    theme: user.theme,
    selectedTrack: normalizeTrack(user.selectedTrack),
    rank: user.rank,
    completedNodesCount: Array.isArray(user.completedNodes) ? user.completedNodes.length : 0,
    completedCasesCount: Array.isArray(user.completedCases) ? user.completedCases.length : 0,
    funnel: getFunnelSummary()
  };
}

export function formatAnonymousFieldReport(snapshot: TmaDiagnosticsSnapshot): string {
  const generatedAt = `${new Date().toISOString().slice(0, 13)}:00:00Z`;
  const report = {
    schema: 'cyberzero_field_report_v1',
    generatedAt,
    environment: {
      isTelegramWebApp: snapshot.isTelegramWebApp,
      platform: snapshot.platform,
      tmaVersion: snapshot.tmaVersion,
      colorScheme: snapshot.colorScheme,
      viewport: {
        width: snapshot.viewportWidth,
        height: snapshot.viewportHeight,
        stableHeight: snapshot.viewportStableHeight
      },
      safeArea: {
        top: snapshot.safeAreaTop,
        bottom: snapshot.safeAreaBottom
      },
      capabilities: {
        backButton: snapshot.hasBackButton,
        cloudStorage: snapshot.hasCloudStorage
      }
    },
    storage: {
      cloudPayloadBytes: snapshot.cloudPayloadBytes,
      cloudLimitBytes: snapshot.cloudLimitBytes,
      cloudUsagePct: snapshot.cloudUsagePct
    },
    progress: {
      theme: snapshot.theme,
      selectedTrack: snapshot.selectedTrack,
      rank: snapshot.rank,
      completedNodesCount: snapshot.completedNodesCount,
      completedCasesCount: snapshot.completedCasesCount
    },
    funnel: {
      counts: { ...snapshot.funnel.counts },
      uniqueNodesStarted: snapshot.funnel.uniqueNodesStarted,
      uniqueNodesCompleted: snapshot.funnel.uniqueNodesCompleted,
      incidentApproved: snapshot.funnel.incidentApproved,
      incidentRejected: snapshot.funnel.incidentRejected,
      totalEventsRecorded: snapshot.funnel.totalEventsRecorded,
      firstTouchRef: snapshot.funnel.firstTouchRef,
      lastTouchRef: snapshot.funnel.lastTouchRef
    }
  };

  return JSON.stringify(report, null, 2);
}
