import type { UserProfile } from '../types';
import { computeUserRank } from '../data/rankRegistry';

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
 * Synchronous write to localStorage with asynchronous Telegram CloudStorage sync
 */
export function setStorageItem(key: string, value: string): void {
  if (typeof window === 'undefined') return;

  // 1. Synchronous localStorage write
  try {
    localStorage.setItem(key, value);
  } catch (err) {
    console.warn('[CYBER//ZERO Storage] localStorage setItem failed:', err);
  }

  // 2. Asynchronous Telegram CloudStorage sync (if supported)
  if (isCloudStorageAvailable()) {
    try {
      const tg = (window as unknown as { Telegram?: { WebApp?: TelegramWebApp } }).Telegram?.WebApp;
      tg?.CloudStorage?.setItem(key, value, (error) => {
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
    const rawCloud = await getCloudItem(storageKey);
    if (!rawCloud) return null;

    const parsedCloud = JSON.parse(rawCloud);
    const cloudUser: UserProfile | undefined = parsedCloud?.user || (typeof parsedCloud?.xp === 'number' ? parsedCloud : undefined);

    if (!cloudUser) return null;

    // Merge strategy:
    // completedNodes -> Set union
    const mergedNodes = Array.from(new Set([...(localUser.completedNodes || []), ...(cloudUser.completedNodes || [])]));
    // XP -> Math.max
    const mergedXp = Math.max(localUser.xp || 0, cloudUser.xp || 0);
    // completedCases -> Set union
    const mergedCases = Array.from(new Set([...(localUser.completedCases || []), ...(cloudUser.completedCases || [])]));
    // unlockedBadges -> Set union
    const mergedBadges = Array.from(new Set([...(localUser.unlockedBadges || []), ...(cloudUser.unlockedBadges || [])]));
    // solvedBlitzCount -> Math.max
    const mergedBlitz = Math.max(localUser.solvedBlitzCount || 0, cloudUser.solvedBlitzCount || 0);
    // claimedRewards -> Set union
    const mergedClaimedRewards = Array.from(new Set([...(localUser.claimedRewards || []), ...(cloudUser.claimedRewards || [])]));
    // affinityStats -> metric max
    const localAffinity = localUser.affinityStats || { redScore: 0, blueScore: 0, redAttempts: 0, blueAttempts: 0 };
    const cloudAffinity = cloudUser?.affinityStats || { redScore: 0, blueScore: 0, redAttempts: 0, blueAttempts: 0 };
    const mergedAffinity = {
      redScore: Math.max(localAffinity.redScore || 0, cloudAffinity.redScore || 0),
      blueScore: Math.max(localAffinity.blueScore || 0, cloudAffinity.blueScore || 0),
      redAttempts: Math.max(localAffinity.redAttempts || 0, cloudAffinity.redAttempts || 0),
      blueAttempts: Math.max(localAffinity.blueAttempts || 0, cloudAffinity.blueAttempts || 0)
    };

    const hasNewProgress =
      mergedNodes.length > (localUser.completedNodes?.length || 0) ||
      mergedXp > (localUser.xp || 0) ||
      mergedCases.length > (localUser.completedCases?.length || 0) ||
      mergedBadges.length > (localUser.unlockedBadges?.length || 0) ||
      mergedClaimedRewards.length > (localUser.claimedRewards?.length || 0) ||
      mergedAffinity.redScore > (localUser.affinityStats?.redScore || 0) ||
      mergedAffinity.blueScore > (localUser.affinityStats?.blueScore || 0) ||
      mergedAffinity.redAttempts > (localUser.affinityStats?.redAttempts || 0) ||
      mergedAffinity.blueAttempts > (localUser.affinityStats?.blueAttempts || 0);

    if (!hasNewProgress) {
      return null;
    }

    const mergedUser: UserProfile = {
      ...localUser,
      completedNodes: mergedNodes,
      xp: mergedXp,
      rank: computeUserRank({
        ...localUser,
        completedNodes: mergedNodes,
        xp: mergedXp,
        completedCases: mergedCases,
        savedReports: localUser.savedReports
      }).id,
      completedCases: mergedCases,
      unlockedBadges: mergedBadges,
      solvedBlitzCount: mergedBlitz,
      claimedRewards: mergedClaimedRewards,
      affinityStats: mergedAffinity
    };
    delete (mergedUser as unknown as { tamperDetected?: boolean }).tamperDetected;

    // Write back to storage
    setStorageItem(storageKey, JSON.stringify({ user: mergedUser }));

    return mergedUser;
  } catch (err) {
    console.warn('[CYBER//ZERO Storage] syncUserProgressWithCloud error:', err);
    return null;
  }
}
