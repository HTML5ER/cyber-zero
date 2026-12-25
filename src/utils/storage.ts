import type { IncidentReport, SkillStat, SpecializationTrack, UserProfile } from '../types';
import { computeUserRank } from '../data/rankRegistry';
import { CURRICULUM_MODULES_LIST } from '../data/curriculumRegistry';

export const VALID_TRACKS: readonly SpecializationTrack[] = ['core', 'blue', 'red', 'purple'];

export function normalizeTrack(raw: unknown): SpecializationTrack {
  return typeof raw === 'string' && (VALID_TRACKS as readonly string[]).includes(raw)
    ? (raw as SpecializationTrack)
    : 'core';
}

const CLOUD_MAX_BYTES = 3900;

function getUtf8ByteLength(str: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(str).length;
  }
  return unescape(encodeURIComponent(str)).length;
}

/**
 * Losslessly collapses lesson IDs of fully completed modules (where both moduleId and all
 * lessonIds are present) into a compact numeric `cm` list for Telegram CloudStorage.
 */
function collapseCompletedNodes(completedNodes: string[]): { nodes: string[]; cm: number[] } {
  const nodeSet = new Set(completedNodes);
  const cm: number[] = [];
  const lessonsToDrop = new Set<string>();

  for (const mod of CURRICULUM_MODULES_LIST) {
    if (
      mod.lessons.length > 0 &&
      nodeSet.has(mod.moduleId) &&
      mod.lessons.every((l) => nodeSet.has(l.lessonId))
    ) {
      cm.push(mod.moduleNumber);
      for (const l of mod.lessons) {
        lessonsToDrop.add(l.lessonId);
      }
    }
  }

  if (cm.length === 0) {
    return { nodes: completedNodes, cm: [] };
  }

  return {
    nodes: completedNodes.filter((id) => !lessonsToDrop.has(id)),
    cm
  };
}

/**
 * Restores lesson IDs collapsed into `cm` back into `completedNodes` on cloud hydration.
 */
export function expandCloudUser(rawUser: UserProfile & { cm?: number[] }): UserProfile {
  if (!Array.isArray(rawUser.cm) || rawUser.cm.length === 0) {
    return rawUser;
  }

  const expandedNodes = new Set(rawUser.completedNodes || []);
  for (const modNum of rawUser.cm) {
    const mod = CURRICULUM_MODULES_LIST.find((m) => m.moduleNumber === modNum);
    if (mod) {
      expandedNodes.add(mod.moduleId);
      for (const l of mod.lessons) {
        expandedNodes.add(l.lessonId);
      }
    }
  }

  const cleaned: UserProfile & { cm?: number[] } = {
    ...rawUser,
    completedNodes: Array.from(expandedNodes)
  };
  delete cleaned.cm;
  return cleaned;
}

/**
 * Ensures a serialized payload fits within Telegram CloudStorage's 4096-byte limit
 * (using a 3900-byte safety budget) by losslessly collapsing completed module lessons first,
 * then trimming oldest savedReports / telemetry if needed.
 * Full data is always preserved in localStorage.
 */
export function compactCloudPayload(rawValue: string, maxBytes: number = CLOUD_MAX_BYTES): string {
  if (getUtf8ByteLength(rawValue) <= maxBytes) {
    return rawValue;
  }

  try {
    const parsed = JSON.parse(rawValue);
    const userObj: Record<string, unknown> | null =
      parsed && typeof parsed === 'object'
        ? (parsed.user && typeof parsed.user === 'object' ? parsed.user : parsed)
        : null;

    if (!userObj) return rawValue;

    const clonedUser: Record<string, unknown> = { ...userObj };
    const wrap = (u: Record<string, unknown>) =>
      parsed.user ? JSON.stringify({ ...parsed, user: u }) : JSON.stringify(u);

    // 0. Losslessly collapse lesson IDs of fully completed modules into `cm`
    if (Array.isArray(clonedUser.completedNodes)) {
      const { nodes, cm } = collapseCompletedNodes(clonedUser.completedNodes as string[]);
      if (cm.length > 0) {
        clonedUser.completedNodes = nodes;
        clonedUser.cm = cm;
      }
    }

    let candidate = wrap(clonedUser);
    if (getUtf8ByteLength(candidate) <= maxBytes) {
      return candidate;
    }

    // 1. Trim oldest savedReports (newest are prepended at index 0)
    if (Array.isArray(clonedUser.savedReports)) {
      const reports = [...clonedUser.savedReports];
      while (reports.length > 0 && getUtf8ByteLength(wrap({ ...clonedUser, savedReports: reports })) > maxBytes) {
        reports.pop();
      }
      clonedUser.savedReports = reports;
    }

    candidate = wrap(clonedUser);
    if (getUtf8ByteLength(candidate) <= maxBytes) {
      return candidate;
    }

    // 2. If still over budget, trim oldest skillTelemetry entries
    if (clonedUser.skillTelemetry && typeof clonedUser.skillTelemetry === 'object') {
      const entries = Object.entries(clonedUser.skillTelemetry as Record<string, SkillStat>)
        .sort((a, b) => (b[1]?.lastSeen || 0) - (a[1]?.lastSeen || 0));
      while (entries.length > 0 && getUtf8ByteLength(wrap({ ...clonedUser, skillTelemetry: Object.fromEntries(entries) })) > maxBytes) {
        entries.pop();
      }
      clonedUser.skillTelemetry = Object.fromEntries(entries);
      candidate = wrap(clonedUser);
    }

    return candidate;
  } catch {
    return rawValue;
  }
}

/**
 * CYBER//ZERO Hybrid Storage
 * Combines synchronous localStorage (for zero-latency UI)
 * with asynchronous Telegram.WebApp.CloudStorage (for cross-device synchronization).
 */

interface TelegramCloudStorage {
  getItem: (key: string, callback: (error: Error | null, value?: string) => void) => void;
  setItem: (key: string, value: string, callback?: (error: Error | null, stored?: boolean) => void) => void;
  getItems: (keys: string[], callback: (error: Error | null, values?: Record<string, string>) => void) => void;
  removeItem: (key: string, callback?: (error: Error | null, removed?: boolean) => void) => void;
}

interface TelegramWebApp {
  initData?: string;
  isVersionAtLeast?: (version: string) => boolean;
  CloudStorage?: TelegramCloudStorage;
}

/**
 * Safely checks if Telegram.WebApp.CloudStorage is available.
 * Avoids WebAppMethodUnsupported exceptions in regular browsers and JSDOM.
 */
export function isCloudStorageAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const tg = (window as unknown as { Telegram?: { WebApp?: TelegramWebApp } }).Telegram?.WebApp;
    return Boolean(
      tg &&
      tg.initData &&
      typeof tg.isVersionAtLeast === 'function' &&
      tg.isVersionAtLeast('6.9') &&
      tg.CloudStorage &&
      typeof tg.CloudStorage.getItem === 'function' &&
      typeof tg.CloudStorage.setItem === 'function'
    );
  } catch {
    return false;
  }
}

/**
 * Synchronous read from localStorage
 */
export function getStorageItem(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * Synchronous write to localStorage with optional asynchronous Telegram CloudStorage sync
 */
export function setStorageItem(key: string, value: string, syncToCloud: boolean = true): void {
  if (typeof window === 'undefined') return;

  // 1. Synchronous localStorage write (always full payload)
  try {
    localStorage.setItem(key, value);
  } catch (err) {
    console.warn('[CYBER//ZERO Storage] localStorage setItem failed:', err);
  }

  // 2. Asynchronous Telegram CloudStorage sync (if supported and enabled)
  if (syncToCloud && isCloudStorageAvailable()) {
    try {
      const cloudValue = compactCloudPayload(value);
      if (getUtf8ByteLength(cloudValue) > CLOUD_MAX_BYTES) {
        console.warn('[CYBER//ZERO Storage] CloudStorage payload exceeds 3900 bytes after compaction; skipping cloud sync.');
        return;
      }
      const tg = (window as unknown as { Telegram?: { WebApp?: TelegramWebApp } }).Telegram?.WebApp;
      tg?.CloudStorage?.setItem(key, cloudValue, (error) => {
        if (error) {
          console.warn('[CYBER//ZERO Storage] CloudStorage setItem error:', error);
        }
      });
    } catch (err) {
      console.warn('[CYBER//ZERO Storage] CloudStorage call failed:', err);
    }
  }
}

/**
 * Synchronous remove from localStorage with asynchronous CloudStorage remove
 */
export function removeStorageItem(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(key);
  } catch {}

  if (isCloudStorageAvailable()) {
    try {
      const tg = (window as unknown as { Telegram?: { WebApp?: TelegramWebApp } }).Telegram?.WebApp;
      tg?.CloudStorage?.removeItem(key);
    } catch {}
  }
}

/**
 * Async fetch of an item from Telegram CloudStorage
 */
export function getCloudItem(key: string): Promise<string | null> {
  return new Promise((resolve) => {
    if (!isCloudStorageAvailable()) {
      resolve(null);
      return;
    }

    try {
      const tg = (window as unknown as { Telegram?: { WebApp?: TelegramWebApp } }).Telegram?.WebApp;
      tg?.CloudStorage?.getItem(key, (error, value) => {
        if (error || typeof value !== 'string') {
          resolve(null);
        } else {
          resolve(value);
        }
      });
    } catch {
      resolve(null);
    }
  });
}

function mergeSavedReports(
  localReports: IncidentReport[] = [],
  cloudReports: IncidentReport[] = []
): IncidentReport[] {
  const byKey = new Map<string, IncidentReport>();
  const addReport = (r: IncidentReport) => {
    if (!r || typeof r !== 'object') return;
    const key = r.caseId || r.id;
    if (!key) return;
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, r);
      return;
    }
    const existingTime = Date.parse(existing.createdAt || '') || 0;
    const incomingTime = Date.parse(r.createdAt || '') || 0;
    if (incomingTime > existingTime) {
      byKey.set(key, r);
    }
  };

  for (const r of cloudReports) addReport(r);
  for (const r of localReports) addReport(r);

  return Array.from(byKey.values()).sort((a, b) => {
    const ta = Date.parse(a.createdAt || '') || 0;
    const tb = Date.parse(b.createdAt || '') || 0;
    return tb - ta;
  });
}

function mergeSkillTelemetry(
  localTelemetry: Record<string, SkillStat> = {},
  cloudTelemetry: Record<string, SkillStat> = {}
): Record<string, SkillStat> {
  const merged: Record<string, SkillStat> = {};
  const keys = new Set([...Object.keys(localTelemetry), ...Object.keys(cloudTelemetry)]);
  for (const key of keys) {
    const a = localTelemetry[key];
    const b = cloudTelemetry[key];
    if (a && !b) {
      merged[key] = a;
    } else if (!a && b) {
      merged[key] = b;
    } else if (a && b) {
      merged[key] = {
        errors: Math.max(a.errors || 0, b.errors || 0),
        streak: Math.max(a.streak || 0, b.streak || 0),
        lastSeen: Math.max(a.lastSeen || 0, b.lastSeen || 0),
        weight: (a.lastSeen || 0) >= (b.lastSeen || 0) ? a.weight : b.weight
      };
    }
  }
  return merged;
}

/**
 * Merges two UserProfile objects (e.g., current in-memory state and CloudStorage state)
 * without losing in-flight progress.
 */
export function mergeUserProfiles(localUser: UserProfile, cloudUser: UserProfile): UserProfile {
  const mergedNodes = Array.from(new Set([...(localUser.completedNodes || []), ...(cloudUser.completedNodes || [])]));
  const mergedXp = Math.max(localUser.xp || 0, cloudUser.xp || 0);
  const mergedCases = Array.from(new Set([...(localUser.completedCases || []), ...(cloudUser.completedCases || [])]));
  const mergedBadges = Array.from(new Set([...(localUser.unlockedBadges || []), ...(cloudUser.unlockedBadges || [])]));
  const mergedBlitz = Math.max(localUser.solvedBlitzCount || 0, cloudUser.solvedBlitzCount || 0);
  const mergedClaimedRewards = Array.from(new Set([...(localUser.claimedRewards || []), ...(cloudUser.claimedRewards || [])]));
  const mergedStreak = Math.max(localUser.streak || 0, cloudUser.streak || 0);
  const localDate = localUser.lastActiveDate || '';
  const cloudDate = cloudUser.lastActiveDate || '';
  const mergedLastActiveDate = localDate >= cloudDate ? localDate : cloudDate;
  const mergedReports = mergeSavedReports(localUser.savedReports || [], cloudUser.savedReports || []);
  const mergedTelemetry = mergeSkillTelemetry(localUser.skillTelemetry || {}, cloudUser.skillTelemetry || {});

  const localAffinity = localUser.affinityStats || { redScore: 0, blueScore: 0, redAttempts: 0, blueAttempts: 0 };
  const cloudAffinity = cloudUser.affinityStats || { redScore: 0, blueScore: 0, redAttempts: 0, blueAttempts: 0 };
  const mergedAffinity = {
    redScore: Math.max(localAffinity.redScore || 0, cloudAffinity.redScore || 0),
    blueScore: Math.max(localAffinity.blueScore || 0, cloudAffinity.blueScore || 0),
    redAttempts: Math.max(localAffinity.redAttempts || 0, cloudAffinity.redAttempts || 0),
    blueAttempts: Math.max(localAffinity.blueAttempts || 0, cloudAffinity.blueAttempts || 0)
  };

  const localTrack = normalizeTrack(localUser.selectedTrack);
  const cloudTrack = normalizeTrack(cloudUser.selectedTrack);
  const mergedTrack: SpecializationTrack = localTrack !== 'core' ? localTrack : cloudTrack;

  const mergedUser: UserProfile = {
    ...localUser,
    selectedTrack: mergedTrack,
    completedNodes: mergedNodes,
    xp: mergedXp,
    completedCases: mergedCases,
    unlockedBadges: mergedBadges,
    solvedBlitzCount: mergedBlitz,
    claimedRewards: mergedClaimedRewards,
    streak: mergedStreak,
    lastActiveDate: mergedLastActiveDate,
    savedReports: mergedReports,
    skillTelemetry: mergedTelemetry,
    affinityStats: mergedAffinity,
    rank: computeUserRank({
      ...localUser,
      completedNodes: mergedNodes,
      xp: mergedXp,
      completedCases: mergedCases,
      savedReports: mergedReports,
      solvedBlitzCount: mergedBlitz,
      streak: mergedStreak
    }).id
  };
  delete (mergedUser as unknown as { tamperDetected?: boolean }).tamperDetected;
  return mergedUser;
}

/**
 * Fetches and parses the UserProfile stored in Telegram CloudStorage, if any.
 */
export async function fetchCloudUser(storageKey: string): Promise<UserProfile | null> {
  if (!isCloudStorageAvailable()) return null;
  try {
    const rawCloud = await getCloudItem(storageKey);
    if (!rawCloud) return null;
    const parsedCloud = JSON.parse(rawCloud);
    const cloudUser: (UserProfile & { cm?: number[] }) | undefined =
      parsedCloud?.user || (typeof parsedCloud?.xp === 'number' ? parsedCloud : undefined);
    return cloudUser ? expandCloudUser(cloudUser) : null;
  } catch (err) {
    console.warn('[CYBER//ZERO Storage] fetchCloudUser error:', err);
    return null;
  }
}

/**
 * Synchronizes user progress between localStorage and Telegram CloudStorage.
 * Merges completedNodes via Set union and XP via Math.max.
 */
export async function syncUserProgressWithCloud(
  storageKey: string,
  localUser: UserProfile
): Promise<UserProfile | null> {
  if (!isCloudStorageAvailable()) return null;

  try {
    const cloudUser = await fetchCloudUser(storageKey);
    if (!cloudUser) return null;

    const mergedUser = mergeUserProfiles(localUser, cloudUser);

    const hasNewProgress =
      mergedUser.completedNodes.length > (localUser.completedNodes?.length || 0) ||
      mergedUser.xp > (localUser.xp || 0) ||
      mergedUser.completedCases.length > (localUser.completedCases?.length || 0) ||
      mergedUser.unlockedBadges.length > (localUser.unlockedBadges?.length || 0) ||
      mergedUser.solvedBlitzCount > (localUser.solvedBlitzCount || 0) ||
      mergedUser.streak > (localUser.streak || 0) ||
      mergedUser.lastActiveDate > (localUser.lastActiveDate || '') ||
      mergedUser.savedReports.length > (localUser.savedReports?.length || 0) ||
      Object.keys(mergedUser.skillTelemetry || {}).length > Object.keys(localUser.skillTelemetry || {}).length ||
      mergedUser.claimedRewards.length > (localUser.claimedRewards?.length || 0) ||
      (mergedUser.affinityStats?.redScore || 0) > (localUser.affinityStats?.redScore || 0) ||
      (mergedUser.affinityStats?.blueScore || 0) > (localUser.affinityStats?.blueScore || 0) ||
      (mergedUser.affinityStats?.redAttempts || 0) > (localUser.affinityStats?.redAttempts || 0) ||
      (mergedUser.affinityStats?.blueAttempts || 0) > (localUser.affinityStats?.blueAttempts || 0) ||
      normalizeTrack(mergedUser.selectedTrack) !== normalizeTrack(localUser.selectedTrack);

    if (!hasNewProgress) {
      return null;
    }

    // Write back to storage
    setStorageItem(storageKey, JSON.stringify({ user: mergedUser }));

    return mergedUser;
  } catch (err) {
    console.warn('[CYBER//ZERO Storage] syncUserProgressWithCloud error:', err);
    return null;
  }
}
