import type { LookupSessionState, TotpAlgorithm } from '../types/totp';

export const SECRET_CACHE_KEY = 'keypulse_temp_secret_v1';
export const DEFAULT_CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

export interface CachedSecretRecord extends LookupSessionState {
  savedAt: number;
  expiresAt: number;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getDefaultStorage(): StorageLike | null {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function loadCachedSecret(
  nowMs: number = Date.now(),
  storage: StorageLike | null = getDefaultStorage(),
): CachedSecretRecord | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(SECRET_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedSecretRecord>;
    if (
      typeof parsed.rawInput !== 'string' ||
      !parsed.rawInput.trim() ||
      typeof parsed.expiresAt !== 'number' ||
      !Number.isFinite(parsed.expiresAt)
    ) {
      storage.removeItem(SECRET_CACHE_KEY);
      return null;
    }

    if (nowMs >= parsed.expiresAt) {
      storage.removeItem(SECRET_CACHE_KEY);
      return null;
    }

    const algorithm: TotpAlgorithm =
      parsed.algorithm === 'SHA-256' || parsed.algorithm === 'SHA-512' ? parsed.algorithm : 'SHA-1';
    const digits: 6 | 8 = parsed.digits === 8 ? 8 : 6;
    const period =
      typeof parsed.period === 'number' && parsed.period >= 10 && parsed.period <= 120
        ? Math.round(parsed.period)
        : 30;

    return {
      rawInput: parsed.rawInput,
      serviceName: typeof parsed.serviceName === 'string' ? parsed.serviceName : '',
      accountLabel: typeof parsed.accountLabel === 'string' ? parsed.accountLabel : '',
      algorithm,
      digits,
      period,
      savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : nowMs,
      expiresAt: parsed.expiresAt,
    };
  } catch {
    return null;
  }
}

export function saveCachedSecret(
  state: LookupSessionState,
  nowMs: number = Date.now(),
  ttlMs: number = DEFAULT_CACHE_TTL_MS,
  storage: StorageLike | null = getDefaultStorage(),
): CachedSecretRecord | null {
  if (!storage) return null;
  if (!state.rawInput.trim()) {
    clearCachedSecret(storage);
    return null;
  }
  const record: CachedSecretRecord = {
    ...state,
    savedAt: nowMs,
    expiresAt: nowMs + ttlMs,
  };
  try {
    storage.setItem(SECRET_CACHE_KEY, JSON.stringify(record));
    return record;
  } catch {
    return null;
  }
}

export function clearCachedSecret(storage: StorageLike | null = getDefaultStorage()): void {
  if (!storage) return;
  try {
    storage.removeItem(SECRET_CACHE_KEY);
  } catch {
    // Ignore private mode errors
  }
}

export function getRemainingCacheMinutes(expiresAt: number | null, nowMs: number = Date.now()): number {
  if (!expiresAt) return 0;
  const diffMs = Math.max(0, expiresAt - nowMs);
  return Math.max(1, Math.ceil(diffMs / 60_000));
}
