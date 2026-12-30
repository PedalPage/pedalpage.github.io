// Connected devices and their live values, shared by all pages.
import { errorText } from './core/error-text';
import { BleDevices } from './services/ble';
import { DEFAULT_CADENCE, SimDevices } from './services/ble-sim';
import { eventLog } from './services/event-log';
import { download } from './services/files';
import type { DeviceReading, DeviceRole, DeviceStatus } from './services/types';
import { simulated } from './simulator';

interface DeviceState extends DeviceStatus {
  reading: DeviceReading | null;
  /** When the reading arrived, on the `performance.now()` clock. */
  readAt: number;
}

const initial = (): DeviceState => ({ status: 'disconnected', name: '', reading: null, readAt: 0 });

const SIMULATED_LOSS_MS = 10_000;
// Not 'pedalpage-log': every ride used to set that one to 'on'.
const LOG_KEY = 'pedalpage-record-log';

class Devices {
  simulatedPedaling = $state(true);
  simulatedCadence = $state(DEFAULT_CADENCE);
  simulatedExtraBpm = $state(0);
  logging = $state(localStorage.getItem(LOG_KEY) === 'on');
  readonly state = $state<Record<DeviceRole, DeviceState>>({
    trainer: initial(),
    hrm: initial(),
    cadence: initial(),
  });
  readonly #service = new (simulated ? SimDevices : BleDevices)({
    onStatus: (role, status) => {
      eventLog.log(role, `status ${JSON.stringify(status)}`);
      // Values from before a drop must not look live.
      this.state[role] = { ...status, reading: null, readAt: 0 };
    },
    onReading: (role, reading) => {
      eventLog.log(role, `reading ${JSON.stringify(reading)}`);
      this.state[role].reading = reading;
      this.state[role].readAt = performance.now();
    },
  });

  constructor() {
    if (this.logging) eventLog.start();
    if (simulated) {
      for (const role of ['trainer', 'hrm', 'cadence'] as const) void this.connect(role);
    }
    // Browsers slow timers down in hidden tabs and minimized windows.
    document.addEventListener('visibilitychange', () =>
      eventLog.log('app', `page ${document.visibilityState}`),
    );
  }

  setLogging(on: boolean): void {
    this.logging = on;
    localStorage.setItem(LOG_KEY, on ? 'on' : 'off');
    if (on) eventLog.start();
    else eventLog.stop();
  }

  downloadLog(): void {
    const stamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
    download(`pedalpage-${stamp}.log`, eventLog.text(), 'text/plain');
  }

  async connect(role: DeviceRole): Promise<void> {
    try {
      await this.#service.connect(role);
    } catch (e) {
      eventLog.log(role, `connect failed: ${e}`);
      this.state[role].error = errorText(e);
    }
  }

  disconnect(role: DeviceRole): void {
    this.#service.disconnect(role);
  }

  setRiding(on: boolean): void {
    if (this.#service instanceof BleDevices) this.#service.riding = on;
  }

  setSimulatedPedaling(on: boolean): void {
    this.simulatedPedaling = on;
    if (this.#service instanceof SimDevices) this.#service.pedaling = on;
  }

  simulateCadence(rpm: number): void {
    this.simulatedCadence = rpm;
    if (this.#service instanceof SimDevices) this.#service.cadenceRpm = rpm;
  }

  simulateExtraBpm(bpm: number): void {
    this.simulatedExtraBpm = bpm;
    if (this.#service instanceof SimDevices) this.#service.extraBpm = bpm;
  }

  simulateTrainerLoss(): void {
    if (this.#service instanceof SimDevices) this.#service.lose('trainer', SIMULATED_LOSS_MS);
  }

  setTarget(watts: number | null): void {
    eventLog.log('app', watts === null ? 'ERG released' : `ERG target ${watts} W`);
    this.#service.setTarget(watts);
  }

  setSlope(percent: number): void {
    eventLog.log('app', `slope ${percent}%`);
    this.#service.setSlope(percent);
  }
}

export const devices = new Devices();
