// Workout model. Power is a fraction of FTP everywhere in core/; watts come later, per rider.

export interface Effort {
  durationS: number;
  power: number;
  cadence?: number;
}

/** A message for the rider. */
export interface WorkoutText {
  offsetS: number;
  message: string;
  /** How long it stays, if the file says so. */
  durationS?: number;
}

/** Heart rate limit as authored; `power` is the easier target to offer. */
export interface WorkoutHrLimit {
  bpm: number;
  afterS: number;
  power?: number;
}

interface Extras {
  /** Offsets count from the start of the whole element, over all repeats. */
  texts?: WorkoutText[];
  hrLimit?: WorkoutHrLimit;
}

/** One element of a workout as authored, before intervals are expanded. */
export type Segment = Extras & Element;

type Element =
  | ({ type: 'steady' } & Effort)
  | {
      type: 'ramp';
      role: 'warmup' | 'cooldown' | 'ramp';
      durationS: number;
      powerStart: number;
      powerEnd: number;
      cadence?: number;
    }
  | { type: 'intervals'; repeat: number; on: Effort; off: Effort }
  | { type: 'free'; durationS: number; maxEffort: boolean };

export interface Workout {
  name: string;
  author: string;
  description: string;
  tags: string[];
  segments: Segment[];
}

export type BlockKind =
  'warmup' | 'cooldown' | 'ramp' | 'steady' | 'on' | 'off' | 'free' | 'max-effort';

/** One block of the timeline the rider actually rides. Free blocks have no power target. */
export interface FlatBlock {
  index: number;
  kind: BlockKind;
  startS: number;
  durationS: number;
  powerStart: number | null;
  powerEnd: number | null;
  cadence?: number;
  repeat?: { n: number; of: number };
  /** Offsets count from the start of the block. */
  texts?: WorkoutText[];
  hrLimit?: WorkoutHrLimit;
}

type Draft = Omit<FlatBlock, 'index' | 'startS'>;

const withCadence = (draft: Draft, cadence: number | undefined): Draft =>
  cadence === undefined ? draft : { ...draft, cadence };

function effortBlock(kind: 'steady' | 'on' | 'off', e: Effort): Draft {
  return withCadence(
    { kind, durationS: e.durationS, powerStart: e.power, powerEnd: e.power },
    e.cadence,
  );
}

function expand(s: Segment): Draft[] {
  switch (s.type) {
    case 'steady':
      return [effortBlock('steady', s)];
    case 'ramp':
      return [
        withCadence(
          { kind: s.role, durationS: s.durationS, powerStart: s.powerStart, powerEnd: s.powerEnd },
          s.cadence,
        ),
      ];
    case 'intervals':
      return Array.from({ length: s.repeat }, (_, i) => {
        const repeat = { n: i + 1, of: s.repeat };
        return [
          { ...effortBlock('on', s.on), repeat },
          { ...effortBlock('off', s.off), repeat },
        ];
      }).flat();
    case 'free':
      return [
        {
          kind: s.maxEffort ? 'max-effort' : 'free',
          durationS: s.durationS,
          powerStart: null,
          powerEnd: null,
        },
      ];
  }
}

export const segmentDurationS = (s: Segment): number =>
  expand(s).reduce((sum, block) => sum + block.durationS, 0);

/** Gives each block its part of the texts, and the limit to all but the recoveries. */
function withExtras(drafts: Draft[], { texts = [], hrLimit }: Extras): Draft[] {
  let startS = 0;
  return drafts.map((draft) => {
    const from = startS;
    startS += draft.durationS;
    const own = texts
      .filter((t) => t.offsetS >= from && t.offsetS < from + draft.durationS)
      .map((t) => ({ ...t, offsetS: t.offsetS - from }));
    return {
      ...draft,
      ...(own.length > 0 && { texts: own }),
      ...(hrLimit && draft.kind !== 'off' && { hrLimit }),
    };
  });
}

/** Expands a workout into the ordered blocks of its timeline. */
export function flatten(workout: Workout): FlatBlock[] {
  let startS = 0;
  return workout.segments
    .flatMap((s) => withExtras(expand(s), s))
    .map((draft, index) => {
      const block = { index, startS, ...draft };
      startS += draft.durationS;
      return block;
    });
}

export function totalDurationS(blocks: FlatBlock[]): number {
  const last = blocks.at(-1);
  return last ? last.startS + last.durationS : 0;
}

/** False for free blocks. */
export const hasTarget = <T extends Pick<FlatBlock, 'powerStart' | 'powerEnd'>>(
  block: T,
): block is T & { powerStart: number; powerEnd: number } =>
  block.powerStart !== null && block.powerEnd !== null;

/** Target power (FTP fraction) at `offsetS` seconds into the block; null for free blocks. */
export function powerAt(block: FlatBlock, offsetS: number): number | null {
  if (!hasTarget(block)) return null;
  if (block.durationS <= 0) return block.powerEnd;
  const t = Math.min(Math.max(offsetS / block.durationS, 0), 1);
  return block.powerStart + (block.powerEnd - block.powerStart) * t;
}
