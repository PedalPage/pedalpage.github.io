// Session state machine (see docs/plan.md, "Session behavior"). Pure: the caller feeds a
// 1 Hz tick with the current pedaling/trainer state plus the rider's button presses.
import { powerAt, totalDurationS, type FlatBlock } from '../workout/workout';

export type SessionStatus = 'armed' | 'running' | 'paused' | 'finished';
export type PauseReason = 'auto' | 'manual' | 'trainer';

export interface SessionState {
  status: SessionStatus;
  pauseReason: PauseReason | null;
  /** Position in the workout timeline, seconds. Moves with riding and block navigation. */
  positionS: number;
  /** Seconds actually ridden. */
  elapsedS: number;
  idleS: number;
  /** `elapsedS` at the last resume, for the resume ramp; null if never paused. */
  resumedAtS: number | null;
}

export type SessionEvent =
  | { type: 'tick'; pedaling: boolean; trainerConnected: boolean }
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'stop' }
  | { type: 'next-block' }
  | { type: 'previous-block' };

const AUTO_PAUSE_AFTER_S = 5;
const RAMP_FROM = 0.5;
const RAMP_S = 10;
const MIN_PEDALING_POWER_W = 10;

/** An opened workout: an armed session waiting for the first pedal stroke. */
export function createSession(): SessionState {
  return {
    status: 'armed',
    pauseReason: null,
    positionS: 0,
    elapsedS: 0,
    idleS: 0,
    resumedAtS: null,
  };
}

/** A ride continued after a reload: waits for the trainer, then for pedaling. */
export function restoreSession(positionS: number, elapsedS: number): SessionState {
  return { ...createSession(), status: 'paused', pauseReason: 'trainer', positionS, elapsedS };
}

export function isPedaling(input: { cadenceRpm: number | null; powerW: number | null }): boolean {
  if (input.cadenceRpm !== null) return input.cadenceRpm > 0;
  return (input.powerW ?? 0) >= MIN_PEDALING_POWER_W;
}

export function currentBlock(blocks: FlatBlock[], positionS: number): FlatBlock | null {
  return blocks.find((b) => positionS >= b.startS && positionS < b.startS + b.durationS) ?? null;
}

export const secondsLeft = (block: FlatBlock, positionS: number): number =>
  block.startS + block.durationS - positionS;

function advance(s: SessionState, blocks: FlatBlock[]): SessionState {
  const positionS = s.positionS + 1;
  const status = positionS >= totalDurationS(blocks) ? 'finished' : s.status;
  return { ...s, status, positionS, elapsedS: s.elapsedS + 1 };
}

const paused = (s: SessionState, reason: PauseReason): SessionState => ({
  ...s,
  status: 'paused',
  pauseReason: reason,
  idleS: 0,
});

const resumed = (s: SessionState): SessionState => ({
  ...s,
  status: 'running',
  pauseReason: null,
  idleS: 0,
  resumedAtS: s.elapsedS,
});

function runningTick(s: SessionState, pedaling: boolean, blocks: FlatBlock[]): SessionState {
  if (pedaling) return advance({ ...s, idleS: 0 }, blocks);
  const idleS = s.idleS + 1;
  if (idleS >= AUTO_PAUSE_AFTER_S) return paused(s, 'auto');
  return advance({ ...s, idleS }, blocks);
}

function tick(s: SessionState, e: Extract<SessionEvent, { type: 'tick' }>, blocks: FlatBlock[]) {
  if (s.status === 'finished') return s;
  if (!e.trainerConnected) return s.status === 'running' ? paused(s, 'trainer') : s;
  if (s.status === 'armed') {
    return e.pedaling ? advance({ ...s, status: 'running' }, blocks) : s;
  }
  if (s.status === 'paused') {
    // A manual pause waits for the button; auto and trainer pauses resume on pedaling.
    if (s.pauseReason === 'manual') return s;
    return e.pedaling ? advance(resumed(s), blocks) : { ...s, pauseReason: 'auto' as const };
  }
  return runningTick(s, e.pedaling, blocks);
}

function jump(s: SessionState, blocks: FlatBlock[], direction: 1 | -1): SessionState {
  const block = currentBlock(blocks, s.positionS);
  if (!block) return s;
  const target = blocks[block.index + direction];
  if (target) return { ...s, positionS: target.startS };
  return direction === 1 ? { ...s, status: 'finished' } : { ...s, positionS: 0 };
}

export function step(s: SessionState, e: SessionEvent, blocks: FlatBlock[]): SessionState {
  if (s.status === 'finished') return s;
  switch (e.type) {
    case 'tick':
      return tick(s, e, blocks);
    case 'pause':
      return s.status === 'armed' ? s : paused(s, 'manual');
    case 'resume':
      return s.status === 'paused' ? resumed(s) : s;
    case 'stop':
      return { ...s, status: 'finished' };
    case 'next-block':
      return jump(s, blocks, 1);
    case 'previous-block':
      return jump(s, blocks, -1);
  }
}

function rampFactor(s: SessionState): number {
  if (s.status === 'paused') return RAMP_FROM;
  if (s.resumedAtS === null) return 1;
  const sinceResume = s.elapsedS - s.resumedAtS;
  return Math.min(1, RAMP_FROM + ((1 - RAMP_FROM) * sinceResume) / RAMP_S);
}

/** ERG target in watts for the trainer now; null means no target (free ride or finished). */
export function ergTargetW(s: SessionState, blocks: FlatBlock[], ftpW: number): number | null {
  if (s.status === 'finished') return null;
  const block = currentBlock(blocks, s.positionS);
  if (!block) return null;
  const fraction = powerAt(block, s.positionS - block.startS);
  if (fraction === null) return null;
  return Math.round(fraction * ftpW * rampFactor(s));
}
