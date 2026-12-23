// Per-block fine-tuning (+/- watts and seconds) during a session. Deltas are stored with the
// session, keyed by flat block index; the workout itself is never changed.
import type { FlatBlock } from '../workout/workout';

export type BlockDeltas = Readonly<Record<number, number>>;

const SHORTEST_BLOCK_S = 10;

function withDelta(deltas: BlockDeltas, index: number, delta: number): BlockDeltas {
  const next: Record<number, number> = { ...deltas, [index]: delta };
  if (delta === 0) delete next[index];
  return next;
}

/**
 * Adds `stepW` to a block's delta. Past blocks (before `currentIndex`) and free blocks are
 * locked, and no target may go below 0 W.
 */
export function nudge(
  deltas: BlockDeltas,
  block: FlatBlock,
  currentIndex: number,
  stepW: number,
  ftpW: number,
): BlockDeltas {
  if (block.index < currentIndex || block.powerStart === null || block.powerEnd === null) {
    return deltas;
  }
  const lowestW = Math.round(Math.min(block.powerStart, block.powerEnd) * ftpW);
  const delta = Math.max((deltas[block.index] ?? 0) + stepW, -lowestW);
  return withDelta(deltas, block.index, delta);
}

/** Where the rider is: the current block and the seconds already ridden of it. */
export interface BlockPosition {
  index: number;
  offsetS: number;
}

/**
 * Adds `stepS` to a block's length delta. Past blocks are locked, and a step that would leave
 * less than 10 s, or end the current block at once, is ignored.
 */
export function nudgeLength(
  deltas: BlockDeltas,
  block: FlatBlock,
  position: BlockPosition,
  stepS: number,
): BlockDeltas {
  if (block.index < position.index) return deltas;
  const delta = (deltas[block.index] ?? 0) + stepS;
  const ridden = block.index === position.index ? position.offsetS : 0;
  const shortest = Math.max(SHORTEST_BLOCK_S, ridden + 1);
  if (stepS < 0 && block.durationS + delta < shortest) return deltas;
  return withDelta(deltas, block.index, delta);
}

/** The timeline with all deltas applied, for the session, the ERG target and the profile. */
export function adjustBlocks(
  blocks: FlatBlock[],
  powerDeltas: BlockDeltas,
  ftpW: number,
  lengthDeltas: BlockDeltas = {},
): FlatBlock[] {
  let startS = 0;
  return blocks.map((b) => {
    const durationS = b.durationS + (lengthDeltas[b.index] ?? 0);
    const block = { ...b, startS, durationS };
    startS += durationS;
    const deltaW = powerDeltas[b.index];
    if (!deltaW || b.powerStart === null || b.powerEnd === null) return block;
    const shift = deltaW / ftpW;
    return { ...block, powerStart: b.powerStart + shift, powerEnd: b.powerEnd + shift };
  });
}
