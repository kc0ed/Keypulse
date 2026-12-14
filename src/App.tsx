import { lazy, Suspense, useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';
import type { FullscreenCodePayload } from './components/FullscreenCodeModal';
import { ArchitecturalFrame } from './components/LiquidGlassPrimitives';
import { OneTimeLookupView } from './components/OneTimeLookupView';
import { TopBar } from './components/TopBar';
import { GlassToaster, toast } from './components/liquid-glass/glass-toast';

const CustomerPassView = lazy(() =>
  import('./components/CustomerPassView').then((m) => ({ default: m.CustomerPassView })),
);
const ShareLinkBuilderView = lazy(() =>
  import('./components/ShareLinkBuilderView').then((m) => ({ default: m.ShareLinkBuilderView })),
);
const FullscreenCodeModal = lazy(() =>
  import('./components/FullscreenCodeModal').then((m) => ({ default: m.FullscreenCodeModal })),
);
import type {
  CreatedSharePass,
  Locale,
  LookupSessionState,
  TotpAlgorithm,
  VisualStyle,
  WorkspaceTab,
} from './types/totp';
import { copyTextToClipboard } from './utils/clipboard';
import { detectLocale, getMessages } from './utils/i18n';
import {
  clearCachedSecret,
  DEFAULT_CACHE_TTL_MS,
  loadCachedSecret,
  saveCachedSecret,
} from './utils/sessionCache';
import { loadPreferences, savePreferences } from './utils/storage';

const EMPTY_LOOKUP_STATE: LookupSessionState = {
  rawInput: '',
  serviceName: '',
  accountLabel: '',
  algorithm: 'SHA-1',
  digits: 6,
  period: 30,
};

function readInitialQueryParams(): {
  passId: string | null;
  keyParam: string;
  nameParam: string;
  styleParam: VisualStyle | null;
  langParam: string | null;
} {
  const params = new URLSearchParams(window.location.search);
  const rawStyle = params.get('style')?.trim().toLowerCase();
  const styleParam: VisualStyle | null =
    rawStyle === 'classic'
      ? 'classic'
      : rawStyle === 'glass' || rawStyle === 'liquid-glass'
        ? 'liquid-glass'
        : null;

  return {
    passId: params.get('pass')?.trim() || null,
    keyParam: (params.get('key') ?? params.get('secret') ?? '').trim(),
    nameParam: (params.get('name') ?? params.get('service') ?? '').trim(),
    styleParam,
    langParam: params.get('lang')?.trim() || null,
  };
}

export default function App() {
  const initial = useRef(readInitialQueryParams());
  const savedPrefs = useRef(loadPreferences());
  const initialCached = useRef(savedPrefs.current.cacheEnabled ? loadCachedSecret() : null);

  const [activePassId, setActivePassId] = useState<string | null>(initial.current.passId);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('one-time');
  const [darkMode, setDarkMode] = useState<boolean>(savedPrefs.current.darkMode);
  const [visualStyle, setVisualStyle] = useState<VisualStyle>(
    initial.current.styleParam ?? savedPrefs.current.visualStyle,
  );
  const [locale, setLocale] = useState<Locale>(() =>
    detectLocale({
      queryLang: initial.current.langParam,
      storedLang: savedPrefs.current.locale,
      navigatorLang: typeof navigator !== 'undefined' ? navigator.language : null,
    }),
  );
  const [cacheEnabled, setCacheEnabled] = useState<boolean>(savedPrefs.current.cacheEnabled);
  const [cacheExpiresAt, setCacheExpiresAt] = useState<number | null>(
    initialCached.current?.expiresAt ?? null,
  );

  // Lifted lookup state: survives tab switches AND optionally caches locally for 30 minutes
  const [lookupState, setLookupState] = useState<LookupSessionState>(() => {
    if (initial.current.keyParam) {
      return {
        ...EMPTY_LOOKUP_STATE,
        rawInput: initial.current.keyParam,
        serviceName: initial.current.nameParam,
      };
    }
    if (initialCached.current) {
      return {
        rawInput: initialCached.current.rawInput,
        serviceName: initialCached.current.serviceName,
        accountLabel: initialCached.current.accountLabel,
        algorithm: initialCached.current.algorithm,
        digits: initialCached.current.digits,
        period: initialCached.current.period,
      };
    }
    return EMPTY_LOOKUP_STATE;
  });

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [copiedState, setCopiedState] = useState<{ key: string; value: string } | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const [createdPasses, setCreatedPasses] = useState<CreatedSharePass[]>([]);
  const [sharePrefill, setSharePrefill] = useState<
    | {
        serviceName?: string;
        secret?: string;
        algorithm?: TotpAlgorithm;
        digits?: 6 | 8;
        period?: number;
      }
    | undefined
  >(undefined);
  const [fullscreenPayload, setFullscreenPayload] = useState<FullscreenCodePayload | null>(null);
  const [themeWave, setThemeWave] = useState<{
    id: number;
    targetDark: boolean;
    x: number;
    y: number;
    scale: number;
  } | null>(null);
  const themeTimersRef = useRef<number[]>([]);
  const themeRafRef = useRef<number | null>(null);

  const isGlass = visualStyle === 'liquid-glass';
  const t = getMessages(locale);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = locale;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    savePreferences({
      autoCopyOnSelect: false,
      darkMode,
      visualStyle,
      locale,
      cacheEnabled,
    });
  }, [darkMode, visualStyle, locale, cacheEnabled]);

  useEffect(() => {
    return () => {
      themeTimersRef.current.forEach((id) => window.clearTimeout(id));
      themeTimersRef.current = [];
      if (themeRafRef.current !== null) {
        cancelAnimationFrame(themeRafRef.current);
        themeRafRef.current = null;
      }
    };
  }, []);

  const handleToggleDarkMode = useCallback(
    (origin?: { x: number; y: number }) => {
      const nextDark = !darkMode;
      const root = document.documentElement;
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      const staggerGlassMeasure = () => {
        if (themeRafRef.current !== null) {
          cancelAnimationFrame(themeRafRef.current);
          themeRafRef.current = null;
        }
        const hosts = Array.from(document.querySelectorAll('[data-glass-host]'));
        let index = 0;
        const BATCH = 2;
        const pump = () => {
          const end = Math.min(index + BATCH, hosts.length);
          for (; index < end; index += 1) {
            hosts[index]?.dispatchEvent(new Event('glass-measure'));
          }
          if (index < hosts.length) {
            themeRafRef.current = requestAnimationFrame(pump);
          } else {
            themeRafRef.current = null;
            root.classList.remove('theme-switching');
          }
        };
        themeRafRef.current = requestAnimationFrame(pump);
      };

      const commitThemeNow = () => {
        root.classList.add('theme-switching');
        root.classList.toggle('dark', nextDark);
        flushSync(() => {
          setDarkMode(nextDark);
        });
        staggerGlassMeasure();
      };

      if (prefersReduced || !isGlass) {
        root.classList.add('theme-switching');
        root.classList.toggle('dark', nextDark);
        setDarkMode(nextDark);
        requestAnimationFrame(() => root.classList.remove('theme-switching'));
        return;
      }

      // Clear any in-flight wave timers if user double-taps
      themeTimersRef.current.forEach((id) => window.clearTimeout(id));
      themeTimersRef.current = [];
      if (themeRafRef.current !== null) {
        cancelAnimationFrame(themeRafRef.current);
        themeRafRef.current = null;
      }

      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 800;
      const x = origin?.x ?? vw / 2;
      const y = origin?.y ?? vh / 2;
      const maxRadius = Math.hypot(Math.max(x, vw - x), Math.max(y, vh - y));
      // Base wave element is a tiny 192x192px GPU texture scaled smoothly (200x less raster cost)
      const scale = Math.max(4, Number(((maxRadius * 2.25) / 192).toFixed(2)));

      // Single unbroken GPU radial wave expanding from the clicked toggle
      setThemeWave({ id: Date.now(), targetDark: nextDark, x, y, scale });

      // Flip dark/light right as the wave crest sweeps across the viewport (~120ms)
      const tSwap = window.setTimeout(() => {
        commitThemeNow();
      }, 120);

      // Fallback cleanup in case animationend is skipped
      const tDone = window.setTimeout(() => {
        setThemeWave(null);
      }, 640);

      themeTimersRef.current = [tSwap, tDone];
    },
    [darkMode, isGlass],
  );

  // Persist lookupState for 30 minutes when cacheEnabled is ON; purge when OFF or empty
  useEffect(() => {
    if (!cacheEnabled) {
      clearCachedSecret();
      setCacheExpiresAt(null);
      return;
    }
    if (!lookupState.rawInput.trim()) {
      clearCachedSecret();
      setCacheExpiresAt(null);
      return;
    }
    const saved = saveCachedSecret(lookupState, Date.now(), DEFAULT_CACHE_TTL_MS);
    setCacheExpiresAt(saved?.expiresAt ?? null);
  }, [cacheEnabled, lookupState]);

  // Auto-clear secret once the 30-minute TTL expires while tab is still open
  useEffect(() => {
    if (!cacheEnabled || !cacheExpiresAt) return;
    if (nowMs >= cacheExpiresAt) {
      clearCachedSecret();
      setCacheExpiresAt(null);
      setLookupState(EMPTY_LOOKUP_STATE);
    }
  }, [cacheEnabled, cacheExpiresAt, nowMs]);

  useEffect(() => {
    const onPopState = () => {
      const next = readInitialQueryParams();
      setActivePassId(next.passId);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleCopyText = useCallback(async (key: string, text: string) => {
    const ok = await copyTextToClipboard(text);
    if (!ok) return;

    setCopiedState({ key, value: text });
    if (copyTimerRef.current) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedState(null);
    }, 2200);
  }, []);

  function navigateToTab(tab: WorkspaceTab) {
    if (activePassId) {
      window.history.pushState({}, '', '/');
      setActivePassId(null);
    }
    setActiveTab(tab);
  }

  function openCustomerPass(passId: string) {
    window.history.pushState({}, '', `/?pass=${encodeURIComponent(passId)}`);
    setActivePassId(passId);
  }

  function handlePassRevoked(passId: string) {
    setCreatedPasses((prev) =>
      prev.map((item) =>
        item.pass.id === passId
          ? { ...item, pass: { ...item.pass, status: 'revoked', usesRemaining: 0 } }
          : item,
      ),
    );
    if (isGlass) {
      toast(t.toastLinkRevoked, { description: t.toastLinkRevokedDesc });
    }
  }

  const lazyFallback = (
    <div className="mx-auto max-w-2xl py-16 text-center text-sm text-slate-500 dark:text-slate-400">
      …
    </div>
  );

  const mainContent = activePassId ? (
    <Suspense fallback={lazyFallback}>
      <CustomerPassView
        passId={activePassId}
        visualStyle={visualStyle}
        locale={locale}
        copiedKey={copiedState?.key ?? null}
        copiedValue={copiedState?.value ?? null}
        onCopyText={handleCopyText}
        onExitPassView={() => navigateToTab('one-time')}
        onExpandClaimedCode={setFullscreenPayload}
      />
    </Suspense>
  ) : activeTab === 'one-time' ? (
    <OneTimeLookupView
      nowMs={nowMs}
      lookupState={lookupState}
      onChangeLookupState={setLookupState}
      copiedKey={copiedState?.key ?? null}
      copiedValue={copiedState?.value ?? null}
      darkMode={darkMode}
      visualStyle={visualStyle}
      locale={locale}
      cacheEnabled={cacheEnabled}
      cacheExpiresAt={cacheExpiresAt}
      onToggleCache={(enabled) => {
        setCacheEnabled(enabled);
        if (!enabled) {
          clearCachedSecret();
          setCacheExpiresAt(null);
        }
      }}
      onCopyText={handleCopyText}
      onToggleDarkMode={handleToggleDarkMode}
      onChangeVisualStyle={setVisualStyle}
      onExpandCode={setFullscreenPayload}
      onLiveCodeUpdate={(nextPayload) => {
        setFullscreenPayload((prev) => (prev ? nextPayload : prev));
      }}
      onCreateShareLinkFromKey={(prefill) => {
        setSharePrefill(prefill);
        setActiveTab('share-link');
      }}
    />
  ) : (
    <Suspense fallback={lazyFallback}>
      <ShareLinkBuilderView
        visualStyle={visualStyle}
        locale={locale}
        prefill={sharePrefill}
        createdPasses={createdPasses}
        copiedKey={copiedState?.key ?? null}
        onCopyText={handleCopyText}
        onPassCreated={(created) => {
          setCreatedPasses((prev) => [created, ...prev]);
          if (isGlass) {
            toast.success(t.toastLinkReady, {
              description: created.pass.serviceName,
            });
          }
        }}
        onPassRevoked={handlePassRevoked}
        onPreviewCustomerPass={openCustomerPass}
      />
    </Suspense>
  );

  return (
    <div
      className={`flex min-h-screen flex-col overflow-x-clip text-slate-900 dark:text-slate-100 ${
        isGlass ? 'lg-canvas' : 'bg-slate-50 dark:bg-slate-950'
      }`}
    >
      <TopBar
        activeTab={activeTab}
        visualStyle={visualStyle}
        darkMode={darkMode}
        locale={locale}
        isCustomerPassMode={Boolean(activePassId)}
        onSelectTab={navigateToTab}
        onChangeLocale={setLocale}
        onOpenShareBuilder={() => navigateToTab('share-link')}
      />

      <main className="mx-auto w-full max-w-[1320px] flex-1 px-3 sm:px-6 lg:px-8">
        {isGlass ? (
          <ArchitecturalFrame className="min-h-full px-1 py-4 sm:px-8 sm:py-5">
            {mainContent}
          </ArchitecturalFrame>
        ) : (
          <div className="px-1 py-4 sm:px-0 sm:py-5">{mainContent}</div>
        )}
      </main>

      {isGlass ? (
        <footer className="w-full px-3 pb-4 pt-2 sm:px-6 sm:pb-5">
          <div className="lg-glass-panel mx-auto flex max-w-[1200px] flex-col gap-2 rounded-[22px] px-4 py-3 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:rounded-full sm:px-6 dark:text-slate-300">
            <span className="font-medium text-slate-700 dark:text-slate-200">{t.footerBrand}</span>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <button
                type="button"
                onClick={() => setVisualStyle('classic')}
                className="font-semibold text-blue-700 hover:underline dark:text-blue-400"
              >
                {t.footerSwitchToClassic}
              </button>
              <span aria-hidden="true" className="opacity-45">·</span>
              <span className="text-slate-500 dark:text-slate-400">{t.footerPrivacyNote}</span>
            </div>
          </div>
        </footer>
      ) : (
        <footer className="border-t border-slate-200 bg-white py-3.5 dark:border-slate-800 dark:bg-slate-950">
          <div className="mx-auto flex max-w-[1320px] flex-col gap-1.5 px-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8 dark:text-slate-400">
            <span>{t.footerBrand}</span>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setVisualStyle('liquid-glass')}
                className="font-medium text-slate-700 hover:text-slate-950 hover:underline dark:text-slate-300 dark:hover:text-white"
              >
                {t.footerSwitchToGlass}
              </button>
              <span aria-hidden="true">·</span>
              <span>{t.footerPrivacyNote}</span>
            </div>
          </div>
        </footer>
      )}

      {/* gather={false} disables page-warping animation on notifications */}
      {isGlass && <GlassToaster gather={false} />}

      {fullscreenPayload && (
        <Suspense fallback={null}>
          <FullscreenCodeModal
            payload={fullscreenPayload}
            nowMs={nowMs}
            copiedKey={copiedState?.key ?? null}
            visualStyle={visualStyle}
            locale={locale}
            onCopyCurrent={() => handleCopyText('fullscreen-main', fullscreenPayload.code)}
            onCopyNext={() => handleCopyText('fullscreen-next', fullscreenPayload.nextCode)}
            onClose={() => setFullscreenPayload(null)}
          />
        </Suspense>
      )}

      {/* Continuous GPU radial wave (192px base texture scaled on GPU) */}
      {themeWave && (
        <div
          key={themeWave.id}
          aria-hidden="true"
          data-glass-skip=""
          data-testid="theme-transition-veil"
          onAnimationEnd={() => setThemeWave(null)}
          className="lg-theme-wave fixed z-[100] pointer-events-none rounded-full"
          style={
            {
              left: `${themeWave.x}px`,
              top: `${themeWave.y}px`,
              width: '192px',
              height: '192px',
              '--wave-scale': themeWave.scale,
              background: themeWave.targetDark
                ? 'radial-gradient(circle, rgba(29, 78, 216, 0.34) 0%, rgba(11, 15, 26, 0.96) 44%, rgba(11, 15, 26, 0.92) 72%, rgba(11, 15, 26, 0) 100%)'
                : 'radial-gradient(circle, rgba(56, 189, 248, 0.24) 0%, rgba(247, 248, 252, 0.96) 44%, rgba(247, 248, 252, 0.9) 72%, rgba(247, 248, 252, 0) 100%)',
            } as CSSProperties
          }
        />
      )}
    </div>
  );
}
