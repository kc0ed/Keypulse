import crypto from 'node:crypto';
import type { TotpAlgorithm } from '../types/totp.ts';
import { generateTotpDetails, getTimeWindowInfo, normalizeSecret, validateBase32Secret } from './totp.ts';

export interface CreatePassInput {
  serviceName: string;
  customerNote?: string;
  secret: string;
  algorithm?: TotpAlgorithm;
  digits?: 6 | 8;
  period?: number;
  maxUses?: number;
  expiresInMinutes?: number;
}

export interface StoredPass {
  id: string;
  ownerTokenHash: string;
  serviceName: string;
  customerNote: string;
  secret: string;
  algorithm: TotpAlgorithm;
  digits: 6 | 8;
  period: number;
  maxUses: number;
  usesCount: number;
  createdAt: number;
  expiresAt: number;
  revoked: boolean;
}

export interface PublicPassInfo {
  id: string;
  serviceName: string;
  customerNote: string;
  digits: 6 | 8;
  period: number;
  maxUses: number;
  usesRemaining: number;
  expiresAt: number;
  status: 'ready' | 'used' | 'expired' | 'revoked';
}

export interface ClaimedPassCode {
  id: string;
  serviceName: string;
  customerNote: string;
  code: string;
  nextCode: string | null;
  remainingSeconds: number;
  period: number;
  digits: 6 | 8;
  usesRemaining: number;
  maxUses: number;
  expiresAt: number;
}

const VALID_ALGORITHMS = new Set<TotpAlgorithm>(['SHA-1', 'SHA-256', 'SHA-512']);
const PASS_ID_REGEX = /^[A-Za-z0-9_-]{12,64}$/;

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function isValidPassId(id: string): boolean {
  return PASS_ID_REGEX.test(id);
}

export function validateCreatePassInput(input: unknown): { ok: true; data: Required<CreatePassInput> } | { ok: false; error: string } {
  if (!input || typeof input !== 'object') {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }
  const obj = input as Record<string, unknown>;

  const serviceName = typeof obj.serviceName === 'string' ? obj.serviceName.trim() : '';
  if (!serviceName || serviceName.length > 80) {
    return { ok: false, error: 'Service name is required (1 to 80 characters).' };
  }

  const customerNote = typeof obj.customerNote === 'string' ? obj.customerNote.trim().slice(0, 160) : '';

  const rawSecret = typeof obj.secret === 'string' ? obj.secret : '';
  const secretCheck = validateBase32Secret(rawSecret);
  if (!secretCheck.valid) {
    return { ok: false, error: secretCheck.error ?? 'Invalid Base32 secret key.' };
  }

  const algorithm: TotpAlgorithm =
    typeof obj.algorithm === 'string' && VALID_ALGORITHMS.has(obj.algorithm as TotpAlgorithm)
      ? (obj.algorithm as TotpAlgorithm)
      : 'SHA-1';

  const digits: 6 | 8 = obj.digits === 8 ? 8 : 6;

  const rawPeriod = typeof obj.period === 'number' ? obj.period : 30;
  const period = Number.isFinite(rawPeriod) && rawPeriod >= 10 && rawPeriod <= 120 ? Math.round(rawPeriod) : 30;

  const rawMaxUses = typeof obj.maxUses === 'number' ? obj.maxUses : 1;
  if (!Number.isInteger(rawMaxUses) || rawMaxUses < 1 || rawMaxUses > 5) {
    return { ok: false, error: 'Maximum uses must be a whole number between 1 and 5.' };
  }

  const rawExpiry = typeof obj.expiresInMinutes === 'number' ? obj.expiresInMinutes : 15;
  if (!Number.isFinite(rawExpiry) || rawExpiry < 5 || rawExpiry > 1440) {
    return { ok: false, error: 'Expiration must be between 5 minutes and 24 hours.' };
  }

  return {
    ok: true,
    data: {
      serviceName,
      customerNote,
      secret: normalizeSecret(rawSecret),
      algorithm,
      digits,
      period,
      maxUses: rawMaxUses,
      expiresInMinutes: Math.round(rawExpiry),
    },
  };
}

export class OneTimePassStore {
  private readonly passes = new Map<string, StoredPass>();
  private readonly maxEntries = 2000;

  private pruneExpired(nowMs: number): void {
    const retentionCutoff = nowMs - 24 * 60 * 60 * 1000;
    for (const [id, pass] of this.passes.entries()) {
      if (pass.expiresAt < retentionCutoff) {
        this.passes.delete(id);
      }
    }
    while (this.passes.size >= this.maxEntries) {
      const oldestKey = this.passes.keys().next().value;
      if (!oldestKey) break;
      this.passes.delete(oldestKey);
    }
  }

  create(input: Required<CreatePassInput>, nowMs = Date.now()): { pass: PublicPassInfo; ownerToken: string } {
    this.pruneExpired(nowMs);

    const id = crypto.randomBytes(12).toString('base64url');
    const ownerToken = crypto.randomBytes(24).toString('base64url');
    const expiresAt = nowMs + input.expiresInMinutes * 60 * 1000;

    const stored: StoredPass = {
      id,
      ownerTokenHash: hashToken(ownerToken),
      serviceName: input.serviceName,
      customerNote: input.customerNote,
      secret: input.secret,
      algorithm: input.algorithm,
      digits: input.digits,
      period: input.period,
      maxUses: input.maxUses,
      usesCount: 0,
      createdAt: nowMs,
      expiresAt,
      revoked: false,
    };

    this.passes.set(id, stored);

    return {
      pass: this.toPublicInfo(stored, nowMs),
      ownerToken,
    };
  }

  getPublicInfo(id: string, nowMs = Date.now()): PublicPassInfo | null {
    if (!isValidPassId(id)) return null;
    const stored = this.passes.get(id);
    if (!stored) return null;
    return this.toPublicInfo(stored, nowMs);
  }

  async claim(
    id: string,
    nowMs = Date.now(),
  ): Promise<{ ok: true; data: ClaimedPassCode } | { ok: false; code: 'not_found' | 'expired' | 'used' | 'revoked'; message: string }> {
    if (!isValidPassId(id)) {
      return { ok: false, code: 'not_found', message: 'This one-time 2FA link could not be found.' };
    }
    const stored = this.passes.get(id);
    if (!stored) {
      return { ok: false, code: 'not_found', message: 'This one-time 2FA link could not be found or has been cleared.' };
    }
    if (stored.revoked) {
      return { ok: false, code: 'revoked', message: 'The sender revoked this one-time 2FA link.' };
    }
    if (nowMs >= stored.expiresAt) {
      return { ok: false, code: 'expired', message: 'This one-time 2FA link has expired.' };
    }
    if (stored.usesCount >= stored.maxUses) {
      return { ok: false, code: 'used', message: 'This one-time 2FA link has already been used.' };
    }

    // Consume one use atomically before awaiting crypto
    stored.usesCount += 1;

    const details = await generateTotpDetails({
      secret: stored.secret,
      algorithm: stored.algorithm,
      digits: stored.digits,
      period: stored.period,
      nowMs,
    });

    const win = getTimeWindowInfo(nowMs, stored.period);
    // Include nextCode only when the current window is about to expire (<= 10s left)
    // so the customer isn't forced to ask for a new link because of a 3-second countdown
    const includeNextCode = win.remainingSeconds <= 10;

    return {
      ok: true,
      data: {
        id: stored.id,
        serviceName: stored.serviceName,
        customerNote: stored.customerNote,
        code: details.code,
        nextCode: includeNextCode ? details.nextCode : null,
        remainingSeconds: win.remainingSeconds,
        period: stored.period,
        digits: stored.digits,
        usesRemaining: Math.max(0, stored.maxUses - stored.usesCount),
        maxUses: stored.maxUses,
        expiresAt: stored.expiresAt,
      },
    };
  }

  revoke(id: string, ownerToken: string): { ok: true } | { ok: false; status: number; error: string } {
    if (!isValidPassId(id) || !ownerToken) {
      return { ok: false, status: 401, error: 'Missing or invalid revoke authorization.' };
    }
    const stored = this.passes.get(id);
    if (!stored) {
      return { ok: false, status: 404, error: 'Pass not found.' };
    }

    const expected = Buffer.from(stored.ownerTokenHash, 'hex');
    const actual = Buffer.from(hashToken(ownerToken), 'hex');
    if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) {
      return { ok: false, status: 403, error: 'Unauthorized revoke token.' };
    }

    stored.revoked = true;
    stored.secret = ''; // Scrub secret from memory immediately upon revoke
    return { ok: true };
  }

  private toPublicInfo(stored: StoredPass, nowMs: number): PublicPassInfo {
    let status: PublicPassInfo['status'] = 'ready';
    if (stored.revoked) {
      status = 'revoked';
    } else if (nowMs >= stored.expiresAt) {
      status = 'expired';
    } else if (stored.usesCount >= stored.maxUses) {
      status = 'used';
    }

    return {
      id: stored.id,
      serviceName: stored.serviceName,
      customerNote: stored.customerNote,
      digits: stored.digits,
      period: stored.period,
      maxUses: stored.maxUses,
      usesRemaining: status === 'ready' ? Math.max(0, stored.maxUses - stored.usesCount) : 0,
      expiresAt: stored.expiresAt,
      status,
    };
  }
}
