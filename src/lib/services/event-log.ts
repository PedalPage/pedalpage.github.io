// Optional diagnostic log, kept in memory and saved by the rider as a file.
export class EventLog {
  #lines: string[] = [];
  #enabled = false;

  /** Continues the existing log, if there is one. */
  start(): void {
    if (this.#enabled) return;
    this.#enabled = true;
    this.log('app', `log started, ${navigator.userAgent}`);
  }

  /** What was recorded stays available until it is cleared. */
  stop(): void {
    this.log('app', 'log stopped');
    this.#enabled = false;
  }

  clear(): void {
    this.#lines = [];
    this.log('app', `log cleared, ${navigator.userAgent}`);
  }

  log(source: string, message: string): void {
    if (this.#enabled) this.#lines.push(`${new Date().toISOString()} [${source}] ${message}`);
  }

  text(): string {
    return this.#lines.map((line) => `${line}\n`).join('');
  }

  /** The newest `count` lines, for showing on the page. */
  tail(count: number): string {
    return this.#lines.slice(-count).join('\n');
  }
}

export const eventLog = new EventLog();

export const hex = (data: DataView | Uint8Array): string =>
  Array.from(new Uint8Array(data.buffer, data.byteOffset, data.byteLength), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join(' ');
