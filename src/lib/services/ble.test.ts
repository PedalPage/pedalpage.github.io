import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dv } from '../core/ble/test-utils';
import { BleDevices } from './ble';
import { eventLog } from './event-log';
import type { DeviceReading, DeviceRole, DeviceStatus } from './types';

class FakeCharacteristic extends EventTarget {
  value: DataView | null = null;
  writes: number[][] = [];
  answering = true;

  constructor(private readonly readable: DataView = dv()) {
    super();
  }

  readValue = async () => this.readable;
  startNotifications = async () => this;

  notify(...bytes: number[]) {
    this.value = dv(...bytes);
    this.dispatchEvent(new Event('characteristicvaluechanged'));
  }

  async writeValueWithResponse(bytes: Uint8Array) {
    this.writes.push([...bytes]);
    if (this.answering) this.notify(0x80, bytes[0], 0x01);
  }
}

type Services = Record<number, Record<number, FakeCharacteristic>>;

class FakeDevice extends EventTarget {
  gatt = {
    connected: false,
    connect: async () => void (this.gatt.connected = true),
    disconnect: () => {
      if (!this.gatt.connected) return;
      this.gatt.connected = false;
      this.dispatchEvent(new Event('gattserverdisconnected'));
    },
    getPrimaryService: async (uuid: number) => {
      const service = this.services[uuid];
      if (!service) throw new DOMException('no such service', 'NotFoundError');
      return { getCharacteristic: async (id: number) => service[id] };
    },
  };

  constructor(
    readonly name: string,
    private readonly services: Services,
  ) {
    super();
  }
}

function setup(requestDevice: () => Promise<unknown>) {
  vi.stubGlobal('navigator', { bluetooth: { requestDevice } });
  const statuses: [DeviceRole, DeviceStatus][] = [];
  const readings: [DeviceRole, DeviceReading][] = [];
  const devices = new BleDevices({
    onStatus: (role, status) => statuses.push([role, status]),
    onReading: (role, reading) => readings.push([role, reading]),
  });
  return { devices, statuses, readings };
}

function trainer() {
  const bikeData = new FakeCharacteristic();
  const control = new FakeCharacteristic();
  const device = new FakeDevice('VANRYSEL-HT-1234', {
    0x1826: { 0x2ad2: bikeData, 0x2ad9: control },
  });
  return { device, bikeData, control };
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const settle = () => vi.advanceTimersByTimeAsync(0);

describe('BleDevices', () => {
  it('changes nothing when the picker is cancelled', async () => {
    const { devices, statuses } = setup(async () => {
      throw new DOMException('cancelled', 'NotFoundError');
    });
    await devices.connect('hrm');
    expect(statuses).toEqual([]);
  });

  it('reports trainer data, with null for what the trainer does not send', async () => {
    const { device, bikeData } = trainer();
    const { devices, statuses, readings } = setup(async () => device);
    await devices.connect('trainer');
    await settle();
    bikeData.notify(0x40, 0x00, 0xb8, 0x0b, 0xc8, 0x00);
    expect(statuses.at(-1)).toEqual([
      'trainer',
      { status: 'connected', name: 'VANRYSEL-HT-1234', error: undefined },
    ]);
    expect(readings).toEqual([['trainer', { powerW: 200, speedKmh: 30, cadenceRpm: null }]]);
  });

  it('sends the ERG target again after a reconnect', async () => {
    const { device, control } = trainer();
    const { devices } = setup(async () => device);
    devices.setTarget(200);
    await devices.connect('trainer');
    await settle();
    const first = [[0x00], [0x05, 200, 0]];
    expect(control.writes).toEqual(first);
    device.gatt.disconnect();
    await settle();
    expect(control.writes).toEqual([...first, ...first]);
  });

  it('sets the slope again after a reconnect', async () => {
    const { device, control } = trainer();
    const { devices } = setup(async () => device);
    await devices.connect('trainer');
    await settle();
    devices.setSlope(3);
    await settle();
    const first = [[0x00], [0x11, 0, 0, 0x2c, 0x01, 40, 51]];
    expect(control.writes).toEqual(first);
    device.gatt.disconnect();
    await settle();
    expect(control.writes).toEqual([...first, ...first]);
  });

  it('reconnects a trainer that stops answering ERG writes', async () => {
    const { device, control } = trainer();
    const { devices, statuses } = setup(async () => device);
    await devices.connect('trainer');
    await settle();
    control.answering = false;
    devices.setTarget(200);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(statuses.map(([, s]) => s.status)).toEqual([
      'connecting',
      'connected',
      'reconnecting',
      'connected',
    ]);
  });

  it('logs raw packets, ERG writes and their answers', async () => {
    const { device, bikeData } = trainer();
    const { devices } = setup(async () => device);
    eventLog.start();
    await devices.connect('trainer');
    await settle();
    bikeData.notify(0x40, 0x00, 0xb8, 0x0b, 0xc8, 0x00);
    devices.setTarget(200);
    await settle();
    eventLog.stop();
    const text = eventLog.text();
    expect(text).toContain('[trainer] 0x2ad2 [40 00 b8 0b c8 00]');
    expect(text).toContain('[trainer] write [05 c8 00]');
    expect(text).toContain('[trainer] op 0x5: success');
  });

  it('reports no heart rate while the strap has no skin contact', async () => {
    const hr = new FakeCharacteristic();
    const { devices, readings } = setup(
      async () => new FakeDevice('Strap', { 0x180d: { 0x2a37: hr } }),
    );
    await devices.connect('hrm');
    await settle();
    hr.notify(0b110, 140);
    hr.notify(0b100, 140);
    expect(readings.map(([, r]) => r.hrBpm)).toEqual([140, null]);
  });

  it('rejects a speed-only sensor as a cadence sensor', async () => {
    const feature = new FakeCharacteristic(dv(0x01, 0x00));
    const { devices, statuses } = setup(
      async () => new FakeDevice('Speed', { 0x1816: { 0x2a5c: feature } }),
    );
    await devices.connect('cadence');
    await settle();
    expect(statuses.at(-1)?.[1]).toMatchObject({
      status: 'disconnected',
      error: 'This sensor measures speed only, not cadence.',
    });
  });

  it('gives up on a device without the needed service', async () => {
    const { devices, statuses } = setup(async () => new FakeDevice('Other', {}));
    await devices.connect('trainer');
    await settle();
    expect(statuses.at(-1)?.[1].error).toBe('This device has no Fitness Machine service.');
  });
});
