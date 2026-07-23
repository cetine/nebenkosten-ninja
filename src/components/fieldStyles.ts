/**
 * Shared form-field styling. text-base on mobile is load-bearing:
 * iOS Safari zooms into any focused input with font-size < 16px.
 */
export const inputClass =
  'w-full bg-paper border border-line-strong rounded-input px-3.5 py-3 text-base sm:text-sm font-body text-ink tabular-nums placeholder:text-ink-faint focus:outline-none focus:border-green focus:ring-2 focus:ring-green/25 transition-[border-color] duration-150';
