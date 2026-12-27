import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { restoreSession } from '../core/session/session';
import type { Workout } from '../core/workout/workout';
import { closeRide, Ride, type RideInput, type RidePlan } from './session';
import { PedalStore } from './store';

const workout: Workout = {
  name: 'Test',
  author: '',
  description: '',
  tags: [],
  segments: [
    { type: 'steady', durationS: 15, power: 0.5 },
    { type: 'steady', durationS: 10, power: 1 },
  ],
};

const T0 = 1_800_000_000_000;
const riding: RideInput = {
  trainerConnected: true,
  powerW: 100,
  speedKmh: 30,
  hrBpm: 120,
  cadenceRpm: 90,
};
const resting: RideInput = { ...riding, powerW: 0, cadenceRpm: 0 };

let store: PedalStore;
let n = 0;
beforeEach(() => {
  store = new PedalStore(`ride-test-${n++}`);
});
afterEach(() => store.destroy());

function start(
  resume?: RidePlan['resume'],
  options = { cadenceGuard: true, drinkEveryS: null as number | null, slope: 0 },
  plan = workout,
) {
  const cues: string[] = [];
  const targets: (number | string | null)[] = [];
  const onSaved = vi.fn();
  const onError = vi.fn();
  const ride = new Ride(
    { workout: plan, ftpW: 200, resume },
    {
      store,
      setTarget: (w) => targets.push(w),
      setSlope: (percent) => targets.push(`${percent}%`),
      onSaved,
      onError,
      onStored: () => {},
      onCue: (cue) => cues.push(cue),
      options: () => options,
    },
  );
  let now = T0;
  const tick = (count: number, input = riding, jitterMs = 0) => {
    for (let i = 0; i < count; i++) {
      ride.tick(input, now + (i % 2) * jitterMs);
      now += 1000;
    }
  };
  return { ride, targets, cues, onSaved, onError, tick };
}

describe('Ride', () => {
  it('sets the target when armed and stores nothing until the rider pedals', async () => {
    const { ride, targets, tick } = start();
    tick(20, resting);
    await ride.save();
    expect(targets).toEqual([100]);
    expect(await store.sessions()).toEqual([]);
  });

  it('rides a free block on the chosen slope, also when it changes, then goes back to ERG', () => {
    const options = { cadenceGuard: true, drinkEveryS: null, slope: -2.4 };
    const { targets, tick } = start(undefined, options, {
      ...workout,
      segments: [
        { type: 'steady', durationS: 5, power: 0.5 },
        { type: 'free', durationS: 10, maxEffort: false },
        { type: 'steady', durationS: 5, power: 0.5 },
      ],
    });
    tick(8);
    expect(targets).toEqual([100, '-2.4%']);
    options.slope = -2.2;
    tick(8);
    expect(targets).toEqual([100, '-2.4%', '-2.2%', 100]);
  });

  it('releases the trainer after a free block at the end', () => {
    const options = { cadenceGuard: true, drinkEveryS: null, slope: 1 };
    const { ride, targets, tick } = start(undefined, options, {
      ...workout,
      segments: [{ type: 'free', durationS: 5, maxEffort: false }],
    });
    tick(8);
    expect(targets).toEqual(['1%']);
    tick(1, resting);
    expect(targets).toEqual(['1%', null]);
    expect(ride.released).toBe(true);
  });

  it('saves by itself every 10 ridden seconds, so a crash loses little', async () => {
    const { tick } = start();
    tick(3, resting);
    tick(9);
    tick(1);
    await vi.waitFor(async () =>
      expect(await store.unfinishedSession()).toMatchObject({
        startedAt: T0 + 3000,
        ftpW: 200,
        positionS: 10,
      }),
    );
    const session = await store.unfinishedSession();
    expect(await store.samples(session!.id)).toHaveLength(10);
  });

  it('tags each second with the block it was ridden in', async () => {
    const { ride, tick, onSaved } = start();
    tick(25);
    await ride.save();
    const samples = await store.samples(onSaved.mock.calls[0][0]);
    expect(samples.map((s) => s.blockIndex)).toEqual([...Array(15).fill(0), ...Array(10).fill(1)]);
  });

  it('hides timer jitter but keeps real pauses as gaps', async () => {
    const { ride, tick, onSaved } = start();
    tick(8, riding, 80);
    ride.press('pause');
    tick(5);
    ride.press('resume');
    tick(8, riding, 80);
    ride.press('stop');
    await ride.save();
    const id = onSaved.mock.calls[0][0];
    const times = (await store.samples(id)).map((s) => s.t);
    const steps = times.slice(1).map((t, i) => t - times[i]);
    expect(steps).toHaveLength(15);
    expect(steps.filter((step) => step !== 1000)).toHaveLength(1);
    expect(steps[7]).toBeGreaterThan(1000);
  });

  it('holds the last target after the end until the rider stops', async () => {
    const { ride, targets, tick, onSaved } = start();
    tick(25);
    await ride.save();
    expect(onSaved).toHaveBeenCalled();
    expect(await store.unfinishedSession()).toBeNull();
    tick(5);
    expect(ride.released).toBe(false);
    expect(targets).toEqual([100, 200]);
    tick(1, resting);
    expect(ride.released).toBe(true);
    expect(targets).toEqual([100, 200, null]);
  });

  it('releases at once when stopped before the first pedal stroke', async () => {
    const { ride, targets, onSaved } = start();
    ride.press('stop');
    await ride.save();
    expect(ride.released).toBe(true);
    expect(targets).toEqual([100, null]);
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('continues a stored ride', async () => {
    const first = start();
    first.tick(12);
    await first.ride.save();
    const { id, positionS } = (await store.unfinishedSession())!;
    const { ride, tick, onSaved } = start({
      id,
      state: restoreSession(positionS!, 12),
      samples: await store.samples(id),
      powerDeltas: {},
      lengthDeltas: {},
      hrLimits: {},
    });
    expect(ride.stats[0].seconds).toBe(12);
    expect(ride.trace[0]).toHaveLength(12);
    tick(30, { ...riding, trainerConnected: false });
    tick(13);
    await ride.save();
    expect(onSaved).toHaveBeenCalledWith(id);
    expect(await store.sessions()).toHaveLength(1);
    expect(await store.samples(id)).toHaveLength(25);
  });

  it('sends a fine-tuned target at once and stores the changes', async () => {
    const { ride, targets, tick } = start();
    tick(3);
    ride.adjust('power', 0, 1);
    ride.adjust('power', 1, -1);
    ride.adjust('length', 1, 10);
    expect(targets).toEqual([100, 101]);
    expect(ride.blocks[1]).toMatchObject({ startS: 15, durationS: 20 });
    await ride.save();
    expect(await store.unfinishedSession()).toMatchObject({
      blockDeltas: { 0: 1, 1: -1 },
      lengthDeltas: { 1: 10 },
    });
  });

  it('warns off target, and stops warning in a pause', () => {
    const { ride, tick } = start();
    tick(13, { ...riding, powerW: 80 });
    expect(ride.powerWatch.off).toBe('low');
    expect(ride.cadenceWatch.off).toBeNull();
    ride.press('pause');
    tick(1, { ...riding, powerW: 80 });
    expect(ride.powerWatch.off).toBeNull();
  });

  it('stores the target each second was ridden with', async () => {
    const { ride, tick } = start();
    tick(5);
    ride.adjust('power', 0, -10);
    tick(5);
    await ride.save();
    const { id } = (await store.unfinishedSession())!;
    const targets = (await store.samples(id)).map((s) => s.targetW);
    expect(targets).toEqual([...Array(5).fill(100), ...Array(5).fill(90)]);
  });

  it('halves the target at low cadence and brings it back with a ramp', () => {
    const { ride, targets, tick } = start();
    ride.adjust('length', 0, 100);
    tick(11);
    tick(5, { ...riding, cadenceRpm: 55 });
    expect(targets).toEqual([100, 50]);
    expect(ride.backRpm).toBe(75);
    expect(ride.powerWatch.off).toBeNull();
    tick(3, { ...riding, cadenceRpm: 80 });
    expect(ride.backRpm).toBeNull();
    tick(10);
    expect(targets.slice(1)).toEqual([50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100]);
  });

  it('keeps the target at low cadence when the guard is off', () => {
    const { targets, tick } = start(undefined, {
      cadenceGuard: false,
      drinkEveryS: null,
      slope: 0,
    });
    tick(14, { ...riding, cadenceRpm: 50 });
    expect(targets).toEqual([100]);
  });

  it('offers an easier target over the heart rate limit, and leaves the decision open', async () => {
    const { ride, targets, cues, tick } = start();
    ride.adjust('length', 0, 100);
    ride.limitHeartRate(0, { bpm: 110, afterS: 40, reduceToW: 90 });
    tick(39);
    expect(ride.offeredW).toBeNull();
    tick(2);
    expect(ride.offeredW).toBe(90);
    expect(cues).toEqual(['heart-rate']);
    expect(targets).toEqual([100]);
    ride.easeOff();
    expect(ride.offeredW).toBeNull();
    tick(3);
    expect(targets).toEqual([100, 90]);
    await ride.save();
    const session = (await store.unfinishedSession())!;
    expect(session.hrLimits).toEqual({ 0: { bpm: 110, afterS: 40, reduceToW: 90 } });
    const stored = (await store.samples(session.id)).map((s) => s.targetW);
    expect([stored[40], stored[41]]).toEqual([100, 90]);
  });

  it('gives a sign before and at a block change, and to drink', () => {
    const { cues, tick } = start(undefined, { cadenceGuard: true, drinkEveryS: 5, slope: 0 });
    tick(16);
    expect(cues).toEqual([
      'drink',
      'drink',
      ...['countdown', 'countdown', 'countdown'],
      'harder',
      'drink',
    ]);
  });

  it('rides a lengthened block to its new end', () => {
    const { ride, tick } = start();
    tick(3);
    ride.adjust('length', 0, 10);
    tick(21);
    expect(ride.targetW).toBe(100);
    tick(1);
    expect(ride.targetW).toBe(200);
    expect(ride.stats[0].seconds).toBe(25);
  });

  it('keeps samples after a failed write and stores them on the next one', async () => {
    const { ride, tick, onError } = start();
    tick(5);
    vi.spyOn(store, 'appendSamples').mockRejectedValueOnce(new Error('disk full'));
    await ride.save();
    await ride.save();
    expect(onError).toHaveBeenCalledTimes(1);
    const sessions = await store.sessions();
    expect(sessions).toHaveLength(1);
    expect(await store.samples(sessions[0].id)).toHaveLength(5);
  });
});

describe('closeRide', () => {
  it('ends the ride at its last second', async () => {
    const { ride, tick } = start();
    tick(5);
    await ride.save();
    const { id } = (await store.unfinishedSession())!;
    await closeRide(store, id);
    expect(await store.session(id)).toMatchObject({ finished: true, endedAt: T0 + 5000 });
  });

  it('drops a ride without any samples', async () => {
    const id = await store.startSession({ startedAt: T0, workout, ftpW: 200, blockDeltas: {} });
    await closeRide(store, id);
    expect(await store.session(id)).toBeNull();
  });
});
