/** Limits a percentage to the 0–100 range, e.g. for progress bar widths. */
export function clampPercent(value: number): number {
  return Math.max(0, Math.min(value, 100));
}

/** `part` as a whole-number percentage of `whole`; 0 when `whole` is 0 or less. */
export function shareOf(part: number, whole: number): number {
  return whole > 0 ? Math.round((part / whole) * 100) : 0;
}

/** Formats a percentage change with an explicit sign: 18 → "+18%", -5 → "-5%", 0 → "+0%". */
export function formatPercentChange(change: number): string {
  return `${change >= 0 ? "+" : ""}${change}%`;
}
