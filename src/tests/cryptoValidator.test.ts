/// <reference types="node" />
import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import {
  sha256Raw,
  hashWithSalt,
  legacyHashWithSalt,
  verifyHash,
  normalizeInput,
  CYBER_ZERO_SALT_v1
} from '../utils/cryptoValidator';
import { SECTORS_DATA } from '../data/roadmapData';
import { READY_MADE_PRACTICE_CASES } from '../data/incidentsData';
import { REPORT_RUBRICS } from '../utils/reportEvaluator';

/**
 * Computes reference SHA-256 hash using Node's standard crypto engine
 * following the exact normalization rules of hashWithSalt.
 */
function nodeReferenceHash(
  input: string,
  salt: string = CYBER_ZERO_SALT_v1,
  caseSensitive: boolean = false
): string {
  const normalized = normalizeInput(input, caseSensitive);
  return createHash('sha256')
    .update(`${salt}:${normalized}`, 'utf8')
    .digest('hex');
}

describe('Cryptographic Engine & Standard SHA-256 Verification (cryptoValidator)', () => {
  describe('Equivalence with node:crypto createHash("sha256")', () => {
    // 5+ diverse test cases covering Russian/Cyrillic, Emoji, boundary lengths (55, 56, 64)
    const testCases: { description: string; input: string; caseSensitive?: boolean }[] = [
      {
        description: 'Length 55 chars boundary string',
        input: 'A'.repeat(55)
      },
      {
        description: 'Length 56 chars boundary string (SHA-256 block padding threshold)',
        input: 'B'.repeat(56)
      },
      {
        description: 'Length 64 chars boundary string (exact one 512-bit block boundary)',
        input: 'C'.repeat(64)
      },
      {
        description: 'Salted message length exactly 55 bytes boundary',
        input: 'X'.repeat(55 - (CYBER_ZERO_SALT_v1.length + 1)) // 55 - 19 = 36 chars
      },
      {
        description: 'Salted message length exactly 56 bytes boundary (triggers block 2 padding)',
        input: 'Y'.repeat(56 - (CYBER_ZERO_SALT_v1.length + 1)) // 56 - 19 = 37 chars
      },
      {
        description: 'Salted message length exactly 64 bytes boundary (exact 512-bit block)',
        input: 'Z'.repeat(64 - (CYBER_ZERO_SALT_v1.length + 1)) // 64 - 19 = 45 chars
      },
      {
        description: 'Cyrillic string with punctuation and spacing',
        input: 'Привет, нулевой траст! Проверка криптографического движка на русском языке.'
      },
      {
        description: 'Multi-byte UTF-8 emoji and surrogate pairs',
        input: '🔐🛡️🚀 Cyber//Zero 2077: Zero Trust CTF Engine 🎉👾'
      },
      {
        description: 'Multi-byte CJK 3-byte UTF-8 characters',
        input: 'ゼロトラスト・アーキテクチャ 2077'
      },
      {
        description: 'Mixed alphanumeric, Cyrillic, emoji, and symbols (case sensitive)',
        input: 'FLAG{k3rn3l_защита_🛡️_vmx_2077}',
        caseSensitive: true
      },
      {
        description: 'String with irregular whitespace that undergoes normalization',
        input: '   FLAG{   w1nd0ws_r3g1stry_run_k3y   }   '
      }
    ];

    testCases.forEach(({ description, input, caseSensitive = false }) => {
      it(`should produce bit-exact match with node:crypto for: ${description}`, () => {
        const actual = hashWithSalt(input, CYBER_ZERO_SALT_v1, caseSensitive);
        const expected = nodeReferenceHash(input, CYBER_ZERO_SALT_v1, caseSensitive);
        expect(actual).toBe(expected);
      });
    });

    describe('Direct raw SHA-256 block boundary padding verification (sha256Raw)', () => {
      const rawBoundaries = [
        { desc: 'empty message (0 bytes)', len: 0 },
        { desc: '1 byte message', len: 1 },
        { desc: 'exact 55-byte 1-block threshold (msg + 0x80 + 8-byte length = 64)', len: 55 },
        { desc: 'exact 56-byte 2-block transition threshold', len: 56 },
        { desc: '63-byte message', len: 63 },
        { desc: 'exact 64-byte block boundary', len: 64 },
        { desc: '65-byte message', len: 65 },
        { desc: 'exact 119-byte 2-block threshold (119 + 1 + 8 = 128)', len: 119 },
        { desc: 'exact 120-byte 3-block transition threshold', len: 120 },
        { desc: 'exact 128-byte 2 full blocks boundary', len: 128 }
      ];

      rawBoundaries.forEach(({ desc, len }) => {
        it(`should match node:crypto for raw sha256: ${desc}`, () => {
          const rawMessage = 'M'.repeat(len);
          const actual = sha256Raw(rawMessage);
          const expected = createHash('sha256').update(rawMessage, 'utf8').digest('hex');
          expect(actual).toBe(expected);
        });
      });
    });
  });

  describe('Input Normalization', () => {
    it('collapses multiple whitespace characters and trims margins', () => {
      expect(normalizeInput('   hello    world   ')).toBe('hello world');
    });

    it('lowercases when caseSensitive is false', () => {
      expect(normalizeInput('FLAG{Secret_Key}', false)).toBe('flag{secret_key}');
    });

    it('preserves casing when caseSensitive is true', () => {
      expect(normalizeInput('FLAG{Secret_Key}', true)).toBe('FLAG{Secret_Key}');
    });

    it('handles empty or falsy strings gracefully', () => {
      expect(normalizeInput('')).toBe('');
    });
  });

  describe('verifyHash verification & Legacy fallback', () => {
    it('verifies standard SHA-256 flags successfully', () => {
      const flag = 'FLAG{w1f1_802_11_h4ndsh4k3_c4ptur3d}';
      const expectedHash = hashWithSalt(flag);
      expect(verifyHash(flag, expectedHash)).toBe(true);
      expect(verifyHash('  flag{w1f1_802_11_h4ndsh4k3_c4ptur3d}  ', expectedHash)).toBe(true);
    });

    it('rejects incorrect inputs for standard flags', () => {
      const flag = 'FLAG{w1f1_802_11_h4ndsh4k3_c4ptur3d}';
      const expectedHash = hashWithSalt(flag);
      expect(verifyHash('FLAG{wrong_flag}', expectedHash)).toBe(false);
      expect(verifyHash('', expectedHash)).toBe(false);
    });

    it('supports array of accepted hashes', () => {
      const hash1 = hashWithSalt('token_one');
      const hash2 = hashWithSalt('token_two');
      expect(verifyHash('token_one', [hash1, hash2])).toBe(true);
      expect(verifyHash('token_two', [hash1, hash2])).toBe(true);
      expect(verifyHash('token_three', [hash1, hash2])).toBe(false);
    });

    it('handles undefined, null, empty array, and empty targets gracefully without throwing', () => {
      expect(verifyHash('valid_token', undefined as unknown as string)).toBe(false);
      expect(verifyHash('valid_token', null as unknown as string)).toBe(false);
      expect(verifyHash('valid_token', [])).toBe(false);
      expect(verifyHash('valid_token', [''])).toBe(false);
      expect(verifyHash('', ['some_hash'])).toBe(false);
      // Array containing falsy or non-string elements along with valid hash
      const validHash = hashWithSalt('valid_token');
      expect(verifyHash('valid_token', [undefined as unknown as string, '', validHash])).toBe(true);
    });

    it('preserves fallback validation for the 2 legacy hashes without known plaintext', () => {
      // These 2 legacy hashes from roadmapData.ts have unknown original plaintext
      // but must continue to pass if a user submits a string that produces the legacy hash
      const legacyHashNode3 = 'bb3f21266b2e07dd62cfc2c9614616dd663e47039e7fcfb1f522ad80472e1bce';
      const legacyHashNode4 = 'e5f3c2df1c19a447a5f405c160e7eaeaf6bdb3df7abb7e72c9e5bd106600abaf';

      // Both hashes are valid 64-hex strings
      expect(legacyHashNode3).toMatch(/^[0-9a-f]{64}$/);
      expect(legacyHashNode4).toMatch(/^[0-9a-f]{64}$/);

      // Verify fallback branch: if an input matches via legacyHashWithSalt, verifyHash accepts it
      const dummyInput = 'test_legacy_fallback_probe';
      const dummyLegacyHash = legacyHashWithSalt(dummyInput);
      expect(verifyHash(dummyInput, dummyLegacyHash)).toBe(true);

      // Test mixed array (production pattern in roadmapData.ts nodes 0.3 and 0.4)
      const standardHash1 = hashWithSalt('standard_token_1');
      const standardHash2 = hashWithSalt('standard_token_2');
      const mixedArray = [standardHash1, standardHash2, dummyLegacyHash];
      expect(verifyHash('standard_token_1', mixedArray)).toBe(true);
      expect(verifyHash('standard_token_2', mixedArray)).toBe(true);
      expect(verifyHash(dummyInput, mixedArray)).toBe(true);
      expect(verifyHash('wrong_input', mixedArray)).toBe(false);
    });
  });

  describe('Comprehensive Plaintext Verification across Curriculum and Case Data', () => {
    it('should verify all Sector 0 roadmap externalLab hashes with known plaintext use standard SHA-256', () => {
      const sector0 = SECTORS_DATA[0];

      // Node 0.1 (Bandit Level 0 -> 1)
      expect(sector0.nodes[0].externalLab.acceptedHashes).toContain(
        hashWithSalt('NH2SXmEBLeGWhAAvpmhjhqnKwFlyNXJw')
      );
      expect(sector0.nodes[0].externalLab.acceptedHashes).toContain(
        hashWithSalt('ZjLjTmM6FvvyRnrb2wE9iJBbKFoCDxAh')
      );

      // Node 0.2 (Wi-Fi 4-way handshake)
      expect(sector0.nodes[1].externalLab.acceptedHashes).toContain(
        hashWithSalt('FLAG{w1f1_802_11_h4ndsh4k3_c4ptur3d}')
      );

      // Node 0.3 (Bandit Level 3 -> 4)
      expect(sector0.nodes[2].externalLab.acceptedHashes).toContain(
        hashWithSalt('...Hiding-From-You')
      );
      expect(sector0.nodes[2].externalLab.acceptedHashes).toContain(
        hashWithSalt('.hidden')
      );

      // Node 0.4 (Bandit Level 19 -> 20)
      expect(sector0.nodes[3].externalLab.acceptedHashes).toContain(
        hashWithSalt('bandit20-do')
      );
      expect(sector0.nodes[3].externalLab.acceptedHashes).toContain(
        hashWithSalt('/home/bandit19/bandit20-do')
      );

      // Node 0.5 (Windows Registry Persistence)
      expect(sector0.nodes[4].externalLab.acceptedHashes).toContain(
        hashWithSalt('FLAG{w1nd0ws_r3g1stry_run_k3y_p3rs1st}')
      );

      // Node 0.6 (Hardware Virtualization)
      expect(sector0.nodes[5].externalLab.acceptedHashes).toContain(
        hashWithSalt('FLAG{v1rtu4l1z4t10n_k3rn3l_vmx_3n4bl3d}')
      );
    });

    it('should verify all Practice Cases task hashes in incidentsData match standard SHA-256', () => {
      const case1 = READY_MADE_PRACTICE_CASES[0];
      expect(case1.tasks[0].expectedHash).toBe(hashWithSalt('backup_svc'));
      expect(case1.tasks[1].expectedHash).toBe(hashWithSalt('/usr/local/bin/net_diagnostic'));
      expect(case1.tasks[2].expectedHash).toBe(hashWithSalt('185.220.101.5'));

      const case2 = READY_MADE_PRACTICE_CASES[1];
      expect(case2.tasks[0].expectedHash).toBe(hashWithSalt('WindowsDefenderUpdateAgent_Helper'));
      expect(case2.tasks[1].expectedHash).toBe(hashWithSalt('C:\\Users\\Public\\updater_helper.exe'));
      expect(case2.tasks[1].acceptedHashes).toContain(hashWithSalt('c:/users/public/updater_helper.exe'));
    });

    it('should verify all 17 IoC check hashes in reportEvaluator match standard SHA-256', () => {
      // Boss Fight 0 (6 hashes across 4 checks)
      const boss = REPORT_RUBRICS['boss_fight_0'].timelineAndIocs.iocChecks;
      expect(boss[0].acceptedHashes).toContain(hashWithSalt('198.51.100.23'));
      expect(boss[1].acceptedHashes).toContain(hashWithSalt('developer'));
      expect(boss[2].acceptedHashes).toContain(hashWithSalt('/usr/local/bin/backup_agent'));
      expect(boss[2].acceptedHashes).toContain(hashWithSalt('backup_agent'));
      expect(boss[3].acceptedHashes).toContain(hashWithSalt('/usr/bin/find'));
      expect(boss[3].acceptedHashes).toContain(hashWithSalt('find'));

      // Case 1 (6 hashes across 4 checks)
      const c1 = REPORT_RUBRICS['case_linux_suid_cron'].timelineAndIocs.iocChecks;
      expect(c1[0].acceptedHashes).toContain(hashWithSalt('185.220.101.5'));
      expect(c1[1].acceptedHashes).toContain(hashWithSalt('backup_svc'));
      expect(c1[2].acceptedHashes).toContain(hashWithSalt('/usr/local/bin/net_diagnostic'));
      expect(c1[2].acceptedHashes).toContain(hashWithSalt('net_diagnostic'));
      expect(c1[3].acceptedHashes).toContain(hashWithSalt('/tmp/.hidden_daemon/syncer.sh'));
      expect(c1[3].acceptedHashes).toContain(hashWithSalt('syncer.sh'));

      // Case 2 (5 hashes across 3 checks)
      const c2 = REPORT_RUBRICS['case_windows_registry_persistence'].timelineAndIocs.iocChecks;
      expect(c2[0].acceptedHashes).toContain(hashWithSalt('WindowsDefenderUpdateAgent_Helper'));
      expect(c2[1].acceptedHashes).toContain(hashWithSalt('C:\\Users\\Public\\updater_helper.exe'));
      expect(c2[1].acceptedHashes).toContain(hashWithSalt('c:/users/public/updater_helper.exe'));
      expect(c2[1].acceptedHashes).toContain(hashWithSalt('updater_helper.exe'));
      expect(c2[2].acceptedHashes).toContain(hashWithSalt('7045'));

      // Boss Fight 1 (3 checks)
      const boss1 = REPORT_RUBRICS['boss_fight_1'].timelineAndIocs.iocChecks;
      expect(boss1[0].acceptedHashes).toContain(hashWithSalt('192.168.1.100'));
      expect(boss1[1].acceptedHashes).toContain(hashWithSalt('00:0c:29:ab:cd:ef'));
      expect(boss1[1].acceptedHashes).toContain(hashWithSalt('00-0c-29-ab-cd-ef'));
      expect(boss1[2].acceptedHashes).toContain(hashWithSalt('admin'));

      // Boss Fight 2 (3 checks)
      const boss2 = REPORT_RUBRICS['boss_fight_2'].timelineAndIocs.iocChecks;
      expect(boss2[0].acceptedHashes).toContain(hashWithSalt('10.10.14.5'));
      expect(boss2[1].acceptedHashes).toContain(hashWithSalt('mimikatz'));
      expect(boss2[1].acceptedHashes).toContain(hashWithSalt('mimikatz.exe'));
      expect(boss2[1].acceptedHashes).toContain(hashWithSalt('invoke-mimikatz'));
      expect(boss2[2].acceptedHashes).toContain(hashWithSalt('lsass.exe'));
      expect(boss2[2].acceptedHashes).toContain(hashWithSalt('lsass'));
    });
  });
});
