import { Check, ChevronDown, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import type { Locale, TotpAlgorithm } from '../types/totp';
import { getMessages } from '../utils/i18n';
import { GlassButton } from './liquid-glass/glass-button';
import { followGlass } from './liquid-glass/glass-layer';
import { GlassTabs } from './liquid-glass/glass-tabs';

const DARK_SAFE_TAB_HIGHLIGHT =
  'bg-white shadow-xs dark:bg-[#0a6cff] dark:shadow-[0_2px_10px_rgba(10,108,255,0.45)]';

export const DEFAULT_TOTP_CONFIG: {
  algorithm: TotpAlgorithm;
  digits: 6 | 8;
  period: number;
} = {
  algorithm: 'SHA-1',
  digits: 6,
  period: 30,
};

export function isDefaultTotpConfig(
  algorithm: TotpAlgorithm,
  digits: 6 | 8,
  period: number
): boolean {
  return (
    algorithm === DEFAULT_TOTP_CONFIG.algorithm &&
    digits === DEFAULT_TOTP_CONFIG.digits &&
    period === DEFAULT_TOTP_CONFIG.period
  );
}

interface AdvancedTotpOptionsProps {
  idPrefix: string;
  isGlass: boolean;
  locale: Locale;
  algorithm: TotpAlgorithm;
  digits: 6 | 8;
  period: number;
  disabled?: boolean;
  followRootRef?: RefObject<HTMLElement | null>;
  trailingAction?: ReactNode;
  onChange: (next: { algorithm: TotpAlgorithm; digits: 6 | 8; period: number }) => void;
}

export function AdvancedTotpOptions({
  idPrefix,
  isGlass,
  locale,
  algorithm,
  digits,
  period,
  disabled = false,
  followRootRef,
  trailingAction,
  onChange,
}: AdvancedTotpOptionsProps) {
  const t = getMessages(locale);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [renderAdvanced, setRenderAdvanced] = useState(false);
  const [advancedExpanded, setAdvancedExpanded] = useState(false);
  const [advancedSettled, setAdvancedSettled] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const isDefault = isDefaultTotpConfig(algorithm, digits, period);
  const panelId = `${idPrefix}-advanced-panel`;

  const triggerLabel = showAdvanced
    ? t.hideAdvancedOptions
    : isDefault
      ? t.advancedDefaultLabel
      : t.advancedOptionsToggle(algorithm, digits, period);

  function handleToggle() {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    const nextOpen = !showAdvanced;
    setShowAdvanced(nextOpen);
    setAdvancedSettled(false);

    if (isGlass && followRootRef?.current) {
      followGlass(followRootRef.current);
    }

    if (nextOpen) {
      setRenderAdvanced(true);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setAdvancedExpanded(true);
          if (isGlass && followRootRef?.current) {
            followGlass(followRootRef.current);
          }
        });
      });
      timerRef.current = window.setTimeout(() => {
        setAdvancedSettled(true);
        if (isGlass) {
          document.querySelectorAll('[data-glass-host]').forEach((el) => {
            el.dispatchEvent(new Event('glass-measure'));
          });
        }
      }, 330);
    } else {
      setAdvancedExpanded(false);
      timerRef.current = window.setTimeout(() => {
        setRenderAdvanced(false);
        if (isGlass) {
          document.querySelectorAll('[data-glass-host]').forEach((el) => {
            el.dispatchEvent(new Event('glass-measure'));
          });
        }
      }, 330);
    }
  }

  function handleResetDefault() {
    if (disabled || isDefault) return;
    onChange({ ...DEFAULT_TOTP_CONFIG });
  }

  const drawerStatusRow = (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.06] pb-2.5 dark:border-white/[0.08]">
      <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
        {isDefault ? (
          <>
            <span
              className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:bg-emerald-400/20 dark:text-emerald-300"
              aria-hidden="true"
            >
              <Check className="h-2.5 w-2.5 stroke-[3]" />
            </span>
            <span>{t.advancedUsingDefault}</span>
          </>
        ) : (
          <>
            <span
              className="inline-block h-2 w-2 rounded-full bg-[#0a6cff] dark:bg-blue-400"
              aria-hidden="true"
            />
            <span className="font-semibold text-slate-800 dark:text-slate-100">
              {algorithm} · {t.digitsSuffix(digits)} · {t.everySeconds(period)}
            </span>
          </>
        )}
      </div>

      {!isDefault && !disabled && (
        <button
          type="button"
          onClick={handleResetDefault}
          data-testid={`${idPrefix}-reset-default-btn`}
          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-[#0a6cff] transition-colors hover:bg-[#0a6cff]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0a6cff] dark:text-blue-300 dark:hover:bg-blue-400/15"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          <span>{t.advancedResetDefault}</span>
        </button>
      )}
    </div>
  );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {isGlass ? (
          <GlassButton
            type="button"
            material="clear"
            size="sm"
            tempo="quick"
            pull={false}
            aria-expanded={showAdvanced}
            aria-controls={panelId}
            onClick={handleToggle}
            className="!h-9 !px-3.5 !text-xs font-semibold dark:[--glass-tint:#1b2436]"
          >
            <span className="inline-flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
              <span>{triggerLabel}</span>
              {!isDefault && !showAdvanced && (
                <span
                  aria-hidden="true"
                  className="inline-block h-1.5 w-1.5 rounded-full bg-[#0a6cff] dark:bg-blue-400"
                />
              )}
              <ChevronDown
                className={`h-3.5 w-3.5 opacity-65 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${showAdvanced ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </span>
          </GlassButton>
        ) : (
          <button
            type="button"
            onClick={handleToggle}
            aria-expanded={showAdvanced}
            aria-controls={panelId}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
            <span>{triggerLabel}</span>
            {!isDefault && !showAdvanced && (
              <span
                aria-hidden="true"
                className="inline-block h-1.5 w-1.5 rounded-full bg-blue-600 dark:bg-blue-400"
              />
            )}
            <ChevronDown
              className={`h-3.5 w-3.5 opacity-65 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${showAdvanced ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>
        )}

        {trailingAction}
      </div>

      {/* Smooth downward/upward in-flow accordion for Advanced Options */}
      <div
        className={`grid transition-[grid-template-rows,opacity,margin-top] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          advancedExpanded ? 'mt-3 grid-rows-[1fr] opacity-100' : 'mt-0 grid-rows-[0fr] opacity-0'
        }`}
      >
        <div
          className={`min-h-0 ${advancedSettled && advancedExpanded ? 'overflow-visible' : 'overflow-hidden'}`}
        >
          {renderAdvanced && isGlass && (
            <div
              id={panelId}
              data-testid={`${idPrefix}-advanced-glass-drawer`}
              aria-disabled={disabled || undefined}
              className={`rounded-[18px] border border-black/[0.07] bg-white/50 p-3 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:px-3.5 sm:py-3 dark:border-white/[0.12] dark:bg-white/[0.04] ${
                advancedExpanded ? 'translate-y-0' : '-translate-y-2'
              } ${disabled ? 'pointer-events-none opacity-55' : ''}`}
            >
              {drawerStatusRow}

              <div className="flex flex-wrap items-start gap-x-5 gap-y-3">
                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                    {t.algorithmLabel}
                  </span>
                  <GlassTabs
                    aria-label={t.algorithmLabel}
                    size="sm"
                    value={algorithm}
                    onValueChange={(v) => {
                      if (!disabled && (v === 'SHA-1' || v === 'SHA-256' || v === 'SHA-512')) {
                        onChange({ algorithm: v, digits, period });
                      }
                    }}
                    highlightClassName={DARK_SAFE_TAB_HIGHLIGHT}
                    options={[
                      { value: 'SHA-1', label: 'SHA-1' },
                      { value: 'SHA-256', label: 'SHA-256' },
                      { value: 'SHA-512', label: 'SHA-512' },
                    ]}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                    {t.codeLengthLabel}
                  </span>
                  <GlassTabs
                    aria-label={t.codeLengthLabel}
                    size="sm"
                    value={String(digits)}
                    onValueChange={(v) => {
                      if (!disabled) {
                        onChange({ algorithm, digits: v === '8' ? 8 : 6, period });
                      }
                    }}
                    highlightClassName={DARK_SAFE_TAB_HIGHLIGHT}
                    options={[
                      { value: '6', label: t.digitsSuffix(6) },
                      { value: '8', label: t.digitsSuffix(8) },
                    ]}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                    {t.refreshCycleLabel}
                  </span>
                  <GlassTabs
                    aria-label={t.refreshCycleLabel}
                    size="sm"
                    value={String(period)}
                    onValueChange={(v) => {
                      if (!disabled) {
                        onChange({ algorithm, digits, period: Number(v) === 60 ? 60 : 30 });
                      }
                    }}
                    highlightClassName={DARK_SAFE_TAB_HIGHLIGHT}
                    options={[
                      { value: '30', label: t.everySeconds(30) },
                      { value: '60', label: t.everySeconds(60) },
                    ]}
                  />
                </div>
              </div>
            </div>
          )}

          {renderAdvanced && !isGlass && (
            <div
              id={panelId}
              data-testid={`${idPrefix}-advanced-classic-drawer`}
              aria-disabled={disabled || undefined}
              className={`rounded-xl border border-slate-200 bg-slate-50/75 p-3.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:p-4 dark:border-slate-800 dark:bg-slate-950/60 ${
                advancedExpanded ? 'translate-y-0' : '-translate-y-2'
              } ${disabled ? 'pointer-events-none opacity-55' : ''}`}
            >
              {drawerStatusRow}

              <div className="flex flex-wrap items-start gap-x-5 gap-y-3">
                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                    {t.algorithmLabel}
                  </span>
                  <div
                    role="radiogroup"
                    aria-label={t.algorithmLabel}
                    className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900"
                  >
                    {(['SHA-1', 'SHA-256', 'SHA-512'] as const).map((opt) => {
                      const active = algorithm === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          disabled={disabled}
                          onClick={() => onChange({ algorithm: opt, digits, period })}
                          className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                            active
                              ? 'bg-blue-600 text-white shadow-xs'
                              : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                    {t.codeLengthLabel}
                  </span>
                  <div
                    role="radiogroup"
                    aria-label={t.codeLengthLabel}
                    className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900"
                  >
                    {([6, 8] as const).map((opt) => {
                      const active = digits === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          disabled={disabled}
                          onClick={() => onChange({ algorithm, digits: opt, period })}
                          className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                            active
                              ? 'bg-blue-600 text-white shadow-xs'
                              : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                          }`}
                        >
                          {t.digitsSuffix(opt)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                    {t.refreshCycleLabel}
                  </span>
                  <div
                    role="radiogroup"
                    aria-label={t.refreshCycleLabel}
                    className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900"
                  >
                    {([30, 60] as const).map((opt) => {
                      const active = period === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          disabled={disabled}
                          onClick={() => onChange({ algorithm, digits, period: opt })}
                          className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                            active
                              ? 'bg-blue-600 text-white shadow-xs'
                              : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                          }`}
                        >
                          {t.everySeconds(opt)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
