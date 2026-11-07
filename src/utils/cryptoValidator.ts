/**
 * CYBER//ZERO Cryptographic Verification Engine
 * Client-side Zero Trust flag validation & storage anti-tamper subsystem.
 */

export const CYBER_ZERO_SALT_v1 = 'CYBER_ZERO_SALT_v1';
export const CYBER_ZERO_STORAGE_SALT = 'CYBER_ZERO_STORAGE_SALT_v2077';

/**
 * Normalizes user input by trimming, collapsing whitespace, and optional lowercasing.
 */
export function normalizeInput(str: string, caseSensitive: boolean = false): string {
  if (!str) return '';
  const collapsed = str.trim().replace(/\s+/g, ' ');
  return caseSensitive ? collapsed : collapsed.toLowerCase();
}

/**
 * Pure TypeScript synchronous SHA-256 implementation (FIPS 180-4 standard).
 * Guaranteed synchronous execution without asynchronous Web Crypto API latency.
 */
export function sha256Raw(message: string): string {
  // Convert UTF-8 string to bytes
  const msgBytes: number[] = [];
  for (let i = 0; i < message.length; i++) {
    let charCode = message.charCodeAt(i);
    if (charCode < 0x80) {
      msgBytes.push(charCode);
    } else if (charCode < 0x800) {
      msgBytes.push(0xc0 | (charCode >> 6));
      msgBytes.push(0x80 | (charCode & 0x3f));
    } else if (charCode < 0xd800 || charCode >= 0xe000) {
      msgBytes.push(0xe0 | (charCode >> 12));
      msgBytes.push(0x80 | ((charCode >> 6) & 0x3f));
      msgBytes.push(0x80 | (charCode & 0x3f));
    } else {
      // Surrogate pair
      i++;
      charCode = 0x10000 + (((charCode & 0x3ff) << 10) | (message.charCodeAt(i) & 0x3ff));
      msgBytes.push(0xf0 | (charCode >> 18));
      msgBytes.push(0x80 | ((charCode >> 12) & 0x3f));
      msgBytes.push(0x80 | ((charCode >> 6) & 0x3f));
      msgBytes.push(0x80 | (charCode & 0x3f));
    }
  }

  // Pre-processing (Padding)
  const bitLength = msgBytes.length * 8;
  msgBytes.push(0x80);
  while ((msgBytes.length + 8) % 64 !== 0) {
    msgBytes.push(0);
  }

  // Append length in bits as 64-bit big-endian integer
  msgBytes.push(0, 0, 0, 0);
  msgBytes.push(
    (bitLength >>> 24) & 0xff,
    (bitLength >>> 16) & 0xff,
    (bitLength >>> 8) & 0xff,
    bitLength & 0xff
  );

  // Initial hash values
  const H = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
  ];

  // SHA-256 Constants
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  const rotr = (n: number, x: number) => (x >>> n) | (x << (32 - n));

  const W = new Uint32Array(64);

  // Process message in 512-bit (64-byte) blocks
  for (let i = 0; i < msgBytes.length; i += 64) {
    for (let t = 0; t < 16; t++) {
      W[t] =
        ((msgBytes[i + t * 4] & 0xff) << 24) |
        ((msgBytes[i + t * 4 + 1] & 0xff) << 16) |
        ((msgBytes[i + t * 4 + 2] & 0xff) << 8) |
        (msgBytes[i + t * 4 + 3] & 0xff);
    }

    for (let t = 16; t < 64; t++) {
      const s0 = rotr(7, W[t - 15]) ^ rotr(18, W[t - 15]) ^ (W[t - 15] >>> 3);
      const s1 = rotr(17, W[t - 2]) ^ rotr(19, W[t - 2]) ^ (W[t - 2] >>> 10);
      W[t] = (W[t - 16] + s0 + W[t - 7] + s1) | 0;
    }

    let a = H[0];
    let b = H[1];
    let c = H[2];
    let d = H[3];
    let e = H[4];
    let f = H[5];
    let g = H[6];
    let h = H[7];

    for (let t = 0; t < 64; t++) {
      const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[t] + W[t]) | 0;
      const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) | 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) | 0;
    }

    H[0] = (H[0] + a) | 0;
    H[1] = (H[1] + b) | 0;
    H[2] = (H[2] + c) | 0;
    H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0;
    H[5] = (H[5] + f) | 0;
    H[6] = (H[6] + g) | 0;
    H[7] = (H[7] + h) | 0;
  }

  return H.map((val) => (val >>> 0).toString(16).padStart(8, '0')).join('');
}

/**
 * Computes a salted SHA-256 hash of the normalized input.
 */
export function hashWithSalt(
  input: string,
  salt: string = CYBER_ZERO_SALT_v1,
  caseSensitive: boolean = false
): string {
  const normalized = normalizeInput(input, caseSensitive);
  return sha256Raw(`${salt}:${normalized}`);
}

/**
 * Legacy salted SHA-256 preserved strictly as fallback in verifyHash
 * for backward compatibility with existing legacy hashes without known plaintext.
 */
export function legacyHashWithSalt(
  input: string,
  salt: string = CYBER_ZERO_SALT_v1,
  caseSensitive: boolean = false
): string {
  const normalized = normalizeInput(input, caseSensitive);
  return legacySha256Raw(`${salt}:${normalized}`);
}

function legacySha256Raw(message: string): string {
  const msgBytes: number[] = [];
  for (let i = 0; i < message.length; i++) {
    let charCode = message.charCodeAt(i);
    if (charCode < 0x80) {
      msgBytes.push(charCode);
    } else if (charCode < 0x800) {
      msgBytes.push(0xc0 | (charCode >> 6));
      msgBytes.push(0x80 | (charCode & 0x3f));
    } else if (charCode < 0xd800 || charCode >= 0xe000) {
      msgBytes.push(0xe0 | (charCode >> 12));
      msgBytes.push(0x80 | ((charCode >> 6) & 0x3f));
      msgBytes.push(0x80 | (charCode & 0x3f));
    } else {
      i++;
      charCode = 0x10000 + (((charCode & 0x3ff) << 10) | (message.charCodeAt(i) & 0x3ff));
      msgBytes.push(0xf0 | (charCode >> 18));
      msgBytes.push(0x80 | ((charCode >> 12) & 0x3f));
      msgBytes.push(0x80 | ((charCode >> 6) & 0x3f));
      msgBytes.push(0x80 | (charCode & 0x3f));
    }
  }

  const bitLength = msgBytes.length * 8;
  msgBytes.push(0x80);
  while ((msgBytes.length + 8) % 64 !== 0) {
    msgBytes.push(0);
  }
  for (let i = 7; i >= 0; i--) {
    msgBytes.push((bitLength >>> (i * 8)) & 0xff);
  }

  const H = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
  ];
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  const rotr = (n: number, x: number) => (x >>> n) | (x << (32 - n));
  const W = new Uint32Array(64);

  for (let i = 0; i < msgBytes.length; i += 64) {
    for (let t = 0; t < 16; t++) {
      W[t] =
        ((msgBytes[i + t * 4] & 0xff) << 24) |
        ((msgBytes[i + t * 4 + 1] & 0xff) << 16) |
        ((msgBytes[i + t * 4 + 2] & 0xff) << 8) |
        (msgBytes[i + t * 4 + 3] & 0xff);
    }
    for (let t = 16; t < 64; t++) {
      const s0 = rotr(7, W[t - 15]) ^ rotr(18, W[t - 15]) ^ (W[t - 15] >>> 3);
      const s1 = rotr(17, W[t - 2]) ^ rotr(19, W[t - 2]) ^ (W[t - 2] >>> 10);
      W[t] = (W[t - 16] + s0 + W[t - 7] + s1) | 0;
    }

    let a = H[0];
    let b = H[1];
    let c = H[2];
    let d = H[3];
    let e = H[4];
    let f = H[5];
    let g = H[6];
    let h = H[7];

    for (let t = 0; t < 64; t++) {
      const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[t] + W[t]) | 0;
      const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) | 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) | 0;
    }

    H[0] = (H[0] + a) | 0;
    H[1] = (H[1] + b) | 0;
    H[2] = (H[2] + c) | 0;
    H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0;
    H[5] = (H[5] + f) | 0;
    H[6] = (H[6] + g) | 0;
    H[7] = (H[7] + h) | 0;
  }

  return H.map((val) => (val >>> 0).toString(16).padStart(8, '0')).join('');
}

/**
 * Verifies whether userInput matches any of expectedHash (single or array).
 */
export function verifyHash(
  userInput: string,
  expectedHashOrHashes: string | string[],
  options: { caseSensitive?: boolean; salt?: string } = {}
): boolean {
  if (!userInput || !expectedHashOrHashes) return false;
  const { caseSensitive = false, salt = CYBER_ZERO_SALT_v1 } = options;
  const computed = hashWithSalt(userInput, salt, caseSensitive).toLowerCase();

  const rawTargets = Array.isArray(expectedHashOrHashes)
    ? expectedHashOrHashes
    : [expectedHashOrHashes];
  const targets = rawTargets
    .filter((h): h is string => typeof h === 'string' && h.length > 0)
    .map((h) => h.toLowerCase());

  if (targets.length === 0) return false;
  if (targets.includes(computed)) return true;

  const legacyComputed = legacyHashWithSalt(userInput, salt, caseSensitive).toLowerCase();
  return targets.includes(legacyComputed);
}

/**
 * Computes state integrity signature from critical gameplay properties.
 */
export function computeStateIntegrity(
  state: {
    id?: string;
    xp: number;
    lives: number;
    streak: number;
    completedNodes: string[];
    completedCases: string[];
  },
  secretSalt: string = CYBER_ZERO_STORAGE_SALT
): string {
  const sortedNodes = [...(state.completedNodes || [])].sort().join(',');
  const sortedCases = [...(state.completedCases || [])].sort().join(',');
  const payload = `${state.id || 'default'}|${state.xp}|${state.lives}|${state.streak}|${sortedNodes}|${sortedCases}|${secretSalt}`;
  return sha256Raw(payload);
}

/**
 * Verifies stored state integrity signature.
 */
export function verifyStateIntegrity(
  state: {
    id?: string;
    xp: number;
    lives: number;
    streak: number;
    completedNodes: string[];
    completedCases: string[];
  },
  signature?: string,
  secretSalt: string = CYBER_ZERO_STORAGE_SALT
): boolean {
  if (!signature) return false;
  const expected = computeStateIntegrity(state, secretSalt);
  return expected.toLowerCase() === signature.toLowerCase();
}
