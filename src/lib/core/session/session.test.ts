import { describe, expect, it } from 'vitest';
import { flatten, type Workout } from '../workout/workout';
import {
  createSession,
  currentBlock,
  ergTargetW,
  isPedaling,
  restoreSession,
  step,
  type SessionEvent,
  type SessionState,
} from './session';

// 10 s at 50%, 10 s at 100%, 5 s free ride
const blocks = flatten({
  name: '',
  author: '',
  description: '',
  tags: [],
  segments: [
    { type: 'steady', durationS: 10, power: 0.5 },
    { type: 'steady', durationS: 10, power: 1.0 },
    { type: 'free', durationS: 5, maxEffort: false },
  ],
} satisfies Workout);

const FTP = 200;
const pedal: SessionEvent = { type: 'tick', pedaling: true, trainerConnected: true };
const idle: SessionEvent = { type: 'tick', pedaling: false, trainerConnected: true };
const lost: SessionEvent = { type: 'tick', pedaling: true, trainerConnected: false };

const run = (events: SessionEvent[], from: SessionState = createSession()) =>
  events.reduce((s, e) => step(s, e, blocks), from);
const times = (n: number, e: SessionEvent) => Array<SessionEvent>(n).fill(e);

describe('start', () => {
  it('stays armed until the rider pedals', () => {
    const s = run(times(3, idle));
    expect(s).toMatchObject({ status: 'armed', positionS: 0, elapsedS: 0 });
  });

  it('starts the clock at the first pedaling second', () => {
    expect(run([idle, pedal, pedal])).toMatchObject({
      status: 'running',
      positionS: 2,
      elapsedS: 2,
    });
  });

  it('does not start while the trainer is not connected', () => {
    expect(run([lost]).status).toBe('armed');
  });
});

describe('restore', () => {
  it('waits for the trainer and pedaling, then ramps up from where the ride stopped', () => {
    const restored = restoreSession(12, 40);
    expect(run([lost, idle], restored)).toMatchObject({ status: 'paused', positionS: 12 });
    const s = run([lost, idle, pedal], restored);
    expect(s).toMatchObject({ status: 'running', positionS: 13, elapsedS: 41 });
    expect(ergTargetW(s, blocks, FTP)).toBe(110);
  });
});

describe('auto-pause', () => {
  it('keeps running through 4 idle seconds', () => {
    expect(run([pedal, ...times(4, idle), pedal])).toMatchObject({
      status: 'running',
      elapsedS: 6,
    });
  });

  it('pauses on the 5th idle second and stops the clock', () => {
    const s = run([pedal, ...times(5, idle), idle, idle]);
    expect(s).toMatchObject({ status: 'paused', pauseReason: 'auto', elapsedS: 5 });
  });

  it('resumes when the rider pedals again', () => {
    const s = run([pedal, ...times(5, idle), pedal]);
    expect(s).toMatchObject({ status: 'running', pauseReason: null, elapsedS: 6 });
  });
});

describe('manual pause', () => {
  it('pauses on the button and ignores pedaling', () => {
    const s = run([pedal, { type: 'pause' }, pedal, pedal]);
    expect(s).toMatchObject({ status: 'paused', pauseReason: 'manual', elapsedS: 1 });
  });

  it('resumes only with the resume button', () => {
    const s = run([pedal, { type: 'pause' }, { type: 'resume' }, pedal]);
    expect(s).toMatchObject({ status: 'running', elapsedS: 2 });
  });

  it('turns an auto-pause into a manual one when the button is pressed', () => {
    const s = run([pedal, ...times(5, idle), { type: 'pause' }, pedal]);
    expect(s).toMatchObject({ status: 'paused', pauseReason: 'manual' });
  });

  it('is ignored before the session started', () => {
    expect(run([{ type: 'pause' }]).status).toBe('armed');
  });
});

describe('trainer lost', () => {
  it('pauses while the trainer is gone', () => {
    const s = run([pedal, lost, lost]);
    expect(s).toMatchObject({ status: 'paused', pauseReason: 'trainer', elapsedS: 1 });
  });

  it('continues like an auto-pause once the trainer is back', () => {
    expect(run([pedal, lost, idle])).toMatchObject({ status: 'paused', pauseReason: 'auto' });
    expect(run([pedal, lost, pedal])).toMatchObject({ status: 'running', elapsedS: 2 });
  });
});

describe('block navigation', () => {
  it('jumps to the start of the next block', () => {
    const s = run([pedal, pedal, pedal, { type: 'next-block' }]);
    expect(s).toMatchObject({ positionS: 10, elapsedS: 3 });
  });

  it('jumps to the start of the previous block', () => {
    const s = run([...times(12, pedal), { type: 'previous-block' }]);
    expect(s).toMatchObject({ positionS: 0, elapsedS: 12 });
  });

  it('stays at the start of the first block', () => {
    expect(run([pedal, pedal, { type: 'previous-block' }]).positionS).toBe(0);
  });

  it('finishes when skipping past the last block', () => {
    const s = run([pedal, { type: 'next-block' }, { type: 'next-block' }, { type: 'next-block' }]);
    expect(s.status).toBe('finished');
  });
});

describe('finish', () => {
  it('finishes by itself after the last block', () => {
    const s = run(times(25, pedal));
    expect(s).toMatchObject({ status: 'finished', positionS: 25, elapsedS: 25 });
  });

  it('finishes early on stop and ignores later events', () => {
    const s = run([pedal, { type: 'stop' }, pedal, { type: 'resume' }]);
    expect(s).toMatchObject({ status: 'finished', elapsedS: 1 });
  });
});

describe('currentBlock', () => {
  it('finds the block at a position', () => {
    expect(currentBlock(blocks, 0)?.index).toBe(0);
    expect(currentBlock(blocks, 9.5)?.index).toBe(0);
    expect(currentBlock(blocks, 10)?.index).toBe(1);
    expect(currentBlock(blocks, 25)).toBeNull();
  });
});

describe('ergTargetW', () => {
  it('follows the block target while running', () => {
    expect(ergTargetW(run([pedal]), blocks, FTP)).toBe(100);
    expect(ergTargetW(run(times(11, pedal)), blocks, FTP)).toBe(200);
  });

  it('uses the block target before the start', () => {
    expect(ergTargetW(createSession(), blocks, FTP)).toBe(100);
  });

  it('holds 50% of the target while paused', () => {
    expect(ergTargetW(run([...times(11, pedal), { type: 'pause' }]), blocks, FTP)).toBe(100);
  });

  it('ramps from 50% to 100% over 10 s after a pause', () => {
    const paused = run([...times(11, pedal), { type: 'pause' }, { type: 'resume' }]);
    expect(ergTargetW(paused, blocks, FTP)).toBe(100);
    expect(ergTargetW(run([pedal], paused), blocks, FTP)).toBe(110);
    expect(ergTargetW(run(times(5, pedal), paused), blocks, FTP)).toBe(150);
    expect(ergTargetW(run(times(9, pedal), paused), blocks, FTP)).toBeNull(); // free block
  });

  it('caps the ramp at 100%', () => {
    const s = run([pedal, ...times(5, idle), ...times(4, pedal)]);
    // resumed at 5 s, now 4 s later: 50% + 4/10 * 50% = 70% of 100 W
    expect(ergTargetW(s, blocks, FTP)).toBe(70);
    // 10 s after resuming, now in the 100% block
    expect(ergTargetW(run(times(6, pedal), s), blocks, FTP)).toBe(200);
    expect(ergTargetW(run(times(8, pedal), s), blocks, FTP)).toBe(200);
  });

  it('is null in free blocks and after the finish', () => {
    expect(ergTargetW(run(times(21, pedal)), blocks, FTP)).toBeNull();
    expect(ergTargetW(run(times(25, pedal)), blocks, FTP)).toBeNull();
  });
});

describe('isPedaling', () => {
  it('uses cadence when a cadence source exists', () => {
    expect(isPedaling({ cadenceRpm: 80, powerW: 0 })).toBe(true);
    expect(isPedaling({ cadenceRpm: 0, powerW: 150 })).toBe(false);
  });

  it('falls back to power without a cadence source', () => {
    expect(isPedaling({ cadenceRpm: null, powerW: 10 })).toBe(true);
    expect(isPedaling({ cadenceRpm: null, powerW: 9 })).toBe(false);
    expect(isPedaling({ cadenceRpm: null, powerW: null })).toBe(false);
  });
});
