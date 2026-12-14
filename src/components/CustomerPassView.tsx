import { ArrowLeft, Check, Copy, Lock, Maximize2, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ClaimedPassCode, Locale, PublicPassInfo, VisualStyle } from '../types/totp';
import { getMessages } from '../utils/i18n';
import { formatTotpCode, getIssuerMonogram } from '../utils/totp';
import { GlassRefractionBackdrop } from './LiquidGlassPrimitives';
import { GlassButton } from './liquid-glass/glass-button';
import { GlassCard } from './liquid-glass/glass-card';
import { GlassSlideToConfirm } from './liquid-glass/glass-slide-to-confirm';

interface CustomerPassViewProps {
  passId: string;
  visualStyle: VisualStyle;
  locale: Locale;
  copiedKey: string | null;
  copiedValue: string | null;
  onCopyText: (key: string, text: string) => void;
  onExitPassView: () => void;
  onExpandClaimedCode: (payload: {
    serviceName: string;
    label: string;
    code: string;
    nextCode: string;
    digits: 6 | 8;
    period: number;
  }) => void;
}

function formatExpiryRelative(expiresAt: number, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((expiresAt - nowMs) / 1000));
  if (diffSec < 60) return `${diffSec}s`;
  const mins = Math.ceil(diffSec / 60);
  if (mins < 60) return `${mins}m`;
  const hours = Math.round((mins / 60) * 10) / 10;
  return `${hours}h`;
}

export function CustomerPassView({
  passId,
  visualStyle,
  locale,
  copiedKey,
  copiedValue,
  onCopyText,
  onExitPassView,
  onExpandClaimedCode,
}: CustomerPassViewProps) {
  const isGlass = visualStyle === 'liquid-glass';
  const t = getMessages(locale);

  const [loading, setLoading] = useState(true);
  const [passInfo, setPassInfo] = useState<PublicPassInfo | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [claimed, setClaimed] = useState<ClaimedPassCode | null>(null);
  const [claimedAtMs, setClaimedAtMs] = useState<number>(0);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFetchError(null);
    setClaimed(null);
    setClaimError(null);

    fetch(`/api/passes/${encodeURIComponent(passId)}`)
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (!active) return;
        if (!res.ok) {
          setPassInfo(null);
          setFetchError(body.error ?? t.passUnavailableTitle);
          return;
        }
        setPassInfo(body.pass);
      })
      .catch(() => {
        if (active) setFetchError(t.passUnavailableTitle);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [passId]);

  async function handleClaim() {
    setClaiming(true);
    setClaimError(null);
    try {
      const res = await fetch(`/api/passes/${encodeURIComponent(passId)}/claim`, {
        method: 'POST',
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const message = body.error ?? t.passUnavailableTitle;
        setClaimError(message);
        if (body.code === 'used' || body.code === 'expired' || body.code === 'revoked') {
          setPassInfo((prev) => (prev ? { ...prev, status: body.code, usesRemaining: 0 } : prev));
        }
        throw new Error(message);
      }
      const claimedData: ClaimedPassCode = body.claimed;
      setClaimed(claimedData);
      setClaimedAtMs(Date.now());
      setPassInfo((prev) =>
        prev
          ? {
              ...prev,
              usesRemaining: claimedData.usesRemaining,
              status: claimedData.usesRemaining === 0 ? 'used' : 'ready',
            }
          : prev,
      );
      // Auto-copy revealed code for instant pasting
      onCopyText(`pass-main-${passId}`, claimedData.code);
    } catch (err) {
      if (!(err instanceof Error) || !claimError) {
        setClaimError(
          err instanceof Error && err.message ? err.message : t.passUnavailableTitle,
        );
      }
      throw err;
    } finally {
      setClaiming(false);
    }
  }

  const elapsedSec = claimed ? (nowMs - claimedAtMs) / 1000 : 0;
  const remainingRaw = claimed ? claimed.remainingSeconds - elapsedSec : 0;
  const currentExpired = claimed !== null && remainingRaw <= 0;

  const showingNextFallback = currentExpired && Boolean(claimed?.nextCode);
  const activeDisplayCode = showingNextFallback
    ? (claimed?.nextCode ?? '------')
    : (claimed?.code ?? '------');
  const activeRemainingSec = claimed
    ? showingNextFallback
      ? Math.max(0, Math.ceil(claimed.period + remainingRaw))
      : Math.max(0, Math.ceil(remainingRaw))
    : 0;
  const activeProgress = claimed
    ? Math.min(1, Math.max(0, activeRemainingSec / claimed.period))
    : 0;

  const isCodeFullyExpired = claimed !== null && activeRemainingSec <= 0;
  const [firstHalf, secondHalf] = formatTotpCode(activeDisplayCode);
  const isMainCopied = copiedKey === `pass-main-${passId}`;
  const isNextCopied = copiedKey === `pass-next-${passId}`;

  const barColor =
    activeRemainingSec <= 5
      ? 'bg-red-600 dark:bg-red-500'
      : activeRemainingSec <= 10
        ? 'bg-amber-500 dark:bg-amber-400'
        : 'bg-emerald-600 dark:bg-emerald-500';

  const wrapCard = (
    content: React.ReactNode,
    options?: { backdropActive?: boolean; copied?: boolean },
  ) =>
    isGlass ? (
      <div className="relative isolate select-none">
        <GlassRefractionBackdrop active={options?.backdropActive} copied={options?.copied} />
        <GlassCard
          className="w-full select-none"
          blur={4}
          optics={{ dark: { tintColor: '#161e2e', tint: 0.54, borderColor: '#ffffff', borderAlpha: 0.28 } }}
        >
          {content}
        </GlassCard>
      </div>
    ) : (
      <div className="rounded-2xl border border-slate-200 bg-white select-none dark:border-slate-800 dark:bg-slate-900">
        {content}
      </div>
    );

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl py-12 text-center">
        {wrapCard(
          <div className="p-10">
            <p className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              {t.checkingPass}
            </p>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t.checkingPassSub}</p>
          </div>,
        )}
      </div>
    );
  }

  if (fetchError || !passInfo) {
    return (
      <div className="mx-auto max-w-2xl py-10">
        {wrapCard(
          <section className="p-8 text-center sm:p-10">
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
              {t.passUnavailableTitle}
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              {fetchError ?? t.passUnavailableTitle}
            </p>
            <div className="mt-6 flex justify-center">
              {isGlass ? (
                <GlassButton
                  material="tinted"
                  size="lg"
                  icon={<ArrowLeft aria-hidden="true" />}
                  iconPosition="start"
                  onClick={onExitPassView}
                  className="bg-[#0a6cff] text-white"
                >
                  {t.goToGenerator}
                </GlassButton>
              ) : (
                <button
                  type="button"
                  onClick={onExitPassView}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>{t.goToGenerator}</span>
                </button>
              )}
            </div>
          </section>,
        )}
      </div>
    );
  }

  if (claimed) {
    const [nextFirst, nextSecond] = claimed.nextCode ? formatTotpCode(claimed.nextCode) : ['', ''];
    const nextFormatted = `${nextFirst} ${nextSecond}`;

    return (
      <div data-testid="customer-pass-view" className="mx-auto max-w-3xl">
        {wrapCard(
          <section aria-label={claimed.serviceName}>
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/70 px-5 py-5 sm:px-8 dark:border-white/10">
              <div className="flex items-center gap-4 min-w-0">
                <div
                  aria-hidden="true"
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-900 font-display text-base font-bold text-white dark:bg-white dark:text-slate-950"
                >
                  {getIssuerMonogram(claimed.serviceName)}
                </div>
                <div className="min-w-0">
                  <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-950 truncate sm:text-3xl dark:text-white">
                    {claimed.serviceName}
                  </h1>
                  <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
                    {claimed.usesRemaining === 0
                      ? t.claimedSubtitleUsed
                      : t.claimedSubtitleLeft(claimed.usesRemaining)}
                  </p>
                </div>
              </div>

              {!isCodeFullyExpired && (
                isGlass ? (
                  <GlassButton
                    material="clear"
                    size="sm"
                    icon={<Maximize2 aria-hidden="true" />}
                    iconPosition="start"
                    onClick={() =>
                      onExpandClaimedCode({
                        serviceName: claimed.serviceName,
                        label: claimed.customerNote || t.oneTimePassBadge,
                        code: activeDisplayCode,
                        nextCode: claimed.nextCode ?? activeDisplayCode,
                        digits: claimed.digits,
                        period: claimed.period,
                      })
                    }
                    aria-label={t.expandCodeShort}
                  >
                    {t.expandCodeShort}
                  </GlassButton>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      onExpandClaimedCode({
                        serviceName: claimed.serviceName,
                        label: claimed.customerNote || t.oneTimePassBadge,
                        code: activeDisplayCode,
                        nextCode: claimed.nextCode ?? activeDisplayCode,
                        digits: claimed.digits,
                        period: claimed.period,
                      })
                    }
                    aria-label={t.expandCodeShort}
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.expandCodeShort}</span>
                  </button>
                )
              )}
            </div>

            <div className="p-5 sm:p-8">
              {claimed.customerNote && (
                <p className="mb-5 rounded-xl bg-white/60 px-4 py-3 text-sm text-slate-700 dark:bg-white/5 dark:text-slate-300">
                  {t.senderNoteLabel}{' '}
                  <strong className="font-semibold text-slate-950 dark:text-white">
                    {claimed.customerNote}
                  </strong>
                </p>
              )}

              <button
                type="button"
                disabled={isCodeFullyExpired}
                onClick={() => onCopyText(`pass-main-${passId}`, activeDisplayCode)}
                data-testid="claimed-giant-code"
                aria-label={`${t.copyCode} ${activeDisplayCode}`}
                className={
                  isGlass
                    ? `group flex w-full flex-col items-center justify-center rounded-[22px] border px-4 py-10 sm:py-12 transition-all select-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/30 disabled:cursor-not-allowed disabled:opacity-60 ${
                        isMainCopied
                          ? 'border-emerald-500/70 bg-emerald-50/75 dark:border-emerald-400/55 dark:bg-emerald-950/45'
                          : 'border-black/8 bg-white/55 hover:bg-white/75 dark:border-white/18 dark:bg-black/30 dark:hover:bg-black/45'
                      }`
                    : `group flex w-full flex-col items-center justify-center rounded-2xl border-2 px-4 py-10 sm:py-14 transition-all select-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-600/30 disabled:cursor-not-allowed disabled:opacity-60 ${
                        isMainCopied
                          ? 'border-emerald-500 bg-emerald-50/75 dark:border-emerald-500 dark:bg-emerald-950/35'
                          : 'border-slate-200 bg-slate-50/75 hover:border-blue-500 hover:bg-blue-50/40 dark:border-slate-700 dark:bg-slate-950/80 dark:hover:border-blue-500'
                      }`
                }
              >
                <div
                  className={`totp-digit-display flex items-center justify-center gap-4 sm:gap-8 font-bold leading-none tracking-tight select-none ${
                    isMainCopied ? 'text-emerald-900 dark:text-emerald-200' : 'text-slate-950 dark:text-white'
                  }`}
                  style={{
                    fontSize:
                      claimed.digits === 8
                        ? 'clamp(2.6rem, 7.5vw, 6.2rem)'
                        : 'clamp(3.6rem, 11vw, 8.75rem)',
                  }}
                >
                  <span>{firstHalf}</span>
                  <span aria-hidden="true" className="h-9 w-1 rounded-full bg-slate-400/45 sm:h-14 dark:bg-white/20" />
                  <span>{secondHalf}</span>
                </div>

                <div className="mt-6 text-sm font-medium">
                  {isCodeFullyExpired ? (
                    <span className="text-red-700 dark:text-red-400">{t.codeWindowExpired}</span>
                  ) : isMainCopied ? (
                    <span
                      role="status"
                      aria-live="polite"
                      className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300"
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                      <span>{t.copiedToClipboard(copiedValue ?? activeDisplayCode)}</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-slate-600 group-hover:text-blue-700 dark:text-slate-300 dark:group-hover:text-blue-300">
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      <span>{t.clickDigitsToCopy}</span>
                    </span>
                  )}
                </div>
              </button>

              <div className="mt-6">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm tabular-nums">
                  <span
                    className={`font-semibold ${
                      isCodeFullyExpired || activeRemainingSec <= 5
                        ? 'text-red-700 dark:text-red-400'
                        : activeRemainingSec <= 10
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {isCodeFullyExpired
                      ? t.codeExpiredAskSender
                      : showingNextFallback
                        ? t.remainingSwitchedNext(activeRemainingSec)
                        : t.secondsRemaining(activeRemainingSec)}
                  </span>
                  {claimed.nextCode && !showingNextFallback && (
                    <span className="text-xs text-slate-600 dark:text-slate-300">
                      {t.backupNextReady}{' '}
                      <strong className="totp-digit-display text-slate-900 dark:text-white">
                        {nextFormatted}
                      </strong>
                    </span>
                  )}
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/15">
                  <div
                    className={`h-full rounded-full transition-transform duration-200 ease-linear origin-left ${barColor}`}
                    style={{ transform: `scaleX(${activeProgress})` }}
                  />
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                {isGlass ? (
                  <>
                    <GlassButton
                      material="tinted"
                      size="lg"
                      tempo="quick"
                      pull={false}
                      disabled={isCodeFullyExpired}
                      icon={isMainCopied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                      iconPosition="start"
                      onClick={() => onCopyText(`pass-main-${passId}`, activeDisplayCode)}
                      className={`w-full sm:flex-1 ${
                        isMainCopied ? 'bg-emerald-600 text-white' : 'bg-[#0a6cff] text-white'
                      }`}
                    >
                      {isMainCopied ? t.copiedCode : t.copyCode}
                    </GlassButton>

                    {claimed.nextCode && !showingNextFallback && (
                      <GlassButton
                        material={isNextCopied ? 'tinted' : 'clear'}
                        size="lg"
                        tempo="quick"
                        pull={false}
                        icon={isNextCopied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                        iconPosition="start"
                        onClick={() => onCopyText(`pass-next-${passId}`, claimed.nextCode!)}
                        className={`w-full sm:w-auto ${isNextCopied ? 'bg-emerald-600 text-white' : 'text-slate-900 dark:text-white'}`}
                      >
                        {isNextCopied ? t.copiedNext : t.copyNext}
                      </GlassButton>
                    )}

                    {claimed.usesRemaining > 0 && isCodeFullyExpired && (
                      <GlassButton
                        material="tinted"
                        size="lg"
                        onClick={() => {
                          handleClaim().catch(() => {});
                        }}
                        disabled={claiming}
                        className="w-full sm:w-auto bg-[#0a6cff] text-white"
                      >
                        {claiming ? t.revealingCode : t.getNextCodeBtn(claimed.usesRemaining)}
                      </GlassButton>
                    )}
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={isCodeFullyExpired}
                      onClick={() => onCopyText(`pass-main-${passId}`, activeDisplayCode)}
                      className={`w-full sm:flex-1 inline-flex h-12 items-center justify-center gap-2.5 rounded-xl px-6 text-base font-bold transition-colors whitespace-nowrap disabled:opacity-50 ${
                        isMainCopied
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                          : 'bg-blue-700 text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500'
                      }`}
                    >
                      {isMainCopied ? <Check className="h-5 w-5" /> : <Copy className="h-5 w-5" />}
                      <span>{isMainCopied ? t.copiedCode : t.copyCode}</span>
                    </button>

                    {claimed.nextCode && !showingNextFallback && (
                      <button
                        type="button"
                        onClick={() => onCopyText(`pass-next-${passId}`, claimed.nextCode!)}
                        className="w-full sm:w-auto inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        {isNextCopied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                        <span>{isNextCopied ? t.copiedNext : t.copyNextWithCode(nextFormatted)}</span>
                      </button>
                    )}

                    {claimed.usesRemaining > 0 && isCodeFullyExpired && (
                      <button
                        type="button"
                        onClick={() => {
                          handleClaim().catch(() => {});
                        }}
                        disabled={claiming}
                        className="inline-flex h-14 items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 text-sm font-semibold text-white hover:bg-slate-800 whitespace-nowrap dark:bg-slate-100 dark:text-slate-900"
                      >
                        <span>{claiming ? t.revealingCode : t.getNextCodeBtn(claimed.usesRemaining)}</span>
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 px-5 py-3.5 text-xs text-slate-600 sm:px-8 dark:border-white/10 dark:text-slate-300">
              <span>
                {claimed.usesRemaining === 0
                  ? t.oneTimeComplete
                  : t.usesStillRemaining(claimed.usesRemaining, claimed.maxUses)}
              </span>
              <button
                type="button"
                onClick={onExitPassView}
                className="font-medium text-blue-700 hover:underline dark:text-blue-400"
              >
                {t.open2faHome}
              </button>
            </div>
          </section>,
          { backdropActive: true, copied: isMainCopied },
        )}
      </div>
    );
  }

  if (passInfo.status !== 'ready') {
    const title =
      passInfo.status === 'used'
        ? t.passUsedTitle
        : passInfo.status === 'revoked'
          ? t.passRevokedTitle
          : t.passExpiredTitle;

    const subtitle =
      passInfo.status === 'used'
        ? t.passUsedDesc(passInfo.serviceName)
        : passInfo.status === 'revoked'
          ? t.passRevokedDesc(passInfo.serviceName)
          : t.passExpiredDesc(passInfo.serviceName);

    return (
      <div className="mx-auto max-w-2xl py-8">
        {wrapCard(
          <section className="p-8 text-center sm:p-12">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900/10 text-slate-700 dark:bg-white/10 dark:text-slate-200">
              <Lock className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
              {title}
            </h1>
            <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {subtitle}
            </p>
            <div className="mt-7 flex justify-center">
              {isGlass ? (
                <GlassButton
                  material="clear"
                  size="lg"
                  icon={<ArrowLeft aria-hidden="true" />}
                  iconPosition="start"
                  onClick={onExitPassView}
                >
                  {t.goToGenerator}
                </GlassButton>
              ) : (
                <button
                  type="button"
                  onClick={onExitPassView}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>{t.goToGenerator}</span>
                </button>
              )}
            </div>
          </section>,
        )}
      </div>
    );
  }

  return (
    <div data-testid="customer-pass-view" className="mx-auto max-w-2xl py-4 sm:py-8">
      {wrapCard(
        <section
          aria-label={passInfo.serviceName}
          className="p-6 sm:p-10"
        >
          <div className="flex items-center gap-4">
            <div
              aria-hidden="true"
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-slate-900 font-display text-lg font-bold text-white dark:bg-white dark:text-slate-950"
            >
              {getIssuerMonogram(passInfo.serviceName)}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t.oneTimePassBadge}
              </p>
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
                {passInfo.serviceName}
              </h1>
            </div>
          </div>

          {passInfo.customerNote && (
            <div className="mt-6 rounded-xl bg-white/65 px-4 py-3.5 text-sm text-slate-700 dark:bg-white/6 dark:text-slate-200">
              <span className="font-semibold text-slate-950 dark:text-white">
                {t.senderNoteLabel}
              </span>{' '}
              {passInfo.customerNote}
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-slate-950 dark:text-white">
              {t.usesRemaining(passInfo.usesRemaining)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {t.expiresIn(formatExpiryRelative(passInfo.expiresAt, nowMs))}
            </span>
            <span aria-hidden="true">·</span>
            <span>{t.digitCodeLabel(passInfo.digits)}</span>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {t.customerReadyInstruction}
          </p>

          {claimError && (
            <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700 dark:bg-red-950/60 dark:text-red-300">
              {claimError}
            </p>
          )}

          {/* Official Liquid Glass Slide-to-Confirm prevents accidental tap burn! */}
          <div className="mt-7 flex justify-center">
            {isGlass ? (
              <GlassSlideToConfirm
                size="lg"
                fillClassName="bg-[#0a6cff] text-white"
                pendingLabel={t.revealingCode}
                successLabel={t.revealedCode}
                onConfirm={handleClaim}
                className="w-full max-w-md"
              >
                {t.slideToReveal}
              </GlassSlideToConfirm>
            ) : (
              <button
                type="button"
                onClick={() => {
                  handleClaim().catch(() => {});
                }}
                disabled={claiming}
                className="inline-flex h-14 w-full items-center justify-center gap-2.5 rounded-xl bg-blue-700 px-6 text-lg font-bold text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500 dark:focus-visible:ring-offset-slate-900"
              >
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                <span>{claiming ? t.generatingCodeClassic : t.revealButtonClassic}</span>
              </button>
            )}
          </div>

          <p className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">
            {t.customerSecurityNote(passInfo.maxUses)}
          </p>
        </section>,
        { backdropActive: true },
      )}
    </div>
  );
}
