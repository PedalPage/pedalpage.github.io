// Simulated devices, to use the app without hardware (simulator mode).
import { startTicker } from './ticker';
import type { DeviceListener, DeviceReading, DeviceRole, DeviceService } from './types';

const NAMES: Record<DeviceRole, string> = {
  trainer: 'Simulated trainer',
  hrm: 'Simulated HR strap',
  cadence: 'Simulated cadence sensor',
};

const CONNECT_MS = 500;
const FREE_RIDE_W = 120;
const W_PER_SLOPE_PERCENT = 40;
export const DEFAULT_CADENCE = 88;

const around = (value: number, spread: number) =>
  Math.round(value + (Math.random() * 2 - 1) * spread);

export class SimDevices implements DeviceService {
  /** Stops what a device is doing now. */
  readonly #stops = new Map<DeviceRole, () => void>();
  /** Whether the simulated rider is turning the pedals. */
  pedaling = true;
  cadenceRpm = DEFAULT_CADENCE;
  /** Added to the heart rate the power would give. */
  extraBpm = 0;
  #targetW: number | null = null;
  #slope = 0;
  #powerW = 0;
  #hrBpm = 90;

  /** The ticker runs in a worker: timers of a hidden page slow down, real sensors do not. */
  constructor(
    private readonly listener: DeviceListener,
    private readonly everySecond = startTicker,
  ) {}

  async connect(role: DeviceRole): Promise<void> {
    this.#stop(role);
    this.listener.onStatus(role, { status: 'connecting', name: NAMES[role] });
    this.#connectAfter(role, CONNECT_MS);
  }

  /** The connection breaks and comes back by itself, like a real link that reconnects. */
  lose(role: DeviceRole, ms: number): void {
    this.#stop(role);
    this.listener.onStatus(role, { status: 'reconnecting', name: NAMES[role] });
    this.#connectAfter(role, ms);
  }

  disconnect(role: DeviceRole): void {
    this.#stop(role);
    this.listener.onStatus(role, { status: 'disconnected', name: NAMES[role] });
  }

  setTarget(watts: number | null): void {
    this.#targetW = watts;
    this.#slope = 0;
  }

  setSlope(percent: number): void {
    this.#targetW = null;
    this.#slope = percent;
  }

  #connectAfter(role: DeviceRole, ms: number): void {
    const connected = () => {
      this.listener.onStatus(role, { status: 'connected', name: NAMES[role] });
      const tick = () => this.listener.onReading(role, this.#read(role));
      this.#stops.set(role, this.everySecond(tick));
    };
    const timer = setTimeout(connected, ms);
    this.#stops.set(role, () => clearTimeout(timer));
  }

  #stop(role: DeviceRole): void {
    this.#stops.get(role)?.();
    this.#stops.delete(role);
  }

  #read(role: DeviceRole): DeviceReading {
    if (role === 'cadence') return { cadenceRpm: this.pedaling ? around(this.cadenceRpm, 3) : 0 };
    if (role === 'hrm') {
      // Heart rate follows power slowly.
      this.#hrBpm += (90 + this.#powerW * 0.3 - this.#hrBpm) * 0.03;
      return { hrBpm: around(this.#hrBpm, 1) + this.extraBpm };
    }
    const freeW = Math.max(0, FREE_RIDE_W + this.#slope * W_PER_SLOPE_PERCENT);
    const aimW = this.pedaling ? (this.#targetW ?? freeW) : 0;
    this.#powerW += (aimW - this.#powerW) * 0.4;
    // No trainer cadence, like the real one (see docs/plan.md, Spike findings).
    return {
      powerW: Math.max(0, around(this.#powerW, 3)),
      speedKmh: 10 * Math.cbrt(this.#powerW / 8),
      cadenceRpm: null,
    };
  }
}
