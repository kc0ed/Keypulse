import { Check, Copy, X } from 'lucide-react';
import { useEffect } from 'react';
import type { Locale, VisualStyle } from '../types/totp';
import { getMessages } from '../utils/i18n';
import { formatTotpCode, getTimeWindowInfo } from '../utils/totp';
import { GlassRefractionBackdrop } from './LiquidGlassPrimitives';
import { GlassCard } from './liquid-glass/glass-card';

export interface FullscreenCodePayload {
  serviceName: string;
  label: string;
  code: string;
  nextCode: string;
  digits: 6 | 8;
  period: number;
}

interface FullscreenCodeModalProps {
  payload: FullscreenCodePayload;
  nowMs: number;
  copiedKey: string | null;
  visualStyle: VisualStyle;
  locale: Locale;
  onCopyCurrent: () => void;
  onCopyNext: () => void;
  onClose: () => void;
}

const DARK_GLASS_CARD_OPTICS = {
  dark: {
    tintColor: '#161e2e',
    tint: 0.54,
    borderColor: '#ffffff',
    borderAlpha: 0.28,
  },
};

export function FullscreenCodeModal({
  payload,
  nowMs,
  copiedKey,
  visualStyle,
  locale,
  onCopyCurrent,
  onCopyNext,
  onClose,
}: FullscreenCodeModalProps) {
  const isGlass = visualStyle === 'liquid-glass';
  const t = getMessages(locale);

  // Strictly lock root & body scrolling while fullscreen modal is open (zero right-edge scrollbar!)
  useEffect(() => {
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        onCopyCurrent();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, onCopyCurrent]);

  const timeWindow = getTimeWindowInfo(nowMs, payload.period);
  const [firstHalf, secondHalf] = formatTotpCode(payload.code);
  const [nextFirst, nextSecond] = formatTotpCode(payload.nextCode);
  const nextFormatted = `${nextFirst} ${nextSecond}`;

  const isCopied = copiedKey === 'fullscreen-main';
  const isNextCopied = copiedKey === 'fullscreen-next';

  const barColor =
    timeWindow.urgency === 'critical'
      ? 'bg-red-500'
      : timeWindow.urgency === 'warning'
        ? 'bg-amber-400'
        : 'bg-emerald-500';

  if (isGlass) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${payload.serviceName} — ${t.expandFullScreen}`}
        data-testid="fullscreen-code-modal"
        className="lg-canvas fixed inset-0 z-50 flex h-dvh w-screen flex-col justify-between overflow-hidden overscroll-none select-none px-4 py-4 text-slate-950 sm:px-8 sm:py-6 [@media(max-height:540px)]:px-4 [@media(max-height:540px)]:py-2 dark:text-white"
      >
        <div className="mx-auto flex w-full max-w-5xl shrink-0 items-center justify-between gap-3">
          <div className="flex min-w-0 flex-col [@media(max-height:540px)]:flex-row [@media(max-height:540px)]:items-baseline [@media(max-height:540px)]:gap-2">
            <h2 className="font-display text-lg font-extrabold tracking-tight text-slate-950 truncate sm:text-2xl [@media(max-height:540px)]:text-base dark:text-white">
              {payload.serviceName}
            </h2>
            {payload.label && (
              <p className="text-xs text-slate-500 truncate sm:text-sm [@media(max-height:540px)]:text-xs dark:text-slate-400">
                {payload.label}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.fullscreenClose}
            className="lg-floating-bar inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-slate-900 transition-transform hover:scale-[1.02] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 [@media(max-height:540px)]:h-8 [@media(max-height:540px)]:px-3 [@media(max-height:540px)]:text-xs dark:text-white"
          >
            <X className="h-4 w-4 [@media(max-height:540px)]:h-3.5 [@media(max-height:540px)]:w-3.5" aria-hidden="true" />
            <span>{t.fullscreenClose}</span>
          </button>
        </div>

        <div className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 items-center justify-center py-3 sm:py-4 [@media(max-height:540px)]:py-1.5">
          <div className="relative isolate w-full">
            <GlassRefractionBackdrop active copied={isCopied} />
            <GlassCard
              className="w-full p-4 sm:p-8 [@media(max-height:540px)]:p-3"
              blur={5}
              optics={DARK_GLASS_CARD_OPTICS}
            >
              <button
                type="button"
                onClick={onCopyCurrent}
                aria-label={`${t.copyCode} ${payload.code}`}
                className={`group flex w-full flex-col items-center justify-center rounded-[22px] border px-4 py-7 sm:py-12 [@media(max-height:540px)]:rounded-[18px] [@media(max-height:540px)]:py-3 transition-all duration-150 select-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/30 active:scale-[0.99] ${
                  isCopied
                    ? 'border-emerald-500/70 bg-emerald-50/75 dark:border-emerald-400/55 dark:bg-emerald-950/45'
                    : 'border-black/8 bg-white/55 hover:bg-white/75 dark:border-white/15 dark:bg-white/[0.04] dark:hover:bg-white/[0.08]'
                }`}
              >
                <div
                  className={`totp-digit-display flex items-center justify-center gap-4 sm:gap-9 [@media(max-height:540px)]:gap-5 font-bold leading-none tracking-tight select-none ${
                    isCopied ? 'text-emerald-900 dark:text-emerald-200' : 'text-slate-950 dark:text-white'
                  }`}
                  style={{
                    fontSize:
                      payload.digits === 8
                        ? 'clamp(2.1rem, min(9.5vw, 14vh), 7.8rem)'
                        : 'clamp(2.5rem, min(13.5vw, 17vh), 10.5rem)',
                  }}
                >
                  <span>{firstHalf}</span>
                  <span
                    aria-hidden="true"
                    className="h-8 w-1 rounded-full bg-slate-400/45 sm:h-16 sm:w-1.5 [@media(max-height:540px)]:h-9 [@media(max-height:540px)]:w-1 dark:bg-white/25"
                  />
                  <span>{secondHalf}</span>
                </div>

                <span className="mt-4 sm:mt-6 [@media(max-height:540px)]:mt-1.5 inline-flex items-center gap-2 text-xs sm:text-base [@media(max-height:540px)]:text-xs font-medium">
                  {isCopied ? (
                    <>
                      <Check className="h-4 w-4 sm:h-5 sm:w-5 [@media(max-height:540px)]:h-3.5 [@media(max-height:540px)]:w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      <span className="text-emerald-700 dark:text-emerald-300">
                        {t.copiedToClipboard(payload.code)}
                      </span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 sm:h-5 sm:w-5 [@media(max-height:540px)]:h-3.5 [@media(max-height:540px)]:w-3.5 text-slate-500 group-hover:text-blue-600 dark:text-slate-300 dark:group-hover:text-blue-300" aria-hidden="true" />
                      <span className="text-slate-600 group-hover:text-blue-700 dark:text-slate-300 dark:group-hover:text-blue-300">
                        {t.clickDigitsToCopy}
                      </span>
                    </>
                  )}
                </span>
              </button>

              <div className="mt-4 sm:mt-6 [@media(max-height:540px)]:mt-2.5">
                <div className="mb-2 [@media(max-height:540px)]:mb-1 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm [@media(max-height:540px)]:text-xs tabular-nums">
                  <span
                    className={`font-semibold ${
                      timeWindow.urgency === 'critical'
                        ? 'text-red-700 dark:text-red-400'
                        : timeWindow.urgency === 'warning'
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {timeWindow.urgency === 'critical'
                      ? t.expiringNow(timeWindow.remainingSeconds)
                      : timeWindow.urgency === 'warning'
                        ? t.renewingSoon(timeWindow.remainingSeconds)
                        : t.secondsRemaining(timeWindow.remainingSeconds)}
                  </span>

                  {payload.nextCode !== payload.code && (
                    <span className="text-slate-600 dark:text-slate-300">
                      {t.nextCodeLabel}{' '}
                      <strong className="totp-digit-display text-slate-950 dark:text-white">
                        {nextFormatted}
                      </strong>
                    </span>
                  )}
                </div>

                <div className="h-2.5 sm:h-3 [@media(max-height:540px)]:h-2 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/15">
                  <div
                    className={`h-full rounded-full transition-transform duration-200 ease-linear origin-left ${barColor}`}
                    style={{ transform: `scaleX(${timeWindow.progressRatio})` }}
                  />
                </div>
              </div>

              <div className="mx-auto mt-4 sm:mt-6 [@media(max-height:540px)]:mt-2.5 grid max-w-2xl grid-cols-1 gap-3 sm:grid-cols-3 [@media(max-height:540px)]:grid-cols-3 [@media(max-height:540px)]:gap-2.5">
                <button
                  type="button"
                  onClick={onCopyCurrent}
                  className={`inline-flex h-12 [@media(max-height:540px)]:h-10 w-full items-center justify-center gap-2 rounded-full px-6 [@media(max-height:540px)]:px-4 text-[15px] [@media(max-height:540px)]:text-sm font-semibold text-white transition-all hover:brightness-105 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                    payload.nextCode !== payload.code
                      ? 'sm:col-span-2 [@media(max-height:540px)]:col-span-2'
                      : 'sm:col-span-3 [@media(max-height:540px)]:col-span-3'
                  } ${
                    isCopied
                      ? 'bg-emerald-600 shadow-[0_8px_24px_rgba(5,150,105,0.38),inset_0_1px_0_rgba(255,255,255,0.35)]'
                      : 'bg-[#0a6cff] shadow-[0_8px_24px_rgba(10,108,255,0.38),inset_0_1px_0_rgba(255,255,255,0.35)]'
                  }`}
                >
                  {isCopied ? <Check className="h-4 w-4 shrink-0" aria-hidden="true" /> : <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />}
                  <span>{isCopied ? t.copiedCode : t.copyCode}</span>
                </button>

                {payload.nextCode !== payload.code && (
                  <button
                    type="button"
                    onClick={onCopyNext}
                    className={`inline-flex h-12 [@media(max-height:540px)]:h-10 w-full items-center justify-center gap-2 rounded-full px-6 [@media(max-height:540px)]:px-4 text-[15px] [@media(max-height:540px)]:text-sm font-semibold transition-all active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                      isNextCopied
                        ? 'bg-emerald-600 text-white shadow-[0_8px_24px_rgba(5,150,105,0.38),inset_0_1px_0_rgba(255,255,255,0.35)]'
                        : 'border border-black/10 bg-white/75 text-slate-900 shadow-[0_6px_18px_rgba(15,23,42,0.06),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-md hover:bg-white/90 dark:border-white/18 dark:bg-white/10 dark:text-white dark:shadow-[0_6px_18px_rgba(0,0,0,0.32),inset_0_1px_0_rgba(255,255,255,0.16)] dark:hover:bg-white/15'
                    }`}
                  >
                    {isNextCopied ? <Check className="h-4 w-4 shrink-0" aria-hidden="true" /> : <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />}
                    <span>{isNextCopied ? t.copiedNext : t.copyNext}</span>
                  </button>
                )}
              </div>
            </GlassCard>
          </div>
        </div>

        <p className="shrink-0 text-center text-xs text-slate-500 [@media(max-height:540px)]:hidden dark:text-slate-400">
          {t.fullscreenPressEsc}
        </p>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${payload.serviceName} — ${t.expandFullScreen}`}
      data-testid="fullscreen-code-modal"
      className="fixed inset-0 z-50 flex h-dvh w-screen flex-col justify-between overflow-hidden overscroll-none select-none bg-slate-950 px-5 py-5 text-white sm:px-10 sm:py-8 [@media(max-height:540px)]:px-4 [@media(max-height:540px)]:py-2.5"
    >
      <div className="mx-auto flex w-full max-w-5xl shrink-0 items-center justify-between gap-4">
        <div className="flex min-w-0 flex-col [@media(max-height:540px)]:flex-row [@media(max-height:540px)]:items-baseline [@media(max-height:540px)]:gap-2">
          <h2 className="font-display text-lg font-bold tracking-tight text-white truncate sm:text-2xl [@media(max-height:540px)]:text-base">
            {payload.serviceName}
          </h2>
          {payload.label && <p className="text-xs sm:text-sm text-slate-400 truncate">{payload.label}</p>}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={t.fullscreenClose}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-100 transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 [@media(max-height:540px)]:px-3 [@media(max-height:540px)]:py-1.5 [@media(max-height:540px)]:text-xs"
        >
          <X className="h-4 w-4" aria-hidden="true" />
          <span>{t.fullscreenClose}</span>
        </button>
      </div>

      <div className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col items-center justify-center">
        <button
          type="button"
          onClick={onCopyCurrent}
          aria-label={`${t.copyCode} ${payload.code}`}
          className={`group flex w-full flex-col items-center justify-center rounded-3xl border-2 px-5 py-10 sm:py-14 [@media(max-height:540px)]:rounded-2xl [@media(max-height:540px)]:py-4 transition-all select-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/40 ${
            isCopied
              ? 'border-emerald-500 bg-emerald-950/40'
              : 'border-slate-800 bg-slate-900/70 hover:border-blue-500'
          }`}
        >
          <div
            className="totp-digit-display flex items-center justify-center gap-5 sm:gap-10 font-bold leading-none tracking-tight text-white select-none"
            style={{
              fontSize:
                payload.digits === 8
                  ? 'clamp(2.2rem, min(10vw, 15vh), 8.5rem)'
                  : 'clamp(2.7rem, min(14vw, 19vh), 11.5rem)',
            }}
          >
            <span>{firstHalf}</span>
            <span aria-hidden="true" className="h-9 w-1 rounded-full bg-slate-700 sm:h-18 sm:w-1.5 [@media(max-height:540px)]:h-10 [@media(max-height:540px)]:w-1" />
            <span>{secondHalf}</span>
          </div>

          <span className="mt-6 [@media(max-height:540px)]:mt-2 inline-flex items-center gap-2 text-sm sm:text-base [@media(max-height:540px)]:text-xs font-medium text-slate-300">
            {isCopied ? (
              <>
                <Check className="h-5 w-5 [@media(max-height:540px)]:h-4 [@media(max-height:540px)]:w-4 text-emerald-400" aria-hidden="true" />
                <span className="text-emerald-300">{t.copiedToClipboard(payload.code)}</span>
              </>
            ) : (
              <>
                <Copy className="h-5 w-5 [@media(max-height:540px)]:h-4 [@media(max-height:540px)]:w-4 text-slate-400 group-hover:text-blue-400" aria-hidden="true" />
                <span>{t.clickDigitsToCopy}</span>
              </>
            )}
          </span>
        </button>

        <div className="mt-6 [@media(max-height:540px)]:mt-3 w-full max-w-2xl">
          <div className="mb-2 [@media(max-height:540px)]:mb-1 flex items-center justify-between text-xs sm:text-sm text-slate-300 tabular-nums">
            <span>{t.secondsRemaining(timeWindow.remainingSeconds)}</span>
            {payload.nextCode !== payload.code && (
              <button
                type="button"
                onClick={onCopyNext}
                className="inline-flex items-center gap-1.5 font-medium text-slate-200 underline-offset-4 hover:underline"
              >
                {isNextCopied ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                    <span>{t.fullscreenCopiedNext(nextFormatted)}</span>
                  </>
                ) : (
                  <span>{t.fullscreenCopyNext(nextFormatted)}</span>
                )}
              </button>
            )}
          </div>
          <div className="h-2.5 sm:h-3 [@media(max-height:540px)]:h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full rounded-full transition-transform duration-200 ease-linear origin-left ${barColor}`}
              style={{ transform: `scaleX(${timeWindow.progressRatio})` }}
            />
          </div>
        </div>
      </div>

      <p className="shrink-0 text-center text-xs text-slate-500 [@media(max-height:540px)]:hidden">
        {t.fullscreenPressEsc}
      </p>
    </div>
  );
}
