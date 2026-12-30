// @vitest-environment happy-dom
import 'fake-indexeddb/auto';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { workoutOf } from './core/test-ride';
import { devices } from './devices.svelte';
import { ride } from './ride.svelte';
import { rideStore } from './settings.svelte';

let second: () => void;
vi.mock('./services/ticker', () => ({
  startTicker: (onTick: () => void) => {
    second = onTick;
    return () => {};
  },
}));
vi.mock('./services/sound', () => ({ playCue: vi.fn(), prepareSound: vi.fn() }));

const workout = workoutOf({ type: 'steady', durationS: 60, power: 0.7 });

function pedal(powerW: number) {
  devices.state.trainer = {
    status: 'connected',
    name: 'Trainer',
    reading: { powerW },
    readAt: performance.now(),
  };
}

function seconds(count: number) {
  for (let i = 0; i < count; i++) second();
}

beforeEach(() => {
  pedal(140);
  ride.start(workout, 200);
});
afterEach(() => ride.close());

it('has the trainer until the rider stops pedaling after the end', () => {
  expect(ride.active).toBe(true);
  seconds(60);
  expect(ride.view?.state.status).toBe('finished');
  expect(ride.active).toBe(true);
  pedal(0);
  seconds(1);
  expect(ride.active).toBe(false);
});

it('takes the error back once a later save works', async () => {
  const broken = vi.spyOn(rideStore, 'appendSamples').mockRejectedValue(new Error('disk full'));
  seconds(10);
  await vi.waitFor(() => expect(ride.error).toBe('Saving failed: disk full'));
  broken.mockRestore();
  seconds(10);
  await vi.waitFor(() => expect(ride.error).toBe(''));
});

it('leaves the diagnostic log off', () => {
  expect(devices.logging).toBe(false);
});
