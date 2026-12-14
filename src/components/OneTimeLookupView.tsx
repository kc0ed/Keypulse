import {
  Check,
  ClipboardPaste,
  Copy,
  ImageUp,
  Link2,
  Maximize2,
  Moon,
  RotateCcw,
  Sun,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type {
  Locale,
  LookupSessionState,
  TotpAlgorithm,
  TotpDetails,
  VisualStyle,
} from '../types/totp';
import { getMessages } from '../utils/i18n';
import { getRemainingCacheMinutes } from '../utils/sessionCache';
import {
  formatTotpCode,
  generateTotpDetails,
  getTimeWindowInfo,
  parseOtpAuthUri,
  validateBase32Secret,
} from '../utils/totp';
import { AdvancedTotpOptions } from './AdvancedTotpOptions';
import { GlassRefractionBackdrop } from './LiquidGlassPrimitives';
import { Switch } from './liquid-glass/controls/Switch';
import { GlassButton } from './liquid-glass/glass-button';
import { GlassCard } from './liquid-glass/glass-card';
import { GlassInput } from './liquid-glass/glass-input';
import { GlassTabs } from './liquid-glass/glass-tabs';

const DARK_SAFE_TAB_HIGHLIGHT =
  'bg-white shadow-xs dark:bg-[#0a6cff] dark:shadow-[0_2px_10px_rgba(10,108,255,0.45)]';

const DARK_GLASS_CARD_OPTICS = {
  dark: {
    tintColor: '#161e2e',
    tint: 0.54,
    borderColor: '#ffffff',
    borderAlpha: 0.28,
  },
};

interface OneTimeLookupViewProps {
  nowMs: number;
  lookupState: LookupSessionState;
  onChangeLookupState: (updater: (prev: LookupSessionState) => LookupSessionState) => void;
  copiedKey: string | null;
  copiedValue: string | null;
  darkMode: boolean;
  visualStyle: VisualStyle;
  locale: Locale;
  cacheEnabled: boolean;
  cacheExpiresAt: number | null;
  onToggleCache: (enabled: boolean) => void;
  onCopyText: (key: string, text: string) => void;
  onToggleDarkMode: (origin?: { x: number; y: number }) => void;
  onChangeVisualStyle: (style: VisualStyle) => void;
  onExpandCode: (payload: {
    serviceName: string;
    label: string;
    code: string;
    nextCode: string;
    digits: 6 | 8;
    period: number;
  }) => void;
  onLiveCodeUpdate?: (payload: {
    serviceName: string;
    label: string;
    code: string;
    nextCode: string;
    digits: 6 | 8;
    period: number;
  }) => void;
  onCreateShareLinkFromKey: (prefill: {
    serviceName: string;
    secret: string;
    algorithm: TotpAlgorithm;
    digits: 6 | 8;
    period: number;
  }) => void;
}

export function OneTimeLookupView({
  nowMs,
  lookupState,
  onChangeLookupState,
  copiedKey,
  copiedValue,
  darkMode,
  visualStyle,
  locale,
  cacheEnabled,
  cacheExpiresAt,
  onToggleCache,
  onCopyText,
  onToggleDarkMode,
  onChangeVisualStyle,
  onExpandCode,
  onLiveCodeUpdate,
  onCreateShareLinkFromKey,
}: OneTimeLookupViewProps) {
  const isGlass = visualStyle === 'liquid-glass';
  const t = getMessages(locale);

  const { rawInput, serviceName, accountLabel, algorithm, digits, period } = lookupState;

  const [uploadError, setUploadError] = useState<string | null>(null);
  const [pasteError, setPasteError] = useState<string | null>(null);
  const [details, setDetails] = useState<TotpDetails | null>(null);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const qrFileInputRef = useRef<HTMLInputElement | null>(null);
  const secretInputRef = useRef<HTMLInputElement | null>(null);

  function focusSecretInput() {
    const el =
      secretInputRef.current ??
      (document.getElementById('onetime-secret-input') as HTMLInputElement | null);
    el?.focus();
  }

  const trimmed = rawInput.trim();
  const isUri = trimmed.toLowerCase().startsWith('otpauth://');

  let parsedSecret = '';
  let inputError: string | null = null;
  let effectiveAlgo = algorithm;
  let effectiveDigits = digits;
  let effectivePeriod = period;
  let effectiveService = serviceName;
  let effectiveLabel = accountLabel;

  if (trimmed) {
    if (isUri) {
      const uriRes = parseOtpAuthUri(trimmed);
      if (uriRes.ok) {
        parsedSecret = uriRes.data.secret;
        effectiveAlgo = uriRes.data.algorithm;
        effectiveDigits = uriRes.data.digits;
        effectivePeriod = uriRes.data.period;
        effectiveService = uriRes.data.issuer;
        effectiveLabel = uriRes.data.label;
      } else {
        inputError = uriRes.error;
      }
    } else {
      const secRes = validateBase32Secret(trimmed);
      if (secRes.valid) {
        parsedSecret = secRes.normalized;
      } else {
        inputError = secRes.error ?? 'Invalid 2FA key.';
      }
    }
  }

  const timeWindow = getTimeWindowInfo(nowMs, effectivePeriod);
  const hasLiveCode = Boolean(details && parsedSecret);

  useEffect(() => {
    let cancelled = false;
    if (!parsedSecret) {
      setDetails(null);
      return;
    }

    generateTotpDetails({
      secret: parsedSecret,
      algorithm: effectiveAlgo,
      digits: effectiveDigits,
      period: effectivePeriod,
      nowMs,
    })
      .then((res) => {
        if (!cancelled) setDetails(res);
      })
      .catch(() => {
        if (!cancelled) setDetails(null);
      });

    return () => {
      cancelled = true;
    };
  }, [parsedSecret, effectiveAlgo, effectiveDigits, effectivePeriod, timeWindow.counter, nowMs]);

  useEffect(() => {
    if (!details || !onLiveCodeUpdate) return;
    onLiveCodeUpdate({
      serviceName: effectiveService || t.liveCodeHeading,
      label: effectiveLabel || '',
      code: details.code,
      nextCode: details.nextCode,
      digits: effectiveDigits,
      period: effectivePeriod,
    });
  }, [details?.code, details?.nextCode, effectiveService, effectiveLabel, effectiveDigits, effectivePeriod]);

  // Press C to copy active code, or Ctrl+V an image screenshot anywhere to scan QR
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key.toLowerCase() === 'c' && details?.code) {
        e.preventDefault();
        onCopyText('onetime-main', details.code);
      }
    };

    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            handleQrUpload(file);
            return;
          }
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('paste', onPaste);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('paste', onPaste);
    };
  }, [details, onCopyText]);

  function handleSecretChange(nextValue: string) {
    setUploadError(null);
    setPasteError(null);
    onChangeLookupState((prev) => ({
      ...prev,
      rawInput: nextValue,
      serviceName: nextValue.trim() ? prev.serviceName : '',
      accountLabel: nextValue.trim() ? prev.accountLabel : '',
    }));
  }

  async function handleClipboardPaste() {
    setPasteError(null);
    setUploadError(null);
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.readText !== 'function') {
        focusSecretInput();
        setPasteError(t.pasteUnsupported);
        return;
      }
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        focusSecretInput();
        setPasteError(t.pasteEmpty);
        return;
      }
      handleSecretChange(text.trim());
    } catch {
      focusSecretInput();
      setPasteError(t.pasteBlocked);
    }
  }

  async function handleQrUpload(file: File) {
    setUploadError(null);
    setPasteError(null);
    try {
      const { decodeQrFromImageFile } = await import('../utils/qrImage');
      const decoded = await decodeQrFromImageFile(file);
      const parsed = parseOtpAuthUri(decoded);
      if (parsed.ok) {
        onChangeLookupState((prev) => ({
          ...prev,
          rawInput: parsed.data.secret,
          serviceName: parsed.data.issuer,
          accountLabel: parsed.data.label,
          algorithm: parsed.data.algorithm,
          digits: parsed.data.digits,
          period: parsed.data.period,
        }));
      } else {
        onChangeLookupState((prev) => ({
          ...prev,
          rawInput: decoded,
          serviceName: '',
          accountLabel: '',
        }));
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : t.qrReadError);
    }
  }

  function handleClear() {
    setUploadError(null);
    setPasteError(null);
    setDetails(null);
    onChangeLookupState((prev) => ({
      ...prev,
      rawInput: '',
      serviceName: '',
      accountLabel: '',
    }));
    focusSecretInput();
  }

  const placeholderDigits = effectiveDigits === 8 ? '--------' : '------';
  const [firstHalf, secondHalf] = formatTotpCode(hasLiveCode ? details!.code : placeholderDigits);
  const [nextFirst, nextSecond] = formatTotpCode(hasLiveCode ? details!.nextCode : placeholderDigits);
  const nextFormatted = `${nextFirst} ${nextSecond}`;

  const isMainCopied = copiedKey === 'onetime-main';
  const isNextCopied = copiedKey === 'onetime-next';

  const urgencyBarColor = !hasLiveCode
    ? 'bg-slate-300 dark:bg-slate-700'
    : timeWindow.urgency === 'critical'
      ? 'bg-red-600 dark:bg-red-500'
      : timeWindow.urgency === 'warning'
        ? 'bg-amber-500 dark:bg-amber-400'
        : 'bg-emerald-600 dark:bg-emerald-500';

  const urgencyTextColor = !hasLiveCode
    ? 'text-slate-500 dark:text-slate-400'
    : timeWindow.urgency === 'critical'
      ? 'text-red-700 dark:text-red-400'
      : timeWindow.urgency === 'warning'
        ? 'text-amber-700 dark:text-amber-400'
        : 'text-emerald-700 dark:text-emerald-400';

  const urgencyStatusLabel = !hasLiveCode
    ? t.waitingForKey(effectivePeriod)
    : timeWindow.urgency === 'critical'
      ? t.expiringNow(timeWindow.remainingSeconds)
      : timeWindow.urgency === 'warning'
        ? t.renewingSoon(timeWindow.remainingSeconds)
        : t.secondsRemaining(timeWindow.remainingSeconds);

  const remainingCacheMins = getRemainingCacheMinutes(cacheExpiresAt, nowMs);

  const inputSection = (
    <div className={isGlass ? 'p-4 sm:px-6 sm:py-4' : 'border-b border-slate-200 p-4 sm:px-7 sm:py-5 dark:border-slate-800'}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor="onetime-secret-input"
          className="text-sm font-semibold text-slate-900 dark:text-slate-100"
        >
          {t.secretKeyLabel}
        </label>
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <button
            type="button"
            onClick={() => {
              setUploadError(null);
              setPasteError(null);
              onChangeLookupState((prev) => ({
                ...prev,
                rawInput: 'JBSWY3DPEHPK3PXP',
                serviceName: locale === 'zh' ? '示例账号' : 'Example Account',
                accountLabel: locale === 'zh' ? '临时演示' : 'demo',
              }));
            }}
            className="font-semibold text-blue-700 hover:underline dark:text-blue-400"
          >
            {t.tryExampleKey}
          </button>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
          <button
            type="button"
            onClick={() => qrFileInputRef.current?.click()}
            className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
          >
            <ImageUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.uploadQr}</span>
          </button>
          <input
            ref={qrFileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                handleQrUpload(file);
                e.target.value = '';
              }
            }}
          />
        </div>
      </div>

      {/* Uniform 48px (size="lg") control row with >= 10px gap */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        {isGlass ? (
          <>
            <GlassInput
              id="onetime-secret-input"
              size="lg"
              value={rawInput}
              onValueChange={handleSecretChange}
              clearable
              clearLabel={t.clearSecretLabel}
              aria-invalid={Boolean(inputError)}
              placeholder={t.secretPlaceholder}
              spellCheck={false}
              autoComplete="off"
              className="w-full sm:flex-1"
              inputClassName="font-mono text-sm"
            />
            <GlassButton
              material="clear"
              size="lg"
              icon={<ClipboardPaste aria-hidden="true" />}
              iconPosition="start"
              onClick={handleClipboardPaste}
              className="shrink-0"
            >
              {t.pasteKey}
            </GlassButton>
          </>
        ) : (
          <>
            <div className="relative flex-1">
              <input
                ref={secretInputRef}
                id="onetime-secret-input"
                type="text"
                value={rawInput}
                onChange={(e) => handleSecretChange(e.target.value)}
                placeholder={t.secretPlaceholder}
                spellCheck={false}
                autoComplete="off"
                className="h-11 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 pr-10 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500"
              />
              {rawInput && (
                <button
                  type="button"
                  onClick={handleClear}
                  aria-label={t.clearSecretLabel}
                  title={t.clearSecretLabel}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleClipboardPaste}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ClipboardPaste className="h-4 w-4" aria-hidden="true" />
              <span>{t.pasteKey}</span>
            </button>
          </>
        )}
      </div>

      {(inputError || uploadError || pasteError) && (
        <p role="alert" className="mt-2 text-xs font-medium text-red-700 dark:text-red-400">
          {uploadError ?? pasteError ?? inputError}
        </p>
      )}

      <div className="mt-3">
        <AdvancedTotpOptions
          idPrefix="onetime"
          isGlass={isGlass}
          locale={locale}
          algorithm={effectiveAlgo}
          digits={effectiveDigits}
          period={effectivePeriod}
          disabled={isUri}
          followRootRef={rootRef}
          onChange={(next) => {
            if (!isUri) {
              onChangeLookupState((p) => ({
                ...p,
                algorithm: next.algorithm,
                digits: next.digits,
                period: next.period,
              }));
            }
          }}
          trailingAction={
            parsedSecret ? (
              <button
                type="button"
                onClick={() =>
                  onCreateShareLinkFromKey({
                    serviceName: effectiveService,
                    secret: parsedSecret,
                    algorithm: effectiveAlgo,
                    digits: effectiveDigits,
                    period: effectivePeriod,
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline dark:text-blue-400"
              >
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.turnIntoOneTimeLink}</span>
              </button>
            ) : undefined
          }
        />
      </div>
    </div>
  );

  const liveStageBody = (
    <div
      className={`${isGlass ? 'p-5 sm:px-7 sm:py-5' : 'p-4 sm:px-7 sm:py-6'} select-none`}
      data-testid="live-code-stage"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-slate-600 dark:text-slate-300">
          <span className="font-display text-base font-bold text-slate-950 dark:text-white">
            {hasLiveCode ? effectiveService || t.liveCodeHeading : t.liveCodeHeading}
          </span>
          {hasLiveCode && effectiveLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span>{effectiveLabel}</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>{t.digitsSuffix(effectiveDigits)}</span>
        </div>

        {isGlass ? (
          <GlassButton
            material="clear"
            size="sm"
            icon={<Maximize2 aria-hidden="true" />}
            iconPosition="start"
            disabled={!hasLiveCode}
            onClick={() => {
              if (!details) return;
              onExpandCode({
                serviceName: effectiveService || t.liveCodeHeading,
                label: effectiveLabel || '',
                code: details.code,
                nextCode: details.nextCode,
                digits: effectiveDigits,
                period: effectivePeriod,
              });
            }}
            aria-label={t.expandFullScreen}
          >
            {t.expandFullScreen}
          </GlassButton>
        ) : (
          <button
            type="button"
            disabled={!hasLiveCode}
            onClick={() => {
              if (!details) return;
              onExpandCode({
                serviceName: effectiveService || t.liveCodeHeading,
                label: effectiveLabel || '',
                code: details.code,
                nextCode: details.nextCode,
                digits: effectiveDigits,
                period: effectivePeriod,
              });
            }}
            aria-label={t.expandFullScreen}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.expandFullScreen}</span>
          </button>
        )}
      </div>

      {/* MONUMENTAL CLICK-TO-COPY CODE SURFACE (select-none prevents awkward blue text highlight!) */}
      <button
        type="button"
        onClick={() => {
          if (hasLiveCode && details) {
            onCopyText('onetime-main', details.code);
          } else {
            focusSecretInput();
          }
        }}
        data-testid="giant-code-button"
        aria-label={
          hasLiveCode && details ? `${t.copyCode} ${details.code}` : t.pasteAbovePrompt
        }
        className={
          isGlass
            ? `group flex w-full flex-col items-center justify-center rounded-[22px] border px-4 py-6 sm:py-8 [@media(max-height:500px)]:py-4 transition-all duration-150 select-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/30 active:scale-[0.99] ${
                !hasLiveCode
                  ? 'border-black/8 bg-white/45 hover:bg-white/60 dark:border-white/15 dark:bg-white/5 dark:hover:bg-white/10'
                  : isMainCopied
                    ? 'border-emerald-500/70 bg-emerald-50/75 dark:border-emerald-400/55 dark:bg-emerald-950/45'
                    : 'border-black/8 bg-white/55 hover:bg-white/75 dark:border-white/18 dark:bg-black/30 dark:hover:bg-black/45'
              }`
            : `group flex w-full flex-col items-center justify-center rounded-2xl border-2 px-4 py-7 sm:py-10 transition-all duration-150 select-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-600/30 active:scale-[0.995] ${
                !hasLiveCode
                  ? 'border-dashed border-slate-300 bg-slate-50/70 hover:border-blue-400 dark:border-slate-700 dark:bg-slate-950/60 dark:hover:border-blue-500'
                  : isMainCopied
                    ? 'border-emerald-500 bg-emerald-50/75 dark:border-emerald-500 dark:bg-emerald-950/35'
                    : 'border-slate-200 bg-slate-50/75 hover:border-blue-500 hover:bg-blue-50/40 dark:border-slate-700 dark:bg-slate-950/80 dark:hover:border-blue-500 dark:hover:bg-blue-950/25'
              }`
        }
      >
        <div
          data-testid="giant-code-digits"
          className={`totp-digit-display flex items-center justify-center gap-4 sm:gap-7 font-bold leading-none tracking-tight select-none ${
            !hasLiveCode
              ? isGlass
                ? 'text-slate-400/80 dark:text-slate-500/70'
                : 'text-slate-300 dark:text-slate-700'
              : isMainCopied
                ? 'text-emerald-900 dark:text-emerald-200'
                : 'text-slate-950 dark:text-white'
          }`}
          style={{
            fontSize:
              effectiveDigits === 8
                ? 'clamp(2.2rem, 7.5vw, 5.4rem)'
                : 'clamp(2.85rem, 11.5vw, 7rem)',
          }}
        >
          <span>{firstHalf}</span>
          <span
            aria-hidden="true"
            className="h-8 w-1 rounded-full bg-slate-400/45 sm:h-12 dark:bg-white/20"
          />
          <span>{secondHalf}</span>
        </div>

        <div className="mt-3.5 flex items-center gap-2 text-xs sm:text-sm font-medium">
          {!hasLiveCode ? (
            <span className="text-slate-600 dark:text-slate-300">{t.pasteAbovePrompt}</span>
          ) : isMainCopied ? (
            <span
              role="status"
              aria-live="polite"
              className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>{t.copiedToClipboard(copiedValue ?? details?.code ?? '')}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-slate-600 transition-colors group-hover:text-blue-700 dark:text-slate-300 dark:group-hover:text-blue-300">
              <Copy className="h-4 w-4" aria-hidden="true" />
              <span>{t.clickDigitsToCopy}</span>
            </span>
          )}
        </div>
      </button>

      {/* Smooth Countdown Bar */}
      <div className="mt-4">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
          <span className={`font-semibold tabular-nums ${urgencyTextColor}`}>
            {urgencyStatusLabel}
          </span>
          <span className="text-xs text-slate-600 tabular-nums dark:text-slate-300">
            {t.nextCodeLabel}{' '}
            <strong className="totp-digit-display font-semibold text-slate-900 dark:text-white">
              {nextFormatted}
            </strong>
          </span>
        </div>

        <div
          role="progressbar"
          aria-label={t.secondsRemaining(timeWindow.remainingSeconds)}
          aria-valuemin={0}
          aria-valuemax={effectivePeriod}
          aria-valuenow={hasLiveCode ? timeWindow.remainingSeconds : 0}
          className={`h-2.5 w-full overflow-hidden rounded-full ${
            isGlass ? 'bg-slate-900/10 dark:bg-white/15' : 'bg-slate-200 dark:bg-slate-800'
          }`}
        >
          <div
            className={`h-full rounded-full transition-transform duration-200 ease-linear origin-left ${urgencyBarColor}`}
            style={{ transform: `scaleX(${hasLiveCode ? timeWindow.progressRatio : 0})` }}
          />
        </div>
      </div>

      {/* Primary Copy Code & Copy Next Row */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {isGlass ? (
          <>
            <GlassButton
              material="tinted"
              size="lg"
              tempo="quick"
              pull={false}
              disabled={!hasLiveCode}
              icon={isMainCopied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
              iconPosition="start"
              onClick={() => {
                if (details) onCopyText('onetime-main', details.code);
              }}
              className={`w-full sm:col-span-2 ${
                isMainCopied ? 'bg-emerald-600 text-white' : 'bg-[#0a6cff] text-white'
              }`}
            >
              {isMainCopied ? t.copiedCode : t.copyCode}
            </GlassButton>

            <GlassButton
              material={isNextCopied ? 'tinted' : 'clear'}
              size="lg"
              tempo="quick"
              pull={false}
              disabled={!hasLiveCode}
              icon={isNextCopied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
              iconPosition="start"
              onClick={() => {
                if (details) onCopyText('onetime-next', details.nextCode);
              }}
              className={`w-full ${isNextCopied ? 'bg-emerald-600 text-white' : 'text-slate-900 dark:text-white'}`}
            >
              {isNextCopied ? t.copiedNext : t.copyNext}
            </GlassButton>
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={!hasLiveCode}
              onClick={() => {
                if (details) onCopyText('onetime-main', details.code);
              }}
              className={`sm:col-span-2 inline-flex h-12 items-center justify-center gap-2 rounded-xl px-6 text-base font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-45 dark:focus-visible:ring-offset-slate-900 ${
                isMainCopied
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'bg-blue-700 text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500'
              }`}
            >
              {isMainCopied ? <Check className="h-5 w-5" aria-hidden="true" /> : <Copy className="h-5 w-5" aria-hidden="true" />}
              <span>{isMainCopied ? t.copiedCode : t.copyCode}</span>
            </button>

            <button
              type="button"
              disabled={!hasLiveCode}
              onClick={() => {
                if (details) onCopyText('onetime-next', details.nextCode);
              }}
              className={`inline-flex h-12 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-45 ${
                isNextCopied
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:border-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              {isNextCopied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
              <span>{isNextCopied ? t.copiedNext : hasLiveCode ? t.copyNextWithCode(nextFormatted) : t.copyNext}</span>
            </button>
          </>
        )}
      </div>
    </div>
  );

  const utilityFooter = (
    <div
      className={
        isGlass
          ? 'lg-glass-panel flex flex-col gap-3 rounded-[22px] px-4 py-3 text-xs text-slate-600 md:flex-row md:items-center md:justify-between md:rounded-full md:px-5 md:py-2.5 dark:text-slate-300'
          : 'flex flex-col gap-3 border-t border-slate-200 px-4 py-3.5 text-xs text-slate-600 md:flex-row md:items-center md:justify-between md:px-7 dark:border-slate-800 dark:text-slate-400'
      }
    >
      <div className="flex flex-nowrap items-center justify-between gap-2.5 md:justify-start md:gap-3">
        {isGlass ? (
          <>
            <GlassTabs
              aria-label="Visual edition"
              size="sm"
              value={visualStyle}
              onValueChange={onChangeVisualStyle}
              highlightClassName={DARK_SAFE_TAB_HIGHLIGHT}
              options={[
                { value: 'liquid-glass', label: t.editionLiquidGlass },
                { value: 'classic', label: t.editionClassic },
              ]}
            />

            <GlassButton
              key={darkMode ? 'theme-toggle-dark' : 'theme-toggle-light'}
              material="clear"
              size="sm"
              tempo="quick"
              pull={false}
              icon={darkMode ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
              iconPosition="start"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                onToggleDarkMode({
                  x: rect.left + rect.width / 2,
                  y: rect.top + rect.height / 2,
                });
              }}
              className="dark:[--glass-tint:#1b2436]"
            >
              <span>{darkMode ? t.lightTheme : t.darkTheme}</span>
            </GlassButton>
          </>
        ) : (
          <>
            <div
              role="group"
              aria-label="Visual edition"
              className="inline-flex items-center gap-0.5 rounded-full border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-800 dark:bg-slate-950"
            >
              <button
                type="button"
                onClick={() => onChangeVisualStyle('liquid-glass')}
                aria-pressed={false}
                className="rounded-full px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap dark:text-slate-400 dark:hover:text-slate-100"
              >
                {t.editionLiquidGlass}
              </button>
              <button
                type="button"
                onClick={() => onChangeVisualStyle('classic')}
                aria-pressed={true}
                className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-slate-900 shadow-xs whitespace-nowrap dark:bg-slate-800 dark:text-white"
              >
                {t.editionClassic}
              </button>
            </div>

            <button
              type="button"
              onClick={() => onToggleDarkMode()}
              className="inline-flex items-center gap-1.5 font-medium text-slate-700 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded px-1.5 py-0.5 dark:text-slate-300 dark:hover:text-white"
            >
              {darkMode ? (
                <>
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.lightTheme}</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.darkTheme}</span>
                </>
              )}
            </button>
          </>
        )}
      </div>

      {/* 30-Minute Timed Cache Toggle (Official Liquid Glass Switch in Glass mode) */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/6 pt-2.5 md:justify-end md:border-t-0 md:pt-0 dark:border-white/10">
        {isGlass ? (
          <Switch
            size="sm"
            checked={cacheEnabled}
            onChange={onToggleCache}
            theme={darkMode ? 'dark' : 'light'}
            color="#0a6cff"
            label={t.remember30Min}
          />
        ) : (
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={cacheEnabled}
              onChange={(e) => onToggleCache(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
            />
            <span>{t.remember30Min}</span>
          </label>
        )}

        <span className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
          {cacheEnabled
            ? rawInput.trim() && remainingCacheMins > 0
              ? t.cacheActiveHint(remainingCacheMins)
              : t.cacheActiveHint(30)
            : t.cacheOffHint}
        </span>
      </div>
    </div>
  );

  return (
    <div ref={rootRef} className="mx-auto max-w-4xl">
      {/* Compact First-Screen Heading */}
      <div className="mb-3.5 flex flex-col gap-1 sm:mb-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-2">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
          {t.homeTitle}
        </h1>
        <p className="text-xs text-slate-500 sm:text-sm dark:text-slate-400">
          {t.homeSubtitle}
        </p>
      </div>

      {isGlass ? (
        <div className="space-y-5 sm:space-y-4">
          <div className="lg-glass-panel rounded-[24px]">
            {inputSection}
          </div>

          <section aria-label={t.liveCodeHeading} className="relative isolate">
            <GlassRefractionBackdrop active={hasLiveCode} copied={isMainCopied} />
            <GlassCard className="w-full" blur={4} optics={DARK_GLASS_CARD_OPTICS}>
              {liveStageBody}
            </GlassCard>
          </section>

          {utilityFooter}
        </div>
      ) : (
        <section
          aria-label={t.liveCodeHeading}
          className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
        >
          {inputSection}
          {liveStageBody}
          {utilityFooter}
        </section>
      )}
    </div>
  );
}
