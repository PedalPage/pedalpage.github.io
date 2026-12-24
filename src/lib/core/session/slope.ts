// Slope of the simulated road in the free blocks: virtual gears for a bike without real ones.
const STEPS_PER_PERCENT = 5;
const MAX_PERCENT = 10;

/** Counts in whole steps, so many clicks add up without rounding errors. */
export function nudgeSlope(percent: number, steps: number): number {
  const moved = (Math.round(percent * STEPS_PER_PERCENT) + steps) / STEPS_PER_PERCENT;
  return Math.min(MAX_PERCENT, Math.max(-MAX_PERCENT, moved));
}

export function formatSlope(percent: number): string {
  const sign = percent > 0 ? '+' : percent < 0 ? '−' : '';
  return `${sign}${Math.abs(percent).toFixed(1)}%`;
}
