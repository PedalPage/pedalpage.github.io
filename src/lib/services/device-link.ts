// Keeps one Bluetooth device connected, without the picker. A lost device is given up on
// after a few attempts, but never during a ride.
import { eventLog } from './event-log';
import type { LinkStatus } from './types';

/** The device lacks something we need, so retrying is pointless. */
export class UnsupportedDeviceError extends Error {
  override name = 'UnsupportedDeviceError';
}

const RETRY_MS = 3000;
const MAX_ATTEMPTS = 5;

export class DeviceLink {
  readonly #gatt: BluetoothRemoteGATTServer;
  #connected = false;
  #closed = false;

  /** `setup` runs after every (re)connect; GATT objects do not survive a disconnect. */
  constructor(
    private readonly device: BluetoothDevice,
    private readonly setup: (gatt: BluetoothRemoteGATTServer) => Promise<void>,
    private readonly onStatus: (status: LinkStatus, error?: string) => void,
    private readonly isRiding: () => boolean,
  ) {
    if (!device.gatt) throw new UnsupportedDeviceError('The device has no GATT server.');
    this.#gatt = device.gatt;
  }

  open(): void {
    this.device.addEventListener('gattserverdisconnected', this.#lost);
    void this.#run('connecting');
  }

  /** For a link that looks connected but no longer answers. */
  drop(): void {
    this.#gatt.disconnect();
    this.#lost();
  }

  close(error?: string): void {
    if (this.#closed) return;
    this.#closed = true;
    this.device.removeEventListener('gattserverdisconnected', this.#lost);
    this.#gatt.disconnect();
    this.onStatus('disconnected', error);
  }

  #lost = (): void => {
    // Also fires for failed attempts, which the running loop already handles.
    if (!this.#connected || this.#closed) return;
    this.#connected = false;
    void this.#run('reconnecting');
  };

  async #run(status: LinkStatus): Promise<void> {
    this.onStatus(status);
    let failed = 0;
    while (!this.#closed) {
      try {
        await this.#gatt.connect();
        await this.setup(this.#gatt);
        if (this.#gatt.connected && !this.#closed) {
          this.#connected = true;
          this.onStatus('connected');
          return;
        }
      } catch (e) {
        eventLog.log('link', `${this.device.name}: attempt failed: ${e}`);
        if (e instanceof UnsupportedDeviceError) return this.close(e.message);
      }
      // Once closed, the same device may already belong to a new link: leave it alone.
      if (this.#closed) return;
      failed = this.isRiding() ? 0 : failed + 1;
      if (status === 'reconnecting' && failed >= MAX_ATTEMPTS) {
        return this.close('The connection was lost. Wake the device up and connect it again.');
      }
      this.#gatt.disconnect();
      await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
    }
  }
}
