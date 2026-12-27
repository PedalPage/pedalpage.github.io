// Sends ERG targets and slopes over one trainer connection: one write at a time, latest target wins.
import {
  requestControl,
  setTargetPower,
  simulateRoad,
  stop,
  type ControlPointResult,
} from '../core/ble/ftms';

/** Writes to the control point and resolves with the trainer's answer. */
export type ControlPointCommand = (bytes: Uint8Array) => Promise<ControlPointResult>;

const KEEP_ALIVE_MS = 10_000;
const MAX_FAILURES = 2;

export class ErgWriter {
  #target: number | null = null;
  /** Slope of the simulated road in percent; never set together with a target. */
  #slope: number | null = null;
  #dirty = false;
  #busy = false;
  #hasControl = false;
  /** The trainer refused the slope for want of control. */
  #slopeRefused = false;
  #failures = 0;
  #closed = false;
  readonly #keepAlive: ReturnType<typeof setInterval>;

  constructor(
    private readonly command: ControlPointCommand,
    private readonly onLinkDown: () => void,
  ) {
    this.#keepAlive = setInterval(() => {
      if (this.#target !== null || this.#slopeRefused) this.#request();
    }, KEEP_ALIVE_MS);
  }

  setTarget(watts: number | null): void {
    if (watts === this.#target && this.#slope === null) return;
    this.#target = watts;
    this.#slope = null;
    this.#request();
  }

  setSlope(percent: number): void {
    this.#target = null;
    this.#slope = percent;
    this.#request();
  }

  close(): void {
    this.#closed = true;
    clearInterval(this.#keepAlive);
  }

  #request(): void {
    this.#dirty = true;
    if (!this.#busy) void this.#flush();
  }

  async #flush(): Promise<void> {
    this.#busy = true;
    while (this.#dirty && !this.#closed) {
      try {
        await this.#send();
        this.#failures = 0;
      } catch {
        this.#dirty = true;
        if (++this.#failures >= MAX_FAILURES && !this.#closed) {
          this.close();
          this.onLinkDown();
        }
      }
    }
    this.#busy = false;
  }

  async #send(): Promise<void> {
    if ((this.#target ?? this.#slope) !== null && !this.#hasControl) {
      this.#hasControl = (await this.command(requestControl())) === 'success';
    }
    // Read the target only now: it may have changed while control was requested.
    this.#dirty = false;
    this.#slopeRefused = false;
    if (this.#target !== null) {
      const result = await this.command(setTargetPower(this.#target));
      // The keep-alive asks for control again.
      if (result === 'control-not-permitted') this.#hasControl = false;
    } else if (this.#hasControl) {
      await this.#simulate(this.#slope);
    } else {
      this.#slopeRefused = this.#slope !== null;
    }
  }

  /** Null releases the trainer with a flat road. */
  async #simulate(slope: number | null): Promise<void> {
    const result = await this.command(simulateRoad(slope ?? 0));
    if (result === 'success') return;
    this.#hasControl = false;
    if (slope !== null && result === 'control-not-permitted') {
      // The keep-alive asks for control again.
      this.#slopeRefused = true;
      return;
    }
    // Stop alone does not lift the ERG load on the D100, so it is only the fallback.
    await this.command(stop());
  }
}
