import type { TotpAccount, VaultPreferences } from '../types/totp';
import { normalizeLocale } from './i18n';
import { normalizeSecret, validateBase32Secret } from './totp';

const ACCOUNTS_KEY = 'keypulse_accounts_v1';
const PREFS_KEY = 'keypulse_prefs_v1';

export const DEFAULT_PREFS: VaultPreferences = {
  autoCopyOnSelect: false,
  darkMode: false,
  visualStyle: 'liquid-glass',
  locale: null,
  cacheEnabled: true,
};

export function loadPreferences(): VaultPreferences {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw);
    return {
      autoCopyOnSelect: Boolean(parsed?.autoCopyOnSelect),
      darkMode: Boolean(parsed?.darkMode),
      visualStyle: parsed?.visualStyle === 'classic' ? 'classic' : 'liquid-glass',
      locale: normalizeLocale(parsed?.locale),
      cacheEnabled: parsed?.cacheEnabled === undefined ? true : Boolean(parsed.cacheEnabled),
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePreferences(prefs: VaultPreferences): void {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}

export function loadAccounts(): TotpAccount[] {
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidStoredAccount);
  } catch {
    return [];
  }
}

export function saveAccounts(accounts: TotpAccount[]): void {
  try {
    window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore storage quota errors in private contexts
  }
}

function isValidStoredAccount(item: unknown): item is TotpAccount {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Partial<TotpAccount>;
  if (typeof candidate.id !== 'string' || typeof candidate.issuer !== 'string' || typeof candidate.secret !== 'string') {
    return false;
  }
  return validateBase32Secret(candidate.secret).valid;
}

export function parseImportedBackupJson(rawJson: string): { ok: true; accounts: TotpAccount[] } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawJson);
    const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.accounts) ? parsed.accounts : null;
    if (!list) {
      return { ok: false, error: 'Backup file must contain an array of 2FA accounts.' };
    }

    const validAccounts: TotpAccount[] = [];
    for (const item of list) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Partial<TotpAccount>;
      if (typeof obj.issuer !== 'string' || !obj.issuer.trim()) continue;
      if (typeof obj.secret !== 'string') continue;
      const secretCheck = validateBase32Secret(obj.secret);
      if (!secretCheck.valid) continue;

      validAccounts.push({
        id: typeof obj.id === 'string' && obj.id ? obj.id : `imp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        issuer: obj.issuer.trim(),
        label: typeof obj.label === 'string' ? obj.label.trim() : '',
        secret: normalizeSecret(obj.secret),
        algorithm: obj.algorithm === 'SHA-256' || obj.algorithm === 'SHA-512' ? obj.algorithm : 'SHA-1',
        digits: obj.digits === 8 ? 8 : 6,
        period: typeof obj.period === 'number' && obj.period >= 10 && obj.period <= 120 ? Math.round(obj.period) : 30,
        pinned: Boolean(obj.pinned),
        isDemo: false,
        createdAt: typeof obj.createdAt === 'number' ? obj.createdAt : Date.now(),
      });
    }

    if (validAccounts.length === 0) {
      return { ok: false, error: 'No valid Base32 2FA accounts were found in that file.' };
    }

    return { ok: true, accounts: validAccounts };
  } catch {
    return { ok: false, error: 'Invalid JSON file. Choose a Keypulse JSON backup file.' };
  }
}
