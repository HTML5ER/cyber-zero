import type { UserRank } from '../types';

export function getLocalDateString(d: Date = new Date()): string {
  const targetDate = isNaN(d.getTime()) ? new Date() : d;
  const year = targetDate.getFullYear();
  const month = String(targetDate.getMonth() + 1).padStart(2, '0');
  const day = String(targetDate.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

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
