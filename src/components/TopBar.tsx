import { Check, ChevronDown, Globe, Link2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Locale, VisualStyle, WorkspaceTab } from '../types/totp';
import { getMessages, SUPPORTED_LOCALES } from '../utils/i18n';
import { GlassButton } from './liquid-glass/glass-button';
import {
  GlassDropdownMenu,
  GlassDropdownMenuContent,
  GlassDropdownMenuItem,
  GlassDropdownMenuTrigger,
} from './liquid-glass/glass-dropdown-menu';
import { GlassTabs } from './liquid-glass/glass-tabs';

interface TopBarProps {
  activeTab: WorkspaceTab;
  visualStyle: VisualStyle;
  darkMode: boolean;
  locale: Locale;
  isCustomerPassMode: boolean;
  onSelectTab: (tab: WorkspaceTab) => void;
  onChangeLocale: (locale: Locale) => void;
  onOpenShareBuilder: () => void;
}

const DARK_SAFE_TAB_HIGHLIGHT =
  'bg-white shadow-xs dark:bg-[#0a6cff] dark:shadow-[0_2px_10px_rgba(10,108,255,0.45)]';

export function TopBar({
  activeTab,
  visualStyle,
  darkMode,
  locale,
  isCustomerPassMode,
  onSelectTab,
  onChangeLocale,
  onOpenShareBuilder,
}: TopBarProps) {
  const isGlass = visualStyle === 'liquid-glass';
  const t = getMessages(locale);

  const [langOpen, setLangOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setLangOpen(false);
  }, [darkMode, visualStyle]);

  useEffect(() => {
    if (isGlass || !langOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLangOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isGlass, langOpen]);

  const activeLocaleOption =
    SUPPORTED_LOCALES.find((item) => item.code === locale) ?? SUPPORTED_LOCALES[0];

  const navItems: Array<{ value: WorkspaceTab; label: string }> = [
    { value: 'one-time', label: t.navGetCode },
    { value: 'share-link', label: t.navOneTimeLink },
  ];

  const languageControl = isGlass ? (
    <GlassDropdownMenu
      key={darkMode ? 'lang-glass-dark' : 'lang-glass-light'}
      open={langOpen}
      onOpenChange={setLangOpen}
      tempo="quick"
    >
      <GlassDropdownMenuTrigger
        aria-label={t.languageAria}
        className="!h-8 sm:!h-9 !px-3 !text-xs font-semibold !gap-1.5 [&_svg]:!size-3.5"
      >
        <Globe className="opacity-75" aria-hidden="true" />
        <span>{activeLocaleOption.nativeLabel}</span>
        <ChevronDown
          className={`opacity-65 transition-transform duration-200 ${langOpen ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </GlassDropdownMenuTrigger>
      <GlassDropdownMenuContent
        align="end"
        sideOffset={10}
        data-testid="language-dropdown-menu"
        className="!min-w-[164px] !rounded-[22px] p-1.5 !text-[13px]"
      >
        {SUPPORTED_LOCALES.map((item) => {
          const isSelected = item.code === locale;
          return (
            <GlassDropdownMenuItem
              key={item.code}
              onSelect={() => onChangeLocale(item.code)}
              data-selected={isSelected ? '' : undefined}
              className={`!h-9 !rounded-[14px] !px-3 justify-between gap-3 [&_svg]:!size-3.5 ${
                isSelected
                  ? 'bg-[#0a6cff]/12 text-[#0a6cff] font-semibold dark:bg-[#0a6cff]/25 dark:text-blue-200'
                  : 'font-medium'
              }`}
            >
              <span>{item.nativeLabel}</span>
              {isSelected ? (
                <Check className="shrink-0 text-[#0a6cff] dark:text-blue-300" aria-hidden="true" />
              ) : (
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider opacity-40">
                  {item.code}
                </span>
              )}
            </GlassDropdownMenuItem>
          );
        })}
      </GlassDropdownMenuContent>
    </GlassDropdownMenu>
  ) : (
    <div ref={langMenuRef} className="relative">
      <button
        type="button"
        aria-label={t.languageAria}
        aria-haspopup="listbox"
        aria-expanded={langOpen}
        onClick={() => setLangOpen((prev) => !prev)}
        className="inline-flex h-8 sm:h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 sm:px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
      >
        <Globe className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden="true" />
        <span>{activeLocaleOption.nativeLabel}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 opacity-60 transition-transform duration-200 ${langOpen ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      <div
        role="listbox"
        aria-label={t.languageAria}
        aria-hidden={!langOpen}
        data-testid="language-dropdown-menu"
        className={`absolute right-0 top-[calc(100%+8px)] z-50 min-w-[164px] origin-top-right rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg transition-[opacity,transform] duration-180 ease-out dark:border-slate-800 dark:bg-slate-900 ${
          langOpen
            ? 'opacity-100 scale-100 translate-y-0'
            : 'pointer-events-none opacity-0 scale-95 -translate-y-1'
        }`}
      >
        {SUPPORTED_LOCALES.map((item) => {
          const isSelected = item.code === locale;
          return (
            <button
              key={item.code}
              type="button"
              role="option"
              aria-selected={isSelected}
              tabIndex={langOpen ? 0 : -1}
              onClick={() => {
                onChangeLocale(item.code);
                setLangOpen(false);
              }}
              className={`flex h-9 w-full items-center justify-between gap-3 rounded-lg px-3 text-left text-[13px] transition-colors whitespace-nowrap ${
                isSelected
                  ? 'bg-blue-50 font-semibold text-blue-700 dark:bg-blue-950/70 dark:text-blue-300'
                  : 'font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
              }`}
            >
              <span>{item.nativeLabel}</span>
              {isSelected ? (
                <Check
                  className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-300"
                  aria-hidden="true"
                />
              ) : (
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  {item.code}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  if (isGlass) {
    return (
      <header className="sticky top-0 z-30 w-full px-3 pt-2.5 sm:px-6 sm:pt-3.5 [@media(max-height:500px)]:static">
        <div className="lg-floating-bar mx-auto max-w-[1200px] rounded-[24px] md:rounded-full">
          <div className="flex h-13 sm:h-14 items-center justify-between gap-2.5 px-3.5 sm:gap-5 sm:px-5">
            {/* Zone 1: Wordmark */}
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onSelectTab('one-time');
              }}
              className="font-display text-lg font-extrabold tracking-tight text-slate-950 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-md px-1 dark:text-white"
            >
              Keypulse
            </a>

            {/* Zone 2: Desktop Liquid Glass Segmented Tabs */}
            <nav aria-label="Primary navigation" className="hidden md:flex items-center overflow-visible">
              <GlassTabs
                aria-label="Workspace views"
                size="md"
                value={isCustomerPassMode ? null : activeTab}
                onValueChange={onSelectTab}
                highlightClassName={DARK_SAFE_TAB_HIGHLIGHT}
                options={navItems}
              />
            </nav>

            {/* Zone 3: Language switcher + Share Link CTA */}
            <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
              {languageControl}

              <GlassButton
                material="tinted"
                size="sm"
                pull={false}
                icon={<Link2 aria-hidden="true" />}
                iconPosition="start"
                onClick={onOpenShareBuilder}
                className="bg-[#0a6cff] text-white sm:h-9 sm:px-4 sm:text-[13px]"
              >
                {t.navShareCta}
              </GlassButton>
            </div>
          </div>

          {/* Mobile Liquid Glass Tabs row — strictly overflow-visible (NO phantom scrollbars!) */}
          <nav
            aria-label="Mobile navigation"
            className="flex md:hidden items-center justify-center overflow-visible border-t border-black/6 px-3 py-2 dark:border-white/10"
          >
            <GlassTabs
              aria-label="Mobile workspace views"
              size="sm"
              value={isCustomerPassMode ? null : activeTab}
              onValueChange={onSelectTab}
              highlightClassName={DARK_SAFE_TAB_HIGHLIGHT}
              options={navItems}
            />
          </nav>
        </div>
      </header>
    );
  }

  // Pure Minimal Classic Header
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950 [@media(max-height:500px)]:static">
      <div className="mx-auto flex h-14 max-w-[1320px] items-center justify-between gap-3 px-4 sm:gap-6 sm:px-6 lg:px-8">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('one-time');
          }}
          className="font-display text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 rounded dark:text-slate-50 dark:focus-visible:ring-offset-slate-950"
        >
          Keypulse
        </a>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
          {navItems.map((item) => {
            const isActive = !isCustomerPassMode && activeTab === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => onSelectTab(item.value)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded ${
                  isActive
                    ? 'text-blue-700 dark:text-blue-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-600 dark:bg-blue-400"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {languageControl}

          <button
            type="button"
            onClick={onOpenShareBuilder}
            className="inline-flex h-8 sm:h-9 items-center gap-1.5 rounded-lg bg-blue-700 px-3 sm:px-3.5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500 dark:focus-visible:ring-offset-slate-950"
          >
            <Link2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
            <span>{t.navShareCta}</span>
          </button>
        </div>
      </div>

      {/* Pure Minimal Mobile Nav (no overflow-x-auto scrollbar) */}
      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center justify-center gap-2 border-t border-slate-200 px-3 py-2 dark:border-slate-800"
      >
        {navItems.map((item) => {
          const isActive = !isCustomerPassMode && activeTab === item.value;
          return (
            <button
              key={item.value}
              type="button"
              onClick={() => onSelectTab(item.value)}
              aria-current={isActive ? 'page' : undefined}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
