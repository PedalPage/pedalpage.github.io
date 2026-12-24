// The device interface shared by the real (`ble.ts`) and simulated (`ble-sim.ts`) services.

export type DeviceRole = 'trainer' | 'hrm' | 'cadence';

export type LinkStatus = 'disconnected' | 'connecting' | 'connected' | 'reconnecting';

/** Latest values of one device; null means the device did not report that value. */
export interface DeviceReading {
  powerW?: number | null;
  speedKmh?: number | null;
  cadenceRpm?: number | null;
  hrBpm?: number | null;
}

export interface DeviceStatus {
  status: LinkStatus;
  name: string;
  /** Why the device was given up on, if it was. */
  error?: string;
}

export interface DeviceListener {
  onStatus(role: DeviceRole, status: DeviceStatus): void;
  onReading(role: DeviceRole, reading: DeviceReading): void;
}

export interface DeviceService {
  /** Opens the device picker, so it needs a click. Cancelling the picker changes nothing. */
  connect(role: DeviceRole): Promise<void>;
  disconnect(role: DeviceRole): void;
  /** ERG target, kept across reconnects; null releases the trainer. */
  setTarget(watts: number | null): void;
  /** Simulated road in place of ERG, kept across reconnects until the next `setTarget`. */
  setSlope(percent: number): void;
}
