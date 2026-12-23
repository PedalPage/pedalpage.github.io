// Tells when the rider is off the target power or cadence. The raw values leave the
// 5% band all the time; averaging and some patience keep the warnings few.

export type OffTarget = 'low' | 'high' | null;

export interface TargetWatch {
  off: OffTarget;
  readonly blockIndex: number;
  /** Seconds since the block began or the ride resumed. */
  readonly settledS: number;
  readonly recent: readonly number[];
  readonly outsideS: number;
}

const TOLERANCE = 0.05;
const AVERAGE_S = 3;
const PATIENCE_S = 3;
/** Also covers the resume ramp. */
const SETTLE_S = 10;

/** A fresh watch, for the start of a block or after a pause. */
export const onTarget = (blockIndex: number): TargetWatch => ({
  off: null,
  blockIndex,
  settledS: 0,
  recent: [],
  outsideS: 0,
});

/** Feeds one ridden second. */
export function watchTarget(
  watch: TargetWatch,
  now: { value: number | null; target: number | null; blockIndex: number },
): TargetWatch {
  const { value, target, blockIndex } = now;
  const w = blockIndex === watch.blockIndex ? watch : onTarget(blockIndex);
  const settledS = w.settledS + 1;
  if (value === null || target === null) return { ...onTarget(blockIndex), settledS };
  const recent = [...w.recent, value].slice(-AVERAGE_S);
  const average = recent.reduce((a, b) => a + b, 0) / recent.length;
  const outside = Math.abs(average - target) > TOLERANCE * target;
  const outsideS = outside && settledS > SETTLE_S ? w.outsideS + 1 : 0;
  const direction = average < target ? 'low' : 'high';
  return {
    off: outsideS >= PATIENCE_S ? direction : null,
    blockIndex,
    settledS,
    recent,
    outsideS,
  };
}
