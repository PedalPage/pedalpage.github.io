import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DeviceLink, UnsupportedDeviceError } from './device-link';

class FakeDevice extends EventTarget {
  failures = 0;
  connects = 0;
  gatt = {
    connected: false,
    connect: async () => {
      this.connects++;
      if (this.failures-- > 0) throw new Error('asleep');
      this.gatt.connected = true;
    },
    disconnect: () => this.lose(),
  };

  lose() {
    if (!this.gatt.connected) return;
    this.gatt.connected = false;
    this.dispatchEvent(new Event('gattserverdisconnected'));
  }
}

function linkTo(device: FakeDevice, setup = async () => {}, isRiding = () => false) {
  const log: string[] = [];
  const link = new DeviceLink(
    device as unknown as BluetoothDevice,
    setup,
    (status, error) => log.push(error ? `${status}: ${error}` : status),
    isRiding,
  );
  return { link, log };
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const settle = () => vi.advanceTimersByTimeAsync(0);

describe('DeviceLink', () => {
  it('retries the first connect until a sleeping sensor answers', async () => {
    const device = new FakeDevice();
    device.failures = 20;
    const { link, log } = linkTo(device);
    link.open();
    await vi.advanceTimersByTimeAsync(20 * 3000);
    expect(device.connects).toBe(21);
    expect(log).toEqual(['connecting', 'connected']);
  });

  it('reconnects and sets the device up again after a drop', async () => {
    const device = new FakeDevice();
    const setup = vi.fn(async () => {});
    const { link, log } = linkTo(device, setup);
    link.open();
    await settle();
    device.lose();
    await settle();
    expect(setup).toHaveBeenCalledTimes(2);
    expect(log).toEqual(['connecting', 'connected', 'reconnecting', 'connected']);
  });

  it('drop() starts exactly one reconnect', async () => {
    const device = new FakeDevice();
    const { link, log } = linkTo(device);
    link.open();
    await settle();
    link.drop();
    await settle();
    expect(device.connects).toBe(2);
    expect(log.at(-1)).toBe('connected');
  });

  it('retries when setup fails', async () => {
    const device = new FakeDevice();
    const setup = vi.fn(async () => {});
    setup.mockRejectedValueOnce(new Error('lost while discovering'));
    const { link, log } = linkTo(device, setup);
    link.open();
    await vi.advanceTimersByTimeAsync(3000);
    expect(log).toEqual(['connecting', 'connected']);
  });

  it('gives up on an unsupported device', async () => {
    const device = new FakeDevice();
    const { link, log } = linkTo(device, async () => {
      throw new UnsupportedDeviceError('no crank data');
    });
    link.open();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(device.connects).toBe(1);
    expect(log).toEqual(['connecting', 'disconnected: no crank data']);
  });

  it('gives up on a lost device after 5 attempts when there is no ride', async () => {
    const device = new FakeDevice();
    const { link, log } = linkTo(device);
    link.open();
    await settle();
    device.failures = Infinity;
    device.lose();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(device.connects).toBe(1 + 5);
    expect(log.slice(2)).toEqual([
      'reconnecting',
      'disconnected: The connection was lost. Wake the device up and connect it again.',
    ]);
  });

  it('keeps retrying during a ride, and counts the attempts only after it', async () => {
    let riding = true;
    const device = new FakeDevice();
    const { link, log } = linkTo(device, undefined, () => riding);
    link.open();
    await settle();
    device.failures = Infinity;
    device.lose();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(log.at(-1)).toBe('reconnecting');
    const during = device.connects;
    riding = false;
    await vi.advanceTimersByTimeAsync(60_000);
    expect(device.connects).toBe(during + 5);
    expect(log.at(-1)).toMatch(/^disconnected/);
  });

  it('stops retrying once closed', async () => {
    const device = new FakeDevice();
    device.failures = Infinity;
    const { link, log } = linkTo(device);
    link.open();
    await settle();
    link.close();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(device.connects).toBe(1);
    expect(log).toEqual(['connecting', 'disconnected']);
  });
});
