import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SimDevices } from './ble-sim';
import type { DeviceReading } from './types';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

function setup() {
  const statuses: string[] = [];
  const readings: DeviceReading[] = [];
  const everySecond = (onTick: () => void) => {
    const timer = setInterval(onTick, 1000);
    return () => clearInterval(timer);
  };
  const devices = new SimDevices(
    {
      onStatus: (_, s) => statuses.push(s.status),
      onReading: (_, r) => readings.push(r),
    },
    everySecond,
  );
  return { devices, statuses, readings };
}

describe('SimDevices', () => {
  it('settles on the ERG target', async () => {
    const { devices, statuses, readings } = setup();
    devices.setTarget(250);
    await devices.connect('trainer');
    await vi.advanceTimersByTimeAsync(20_000);
    expect(statuses).toEqual(['connecting', 'connected']);
    expect(Math.abs((readings.at(-1)?.powerW ?? 0) - 250)).toBeLessThanOrEqual(4);
  });

  it('stops when the rider does', async () => {
    const { devices, readings } = setup();
    await devices.connect('cadence');
    devices.pedaling = false;
    await vi.advanceTimersByTimeAsync(2000);
    expect(readings.at(-1)).toEqual({ cadenceRpm: 0 });
  });

  it('loses a device for a while, then reconnects it', async () => {
    const { devices, statuses, readings } = setup();
    await devices.connect('trainer');
    await vi.advanceTimersByTimeAsync(3000);
    devices.lose('trainer', 10_000);
    const before = readings.length;
    await vi.advanceTimersByTimeAsync(9000);
    expect(readings).toHaveLength(before);
    expect(statuses.at(-1)).toBe('reconnecting');
    await vi.advanceTimersByTimeAsync(3000);
    expect(statuses.at(-1)).toBe('connected');
    expect(readings.length).toBeGreaterThan(before);
  });

  it('goes silent after a disconnect', async () => {
    const { devices, statuses, readings } = setup();
    await devices.connect('hrm');
    await vi.advanceTimersByTimeAsync(3000);
    devices.disconnect('hrm');
    const before = readings.length;
    await vi.advanceTimersByTimeAsync(5000);
    expect(before).toBeGreaterThan(0);
    expect(readings).toHaveLength(before);
    expect(statuses.at(-1)).toBe('disconnected');
  });
});
