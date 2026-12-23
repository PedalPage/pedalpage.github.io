// When the app speaks up during a ride: before and at block changes, and to drink.
import { currentBlock, type SessionState } from './session';
import type { FlatBlock } from '../workout/workout';

/** `change` is a block change where it is not known which block is harder. */
export type Cue = 'countdown' | 'harder' | 'easier' | 'change' | 'drink' | 'heart-rate';

const COUNTDOWN_S = 3;
const REMINDER_S = 20;
const TEXT_S = 10;

/** Compares the load just before and just after the change. */
function changeCue(from: FlatBlock | null, to: FlatBlock | null): Cue {
  if (!to) return 'easier';
  if (to.kind === 'max-effort') return 'harder';
  const [before, after] = [from?.powerEnd ?? null, to.powerStart];
  if (before === null || after === null || before === after) return 'change';
  return after > before ? 'harder' : 'easier';
}

/** Cues of one tick. Jumping with the buttons makes no sound. */
export function cuesOf(
  before: SessionState,
  after: SessionState,
  blocks: FlatBlock[],
  drinkEveryS: number | null,
): Cue[] {
  if (after.elapsedS === before.elapsedS) return [];
  const cues: Cue[] = [];
  const block = currentBlock(blocks, after.positionS);
  const previous = currentBlock(blocks, before.positionS);
  if (block?.index !== previous?.index) cues.push(changeCue(previous, block));
  else if (block && block.startS + block.durationS - after.positionS <= COUNTDOWN_S) {
    cues.push('countdown');
  }
  if (drinkEveryS !== null && after.elapsedS % drinkEveryS === 0) cues.push('drink');
  return cues;
}

/** The reminder goes away by itself. */
export const drinkDue = (elapsedS: number, drinkEveryS: number | null): boolean =>
  drinkEveryS !== null && elapsedS >= drinkEveryS && elapsedS % drinkEveryS < REMINDER_S;

/** The instruction of the workout to show now. */
export function textAt(blocks: FlatBlock[], positionS: number): string | null {
  const block = currentBlock(blocks, positionS);
  if (!block?.texts) return null;
  const offsetS = positionS - block.startS;
  const latest = block.texts.filter((t) => offsetS >= t.offsetS).at(-1);
  if (!latest || offsetS >= latest.offsetS + (latest.durationS ?? TEXT_S)) return null;
  return latest.message;
}
