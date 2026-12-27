// A heart rate limit on a block. It only tells; easing off is always the rider's decision.
import { mean } from '../metrics';
import type { FlatBlock } from '../workout/workout';
import { blockTargetW } from '../ridden';

export interface HrLimit {
  bpm: number;
  /** Seconds into the block from which it counts. */
  afterS: number;
  /** Target offered for the rest of the block. */
  reduceToW: number;
}

/** By block index. */
export type HrLimits = Readonly<Record<number, HrLimit>>;

const AVERAGE_S = 30;
/** So many of the averaged seconds must be over the limit, or a short high peak would do. */
const OVER_S = 15;
const REDUCED = 0.95;

export interface HrWatch {
  readonly recent: readonly (number | null)[];
  high: boolean;
}

export const calmHeart: HrWatch = { recent: [], high: false };

/** Feeds one ridden second; `limitBpm` is null while no limit counts. */
export function watchHr(watch: HrWatch, hrBpm: number | null, limitBpm: number | null): HrWatch {
  const recent = [...watch.recent, hrBpm].slice(-AVERAGE_S);
  if (limitBpm === null || hrBpm === null || recent.length < AVERAGE_S) {
    return { recent, high: false };
  }
  const known = recent.filter((v) => v !== null);
  const average = mean(known) ?? 0;
  const over = known.filter((v) => v > limitBpm).length;
  return { recent, high: average > limitBpm && over >= OVER_S };
}

/** The target offered unless the rider sets another. */
export const defaultReducedW = (block: FlatBlock, ftpW: number): number =>
  Math.round((blockTargetW(block, 0, ftpW) ?? 0) * REDUCED);

/** The limits written into the workout file. */
export function plannedLimits(blocks: FlatBlock[], ftpW: number): HrLimits {
  return Object.fromEntries(
    blocks.flatMap((block) => {
      if (!block.hrLimit) return [];
      const { bpm, afterS, power } = block.hrLimit;
      const reduceToW =
        power === undefined ? defaultReducedW(block, ftpW) : Math.round(power * ftpW);
      return [[block.index, { bpm, afterS, reduceToW }]];
    }),
  );
}
