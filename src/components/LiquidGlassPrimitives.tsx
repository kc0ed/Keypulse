import type { ReactNode } from 'react';

/**
 * Vivid geometric shapes placed behind real WebGL2 `GlassCard` surfaces so
 * `liquid-glass`'s radial rim refraction visibly bends color around the glass edge
 * (matching the official liquidglass.onemorethink.dev GlassCard showcase).
 */
export function GlassRefractionBackdrop({
  active = false,
  copied = false,
}: {
  active?: boolean;
  copied?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 -inset-y-3 -z-10 overflow-hidden rounded-[36px] sm:-inset-x-5 sm:-inset-y-4 sm:rounded-[40px]"
    >
      {/* Top-left vivid coral-rose pill */}
      <div
        className={`absolute -left-2 top-3 h-36 w-52 -rotate-12 rounded-full transition-colors duration-500 ${
          copied
            ? 'bg-emerald-400/80 dark:bg-emerald-500/55'
            : active
              ? 'bg-[#ff4d6d]/75 dark:bg-[#ff4d6d]/50'
              : 'bg-[#ff6b81]/60 dark:bg-[#ff4d6d]/40'
        }`}
      />
      {/* Top-right vibrant sky-cyan pill */}
      <div
        className={`absolute right-2 top-2 h-40 w-56 rotate-12 rounded-full transition-colors duration-500 ${
          copied
            ? 'bg-teal-400/80 dark:bg-teal-500/55'
            : active
              ? 'bg-[#0ea5e9]/75 dark:bg-[#0ea5e9]/50'
              : 'bg-sky-400/60 dark:bg-sky-500/40'
        }`}
      />
      {/* Bottom-left warm amber-orange capsule */}
      <div
        className={`absolute bottom-1 left-12 h-32 w-60 rotate-6 rounded-full transition-colors duration-500 ${
          copied
            ? 'bg-emerald-300/75 dark:bg-emerald-400/45'
            : active
              ? 'bg-[#fb923c]/75 dark:bg-[#f97316]/50'
              : 'bg-amber-400/60 dark:bg-amber-500/40'
        }`}
      />
      {/* Bottom-right lush emerald-indigo pill */}
      <div
        className={`absolute -right-2 bottom-2 h-36 w-56 -rotate-6 rounded-full transition-colors duration-500 ${
          copied
            ? 'bg-green-400/80 dark:bg-green-500/50'
            : active
              ? 'bg-[#10b981]/70 dark:bg-[#10b981]/45'
              : 'bg-indigo-400/55 dark:bg-indigo-500/40'
        }`}
      />
    </div>
  );
}

/**
 * Subtle architectural hairline frame with circular corner dots echoing
 * liquidglass.onemorethink.dev's signature canvas framing.
 */
export function ArchitecturalFrame({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`relative mx-auto max-w-[1200px] ${className}`}>
      <div
        aria-hidden="true"
        className="pointer-events-none hidden lg:block absolute inset-y-0 left-0 w-px bg-slate-200/80 dark:bg-slate-800/80"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none hidden lg:block absolute inset-y-0 right-0 w-px bg-slate-200/80 dark:bg-slate-800/80"
      />
      <span
        aria-hidden="true"
        className="lg-corner-dot pointer-events-none hidden lg:block absolute -left-[3px] top-0"
      />
      <span
        aria-hidden="true"
        className="lg-corner-dot pointer-events-none hidden lg:block absolute -right-[3px] top-0"
      />
      <span
        aria-hidden="true"
        className="lg-corner-dot pointer-events-none hidden lg:block absolute -left-[3px] bottom-0"
      />
      <span
        aria-hidden="true"
        className="lg-corner-dot pointer-events-none hidden lg:block absolute -right-[3px] bottom-0"
      />
      {children}
    </div>
  );
}
