export const TELEMETRY_STORAGE_KEY = 'cyberzero_funnel_telemetry_v1';
export const MAX_TELEMETRY_EVENTS = 100;
const MAX_UNIQUE_NODES = 200;
const MAX_REF_BUCKETS = 25;
const REF_TOKEN_RE = /^[a-zA-Z0-9_-]{1,64}$/;

export type TelemetryTrack = 'core' | 'blue' | 'red' | 'purple';
export type FunnelEventName =
  | 'app_open'
  | 'lesson_start'
  | 'lesson_complete'
  | 'incident_submit'
  | 'blitz_finish';

export type FunnelEventStatus = 'approved' | 'rejected' | 'passed' | 'failed' | 'timeout';
export type FunnelEventMode = 'assembly' | 'sprint' | 'lesson' | 'exam' | 'boss';

export interface FunnelEventProps {
  track?: TelemetryTrack;
  sectorId?: number;
  moduleNumber?: number;
  nodeId?: string;
  caseId?: string;
  isCommunity?: boolean;
  status?: FunnelEventStatus;
  scorePct?: number;
  mode?: FunnelEventMode;
  durationSec?: number;
  ref?: string;
}

export interface CampaignDeepLink {
  casePayload: string | null;
  ref: string | null;
}

export interface FunnelEventRecord {
  event: FunnelEventName;
  ts: number;
  sessionId: string;
  props: FunnelEventProps;
}

export interface FunnelSummary {
  counts: Record<FunnelEventName, number>;
  uniqueNodesStarted: number;
  uniqueNodesCompleted: number;
  incidentApproved: number;
  incidentRejected: number;
  totalEventsRecorded: number;
  bufferLength: number;
  firstEventAt: number | null;
  lastEventAt: number | null;
  firstTouchRef: string | null;
  lastTouchRef: string | null;
  refCounts: Record<string, number>;
}

interface StoredTelemetryState {
  version: 1;
  counts: Record<FunnelEventName, number>;
  uniqueNodesStarted: string[];
  uniqueNodesCompleted: string[];
  incidentApproved: number;
  incidentRejected: number;
  totalEventsRecorded: number;
  firstEventAt: number | null;
  lastEventAt: number | null;
  firstTouchRef: string | null;
  lastTouchRef: string | null;
  refCounts: Record<string, number>;
  events: FunnelEventRecord[];
}

const VALID_TRACKS: ReadonlySet<string> = new Set(['core', 'blue', 'red', 'purple']);
const VALID_EVENTS: ReadonlySet<string> = new Set([
  'app_open',
  'lesson_start',
  'lesson_complete',
  'incident_submit',
  'blitz_finish'
]);
const VALID_STATUSES: ReadonlySet<string> = new Set([
  'approved',
  'rejected',
  'passed',
  'failed',
  'timeout'
]);
const VALID_MODES: ReadonlySet<string> = new Set([
  'assembly',
  'sprint',
  'lesson',
  'exam',
  'boss'
]);

const createSessionId = (): string => {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `ses_${ts}_${rand}`;
};

const SESSION_ID = createSessionId();
let appOpenTracked = false;

const createEmptyCounts = (): Record<FunnelEventName, number> => ({
  app_open: 0,
  lesson_start: 0,
  lesson_complete: 0,
  incident_submit: 0,
  blitz_finish: 0
});

const createEmptyState = (): StoredTelemetryState => ({
  version: 1,
  counts: createEmptyCounts(),
  uniqueNodesStarted: [],
  uniqueNodesCompleted: [],
  incidentApproved: 0,
  incidentRejected: 0,
  totalEventsRecorded: 0,
  firstEventAt: null,
  lastEventAt: null,
  firstTouchRef: null,
  lastTouchRef: null,
  refCounts: {},
  events: []
});

export function sanitizeRefToken(raw?: string | null): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || !REF_TOKEN_RE.test(trimmed)) return null;
  return trimmed.toLowerCase();
}

function splitStartPayload(rawPayload: string | null): CampaignDeepLink {
  if (!rawPayload) return { casePayload: null, ref: null };
  const trimmed = rawPayload.trim();
  if (!trimmed) return { casePayload: null, ref: null };

  // Pattern 1: pure campaign ref -> "ref_reels_stuxnet"
  if (trimmed.startsWith('ref_')) {
    return {
      casePayload: null,
      ref: sanitizeRefToken(trimmed.slice(4))
    };
  }

  // Pattern 2: combined deep-link -> "<case_id>__ref_<source>"
  const refMarkerIdx = trimmed.indexOf('__ref_');
  if (refMarkerIdx > 0) {
    const casePart = trimmed.slice(0, refMarkerIdx).trim();
    const refPart = trimmed.slice(refMarkerIdx + 6).trim();
    return {
      casePayload: casePart || null,
      ref: sanitizeRefToken(refPart)
    };
  }

  return { casePayload: trimmed, ref: null };
}

function readQueryParam(queryLike: string, key: string): string | null {
  if (!queryLike) return null;
  const normalized = queryLike.replace(/^[?#]/, '');
  if (!normalized) return null;
  const re = new RegExp(`(?:^|&)${key}=([^&]*)`);
  const match = normalized.match(re);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return null;
  }
}

export function parseCampaignDeepLink(input?: {
  search?: string;
  hash?: string;
  tgStartParam?: string | null;
}): CampaignDeepLink {
  const search = input?.search ?? (typeof window !== 'undefined' ? window.location.search : '');
  const hash = input?.hash ?? (typeof window !== 'undefined' ? window.location.hash : '');
  let tgStartParam = input?.tgStartParam ?? null;

  if (tgStartParam === null && typeof window !== 'undefined') {
    try {
      const tg = (window as unknown as {
        Telegram?: { WebApp?: { initDataUnsafe?: { start_param?: string } } };
      }).Telegram?.WebApp;
      tgStartParam = tg?.initDataUnsafe?.start_param ?? null;
    } catch {
      tgStartParam = null;
    }
  }

  const explicitRef =
    sanitizeRefToken(readQueryParam(search, 'ref')) ||
    sanitizeRefToken(readQueryParam(search, 'utm_source')) ||
    sanitizeRefToken(readQueryParam(hash, 'ref')) ||
    sanitizeRefToken(readQueryParam(hash, 'utm_source'));

  let rawTarget: string | null =
    readQueryParam(search, 'case') ||
    readQueryParam(search, 'startapp') ||
    readQueryParam(search, 'tgWebAppStartParam') ||
    readQueryParam(hash, 'case') ||
    readQueryParam(hash, 'startapp') ||
    readQueryParam(hash, 'tgWebAppStartParam');

  if (!rawTarget && hash) {
    const cleanHash = hash.startsWith('#') ? hash.slice(1) : hash;
    if (
      cleanHash.startsWith('case_') ||
      cleanHash.startsWith('c_') ||
      cleanHash.startsWith('dossier_') ||
      cleanHash.startsWith('ref_')
    ) {
      rawTarget = cleanHash;
    }
  }

  if (!rawTarget && tgStartParam) {
    rawTarget = tgStartParam;
  }

  const parsedTarget = splitStartPayload(rawTarget);
  return {
    casePayload: parsedTarget.casePayload,
    ref: explicitRef ?? parsedTarget.ref
  };
}

const sanitizeEventProps = (raw?: FunnelEventProps): FunnelEventProps => {
  if (!raw || typeof raw !== 'object') {
    return {};
  }

  const clean: FunnelEventProps = {};

  if (typeof raw.track === 'string' && VALID_TRACKS.has(raw.track)) {
    clean.track = raw.track as TelemetryTrack;
  }

  if (typeof raw.sectorId === 'number' && Number.isFinite(raw.sectorId)) {
    clean.sectorId = Math.trunc(raw.sectorId);
  }

  if (typeof raw.moduleNumber === 'number' && Number.isFinite(raw.moduleNumber)) {
    clean.moduleNumber = Math.trunc(raw.moduleNumber);
  }

  if (typeof raw.nodeId === 'string') {
    const trimmed = raw.nodeId.trim();
    if (trimmed.length > 0) {
      clean.nodeId = trimmed.slice(0, 120);
    }
  }

  if (typeof raw.isCommunity === 'boolean') {
    clean.isCommunity = raw.isCommunity;
  }

  if (raw.isCommunity === true) {
    clean.caseId = 'community_case';
  } else if (typeof raw.caseId === 'string') {
    const trimmed = raw.caseId.trim();
    if (trimmed.length > 0) {
      clean.caseId = trimmed.slice(0, 120);
    }
  }

  if (typeof raw.status === 'string' && VALID_STATUSES.has(raw.status)) {
    clean.status = raw.status as FunnelEventStatus;
  }

  if (typeof raw.scorePct === 'number' && Number.isFinite(raw.scorePct)) {
    clean.scorePct = Math.max(0, Math.min(100, Math.round(raw.scorePct)));
  }

  if (typeof raw.mode === 'string' && VALID_MODES.has(raw.mode)) {
    clean.mode = raw.mode as FunnelEventMode;
  }

  if (typeof raw.durationSec === 'number' && Number.isFinite(raw.durationSec)) {
    clean.durationSec = Math.max(0, Math.round(raw.durationSec));
  }

  const cleanRef = sanitizeRefToken(raw.ref);
  if (cleanRef) {
    clean.ref = cleanRef;
  }

  return clean;
};

const normalizeStoredState = (parsed: unknown): StoredTelemetryState => {
  const empty = createEmptyState();
  if (!parsed || typeof parsed !== 'object') {
    return empty;
  }

  const obj = parsed as Partial<StoredTelemetryState>;
  const counts = createEmptyCounts();
  if (obj.counts && typeof obj.counts === 'object') {
    for (const key of VALID_EVENTS) {
      const eventKey = key as FunnelEventName;
      const val = obj.counts[eventKey];
      if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
        counts[eventKey] = Math.trunc(val);
      }
    }
  }

  const sanitizeNodeArray = (arr: unknown): string[] => {
    if (!Array.isArray(arr)) return [];
    const seen = new Set<string>();
    const result: string[] = [];
    for (const item of arr) {
      if (typeof item === 'string' && item.trim().length > 0 && !seen.has(item)) {
        seen.add(item);
        result.push(item);
        if (result.length >= MAX_UNIQUE_NODES) break;
      }
    }
    return result;
  };

  const events: FunnelEventRecord[] = Array.isArray(obj.events)
    ? obj.events
        .filter(
          (item): item is FunnelEventRecord =>
            Boolean(item) &&
            typeof item === 'object' &&
            typeof item.event === 'string' &&
            VALID_EVENTS.has(item.event) &&
            typeof item.ts === 'number' &&
            Number.isFinite(item.ts) &&
            typeof item.sessionId === 'string'
        )
        .map((item) => ({
          event: item.event,
          ts: item.ts,
          sessionId: item.sessionId,
          props: sanitizeEventProps(item.props)
        }))
        .slice(-MAX_TELEMETRY_EVENTS)
    : [];

  const refCounts: Record<string, number> = {};
  if (obj.refCounts && typeof obj.refCounts === 'object') {
    for (const [rawKey, rawVal] of Object.entries(obj.refCounts)) {
      const cleanKey = sanitizeRefToken(rawKey);
      if (
        cleanKey &&
        typeof rawVal === 'number' &&
        Number.isFinite(rawVal) &&
        rawVal > 0 &&
        Object.keys(refCounts).length < MAX_REF_BUCKETS
      ) {
        refCounts[cleanKey] = Math.trunc(rawVal);
      }
    }
  }

  return {
    version: 1,
    counts,
    uniqueNodesStarted: sanitizeNodeArray(obj.uniqueNodesStarted),
    uniqueNodesCompleted: sanitizeNodeArray(obj.uniqueNodesCompleted),
    incidentApproved:
      typeof obj.incidentApproved === 'number' && Number.isFinite(obj.incidentApproved)
        ? Math.max(0, Math.trunc(obj.incidentApproved))
        : 0,
    incidentRejected:
      typeof obj.incidentRejected === 'number' && Number.isFinite(obj.incidentRejected)
        ? Math.max(0, Math.trunc(obj.incidentRejected))
        : 0,
    totalEventsRecorded:
      typeof obj.totalEventsRecorded === 'number' && Number.isFinite(obj.totalEventsRecorded)
        ? Math.max(0, Math.trunc(obj.totalEventsRecorded))
        : 0,
    firstEventAt:
      typeof obj.firstEventAt === 'number' && Number.isFinite(obj.firstEventAt)
        ? obj.firstEventAt
        : null,
    lastEventAt:
      typeof obj.lastEventAt === 'number' && Number.isFinite(obj.lastEventAt)
        ? obj.lastEventAt
        : null,
    firstTouchRef: sanitizeRefToken(obj.firstTouchRef),
    lastTouchRef: sanitizeRefToken(obj.lastTouchRef),
    refCounts,
    events
  };
};

const readTelemetryState = (): StoredTelemetryState => {
  try {
    if (typeof localStorage === 'undefined') {
      return createEmptyState();
    }
    const raw = localStorage.getItem(TELEMETRY_STORAGE_KEY);
    if (!raw) {
      return createEmptyState();
    }
    return normalizeStoredState(JSON.parse(raw));
  } catch {
    return createEmptyState();
  }
};

const writeTelemetryState = (state: StoredTelemetryState): void => {
  try {
    if (typeof localStorage === 'undefined') {
      return;
    }
    localStorage.setItem(TELEMETRY_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Telemetry persistence must never interrupt user flows
  }
};

const dispatchRemoteTelemetry = (record: FunnelEventRecord): void => {
  try {
    const endpoint = import.meta.env?.VITE_TELEMETRY_ENDPOINT;
    if (typeof endpoint !== 'string' || endpoint.trim().length === 0) {
      return;
    }

    const body = JSON.stringify(record);
    const targetUrl = endpoint.trim();

    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' });
      const sent = navigator.sendBeacon(targetUrl, blob);
      if (sent) {
        return;
      }
    }

    if (typeof fetch === 'function') {
      void fetch(targetUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: true
      }).catch(() => {});
    }
  } catch {
    // Silent fail on remote telemetry errors
  }
};

export function trackEvent(
  event: FunnelEventName,
  props?: FunnelEventProps
): FunnelEventRecord | null {
  if (typeof event !== 'string' || !VALID_EVENTS.has(event)) {
    return null;
  }

  const now = Date.now();
  const sanitizedProps = sanitizeEventProps(props);
  const record: FunnelEventRecord = {
    event,
    ts: now,
    sessionId: SESSION_ID,
    props: sanitizedProps
  };

  const state = readTelemetryState();
  state.counts[event] = (state.counts[event] ?? 0) + 1;
  state.totalEventsRecorded += 1;
  state.firstEventAt = state.firstEventAt ?? now;
  state.lastEventAt = now;

  if (
    event === 'lesson_start' &&
    sanitizedProps.nodeId &&
    !state.uniqueNodesStarted.includes(sanitizedProps.nodeId) &&
    state.uniqueNodesStarted.length < MAX_UNIQUE_NODES
  ) {
    state.uniqueNodesStarted.push(sanitizedProps.nodeId);
  }

  if (
    event === 'lesson_complete' &&
    sanitizedProps.nodeId &&
    !state.uniqueNodesCompleted.includes(sanitizedProps.nodeId) &&
    state.uniqueNodesCompleted.length < MAX_UNIQUE_NODES
  ) {
    state.uniqueNodesCompleted.push(sanitizedProps.nodeId);
  }

  if (event === 'incident_submit') {
    if (sanitizedProps.status === 'approved') {
      state.incidentApproved += 1;
    } else if (sanitizedProps.status === 'rejected') {
      state.incidentRejected += 1;
    }
  }

  if (sanitizedProps.ref) {
    state.firstTouchRef = state.firstTouchRef ?? sanitizedProps.ref;
    state.lastTouchRef = sanitizedProps.ref;
    if (event === 'app_open') {
      if (
        sanitizedProps.ref in state.refCounts ||
        Object.keys(state.refCounts).length < MAX_REF_BUCKETS
      ) {
        state.refCounts[sanitizedProps.ref] = (state.refCounts[sanitizedProps.ref] ?? 0) + 1;
      }
    }
  }

  state.events.push(record);
  if (state.events.length > MAX_TELEMETRY_EVENTS) {
    state.events = state.events.slice(-MAX_TELEMETRY_EVENTS);
  }

  writeTelemetryState(state);
  dispatchRemoteTelemetry(record);

  return record;
}

export function trackAppOpenOnce(props?: FunnelEventProps): FunnelEventRecord | null {
  if (appOpenTracked) {
    return null;
  }
  appOpenTracked = true;
  return trackEvent('app_open', props);
}

export function getTelemetryEvents(): FunnelEventRecord[] {
  return readTelemetryState().events.slice();
}

export function getFunnelSummary(): FunnelSummary {
  const state = readTelemetryState();
  return {
    counts: { ...state.counts },
    uniqueNodesStarted: state.uniqueNodesStarted.length,
    uniqueNodesCompleted: state.uniqueNodesCompleted.length,
    incidentApproved: state.incidentApproved,
    incidentRejected: state.incidentRejected,
    totalEventsRecorded: state.totalEventsRecorded,
    bufferLength: state.events.length,
    firstEventAt: state.firstEventAt,
    lastEventAt: state.lastEventAt,
    firstTouchRef: state.firstTouchRef,
    lastTouchRef: state.lastTouchRef,
    refCounts: { ...state.refCounts }
  };
}

export function resetTelemetry(): void {
  appOpenTracked = false;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(TELEMETRY_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors on reset
  }
}
