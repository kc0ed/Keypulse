export type TotpAlgorithm = 'SHA-1' | 'SHA-256' | 'SHA-512';

export type Locale = 'zh' | 'en' | 'ja' | 'ko' | 'es';

export interface TotpAccount {
  id: string;
  issuer: string;
  label: string;
  secret: string;
  algorithm: TotpAlgorithm;
  digits: 6 | 8;
  period: number;
  pinned?: boolean;
  isDemo?: boolean;
  createdAt: number;
}

export interface TotpDetails {
  code: string;
  nextCode: string;
  counter: number;
  hmacHex: string;
  offset: number;
  truncatedInt: number;
}

export interface TimeWindowInfo {
  unixSeconds: number;
  counter: number;
  remainingSeconds: number;
  progressRatio: number;
  urgency: 'normal' | 'warning' | 'critical';
}

export type WorkspaceTab = 'one-time' | 'share-link';

export type VisualStyle = 'liquid-glass' | 'classic';

export interface VaultPreferences {
  autoCopyOnSelect: boolean;
  darkMode: boolean;
  visualStyle: VisualStyle;
  locale: Locale | null;
  cacheEnabled: boolean;
}

export type PassStatus = 'ready' | 'used' | 'expired' | 'revoked';

export interface PublicPassInfo {
  id: string;
  serviceName: string;
  customerNote: string;
  digits: 6 | 8;
  period: number;
  maxUses: number;
  usesRemaining: number;
  createdAt: number;
  expiresAt: number;
  status: PassStatus;
}

export interface ClaimedPassCode {
  serviceName: string;
  customerNote: string;
  code: string;
  nextCode: string | null;
  digits: 6 | 8;
  period: number;
  remainingSeconds: number;
  usesRemaining: number;
  maxUses: number;
}

export interface CreatedSharePass {
  pass: PublicPassInfo;
  ownerToken: string;
  shareUrl: string;
}

export interface LookupSessionState {
  rawInput: string;
  serviceName: string;
  accountLabel: string;
  algorithm: TotpAlgorithm;
  digits: 6 | 8;
  period: number;
}
