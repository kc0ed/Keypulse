import type { TimeWindowInfo, TotpAccount, TotpAlgorithm, TotpDetails } from '../types/totp.ts';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const BASE32_LOOKUP: Record<string, number> = Object.fromEntries(
  BASE32_ALPHABET.split('').map((char, idx) => [char, idx]),
);

/**
 * Strips whitespace, dashes, and padding, and uppercases a Base32 secret.
 */
export function normalizeSecret(raw: string): string {
  return raw.replace(/[\s-]+/g, '').replace(/=+$/g, '').toUpperCase();
}

/**
 * Validates whether an input string is a valid non-empty Base32 secret (RFC 4648).
 */
export function validateBase32Secret(raw: string): { valid: boolean; normalized: string; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, normalized: '', error: 'Enter a Base32 secret key or paste an otpauth:// link.' };
  }

  // Strip allowed whitespace and dashes first, check padding only appears at the end
  const compact = trimmed.replace(/[\s-]+/g, '').toUpperCase();
  if (!/^[A-Z2-7]+=*$/.test(compact)) {
    return {
      valid: false,
      normalized: '',
      error: 'Secret key must only use Base32 characters (A-Z and digits 2-7).',
    };
  }

  const normalized = compact.replace(/=+$/g, '');
  if (normalized.length < 8) {
    return {
      valid: false,
      normalized: '',
      error: 'Secret key looks too short (enter at least 8 Base32 characters).',
    };
  }

  // RFC 4648 forbids leftover lengths of 1, 3, or 6 mod 8
  const rem = normalized.length % 8;
  if (rem === 1 || rem === 3 || rem === 6) {
    return {
      valid: false,
      normalized: '',
      error: 'Secret key length is not valid Base32. Check for missing or extra characters.',
    };
  }

  return { valid: true, normalized };
}

/**
 * Decodes an RFC 4648 Base32 string into raw bytes.
 */
export function decodeBase32(raw: string): Uint8Array {
  const { valid, normalized, error } = validateBase32Secret(raw);
  if (!valid) {
    throw new Error(error ?? 'Invalid Base32 secret');
  }

  let bits = 0;
  let value = 0;
  const output: number[] = [];

  for (let i = 0; i < normalized.length; i++) {
    const idx = BASE32_LOOKUP[normalized[i]];
    if (idx === undefined) {
      throw new Error(`Invalid Base32 character: ${normalized[i]}`);
    }
    value = (value << 5) | idx;
    bits += 5;

    if (bits >= 8) {
      output.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }

  return new Uint8Array(output);
}

/**
 * Computes time-step counter, remaining seconds, progress ratio, and urgency level.
 */
export function getTimeWindowInfo(nowMs: number, period = 30): TimeWindowInfo {
  const safePeriod = Math.max(1, Math.floor(period));
  const unixSeconds = Math.floor(nowMs / 1000);
  const counter = Math.floor(unixSeconds / safePeriod);
  const elapsedMs = nowMs - counter * safePeriod * 1000;
  const remainingMs = Math.max(0, safePeriod * 1000 - elapsedMs);
  const remainingSeconds = Math.max(1, Math.ceil(remainingMs / 1000));
  const progressRatio = Math.min(1, Math.max(0, remainingMs / (safePeriod * 1000)));

  let urgency: TimeWindowInfo['urgency'] = 'normal';
  if (remainingSeconds <= 5) {
    urgency = 'critical';
  } else if (remainingSeconds <= 10) {
    urgency = 'warning';
  }

  return {
    unixSeconds,
    counter,
    remainingSeconds,
    progressRatio,
    urgency,
  };
}

function counterToBytes(counter: number): Uint8Array {
  const buf = new ArrayBuffer(8);
  const view = new DataView(buf);
  const high = Math.floor(counter / 0x100000000);
  const low = counter >>> 0;
  view.setUint32(0, high, false);
  view.setUint32(4, low, false);
  return new Uint8Array(buf);
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function computeHotpForCounter(
  keyBytes: Uint8Array,
  counter: number,
  algorithm: TotpAlgorithm,
  digits: 6 | 8,
): Promise<{ code: string; hmacHex: string; offset: number; truncatedInt: number }> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Web Crypto API is unavailable in this environment.');
  }

  const keyCopy = new Uint8Array(keyBytes);
  const cryptoKey = await subtle.importKey(
    'raw',
    keyCopy,
    { name: 'HMAC', hash: { name: algorithm } },
    false,
    ['sign'],
  );

  const counterBytes = counterToBytes(counter);
  const signature = await subtle.sign('HMAC', cryptoKey, counterBytes as BufferSource);
  const hmac = new Uint8Array(signature);

  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  const mod = 10 ** digits;
  const code = String(binary % mod).padStart(digits, '0');

  return {
    code,
    hmacHex: bytesToHex(hmac),
    offset,
    truncatedInt: binary,
  };
}

/**
 * Generates RFC 6238 TOTP code, next window code, and intermediate cryptographic values.
 */
export async function generateTotpDetails(params: {
  secret: string;
  algorithm?: TotpAlgorithm;
  digits?: 6 | 8;
  period?: number;
  nowMs?: number;
}): Promise<TotpDetails> {
  const {
    secret,
    algorithm = 'SHA-1',
    digits = 6,
    period = 30,
    nowMs = Date.now(),
  } = params;

  const keyBytes = decodeBase32(secret);
  const { counter } = getTimeWindowInfo(nowMs, period);

  const [current, next] = await Promise.all([
    computeHotpForCounter(keyBytes, counter, algorithm, digits),
    computeHotpForCounter(keyBytes, counter + 1, algorithm, digits),
  ]);

  return {
    code: current.code,
    nextCode: next.code,
    counter,
    hmacHex: current.hmacHex,
    offset: current.offset,
    truncatedInt: current.truncatedInt,
  };
}

/**
 * Formats a 6- or 8-digit TOTP code into balanced visual halves for effortless scanning.
 */
export function formatTotpCode(code: string): [string, string] {
  const clean = code.replace(/\s+/g, '');
  const mid = Math.ceil(clean.length / 2);
  return [clean.slice(0, mid), clean.slice(mid)];
}

export interface ParsedOtpAuth {
  issuer: string;
  label: string;
  secret: string;
  algorithm: TotpAlgorithm;
  digits: 6 | 8;
  period: number;
}

/**
 * Parses an otpauth://totp/... URI into structured account fields.
 */
export function parseOtpAuthUri(rawUri: string): { ok: true; data: ParsedOtpAuth } | { ok: false; error: string } {
  const trimmed = rawUri.trim();
  if (!trimmed.toLowerCase().startsWith('otpauth://')) {
    return { ok: false, error: 'URI must start with otpauth://' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'Could not parse otpauth:// URI. Check for malformed characters.' };
  }

  if (parsed.hostname.toLowerCase() !== 'totp') {
    return { ok: false, error: 'Only time-based (otpauth://totp/) accounts are supported.' };
  }

  const rawSecret = parsed.searchParams.get('secret') ?? '';
  const secretCheck = validateBase32Secret(rawSecret);
  if (!secretCheck.valid) {
    return { ok: false, error: secretCheck.error ?? 'Missing or invalid secret parameter in URI.' };
  }

  const rawPath = decodeURIComponent(parsed.pathname.replace(/^\/+/, ''));
  let issuerFromPath = '';
  let labelFromPath = rawPath;

  if (rawPath.includes(':')) {
    const colonIdx = rawPath.indexOf(':');
    issuerFromPath = rawPath.slice(0, colonIdx).trim();
    labelFromPath = rawPath.slice(colonIdx + 1).trim();
  }

  const issuerParam = (parsed.searchParams.get('issuer') ?? '').trim();
  const issuer = issuerParam || issuerFromPath || 'Authenticator';
  const label = labelFromPath || 'Default Account';

  const algoParam = (parsed.searchParams.get('algorithm') ?? 'SHA1').toUpperCase().replace(/[^A-Z0-9]/g, '');
  let algorithm: TotpAlgorithm = 'SHA-1';
  if (algoParam === 'SHA256') algorithm = 'SHA-256';
  else if (algoParam === 'SHA512') algorithm = 'SHA-512';

  const digitsParam = Number(parsed.searchParams.get('digits') ?? '6');
  const digits: 6 | 8 = digitsParam === 8 ? 8 : 6;

  const periodParam = Number(parsed.searchParams.get('period') ?? '30');
  const period = Number.isFinite(periodParam) && periodParam >= 10 && periodParam <= 120
    ? Math.round(periodParam)
    : 30;

  return {
    ok: true,
    data: {
      issuer,
      label,
      secret: secretCheck.normalized,
      algorithm,
      digits,
      period,
    },
  };
}

/**
 * Builds a standard otpauth://totp/ URI suitable for QR export.
 */
export function buildOtpAuthUri(account: Pick<TotpAccount, 'issuer' | 'label' | 'secret' | 'algorithm' | 'digits' | 'period'>): string {
  const cleanIssuer = account.issuer.trim() || 'Account';
  const cleanLabel = account.label.trim() || 'user';
  const pathPart = `${encodeURIComponent(cleanIssuer)}:${encodeURIComponent(cleanLabel)}`;
  const algoCode = account.algorithm.replace('-', '');

  const params = new URLSearchParams({
    secret: normalizeSecret(account.secret),
    issuer: cleanIssuer,
    algorithm: algoCode,
    digits: String(account.digits),
    period: String(account.period),
  });

  return `otpauth://totp/${pathPart}?${params.toString()}`;
}

/**
 * Generates a 2-character clean monogram for an account issuer.
 */
export function getIssuerMonogram(issuer: string): string {
  const words = issuer
    .trim()
    .split(/[\s._-]+/)
    .filter(Boolean);
  if (words.length === 0) return '2F';
  if (words.length === 1) {
    const word = words[0];
    const camelCap = word.slice(1).match(/[A-Z]/);
    if (camelCap && camelCap[0]) {
      return (word[0] + camelCap[0]).toUpperCase();
    }
    return word.slice(0, 2).toUpperCase();
  }
  return (words[0][0] + words[1][0]).toUpperCase();
}

export interface AccountFormInput {
  issuer: string;
  label: string;
  secret: string;
  algorithm: TotpAlgorithm;
  digits: 6 | 8;
  period: number;
}

export interface AccountFormErrors {
  issuer?: string;
  secret?: string;
  period?: string;
}

/**
 * Validates Add/Edit account form inputs cleanly without silent fallbacks.
 */
export function validateAccountForm(input: AccountFormInput): { valid: boolean; errors: AccountFormErrors } {
  const errors: AccountFormErrors = {};

  if (!input.issuer.trim()) {
    errors.issuer = 'Service name is required (for example, GitHub or AWS).';
  }

  const secretResult = validateBase32Secret(input.secret);
  if (!secretResult.valid) {
    errors.secret = secretResult.error;
  }

  if (!Number.isFinite(input.period) || input.period < 10 || input.period > 120) {
    errors.period = 'Refresh interval must be between 10 and 120 seconds.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}
