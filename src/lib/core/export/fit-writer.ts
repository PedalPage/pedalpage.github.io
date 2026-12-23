// Minimal FIT protocol writer: file header, definition + data messages, CRC. Only the base
// types an activity file needs; no developer fields, little-endian throughout.

export type BaseType = 'enum' | 'uint8' | 'uint16' | 'uint32' | 'uint32z' | 'string';

const BASE_TYPES: Record<BaseType, { code: number; size: number; invalid: number; max: number }> = {
  enum: { code: 0x00, size: 1, invalid: 0xff, max: 0xfe },
  uint8: { code: 0x02, size: 1, invalid: 0xff, max: 0xfe },
  uint16: { code: 0x84, size: 2, invalid: 0xffff, max: 0xfffe },
  uint32: { code: 0x86, size: 4, invalid: 0xffffffff, max: 0xfffffffe },
  // "z" types use 0 as the invalid value.
  uint32z: { code: 0x8c, size: 4, invalid: 0, max: 0xffffffff },
  // UTF-8, ends with a zero byte; longer texts are cut.
  string: { code: 0x07, size: 64, invalid: 0, max: 0 },
};

/** A global message and the fields we write for it, in order: [field number, base type]. */
export interface MessageType {
  global: number;
  fields: readonly (readonly [number, BaseType])[];
}

const HEADER_SIZE = 14;
const PROTOCOL_VERSION = 0x10; // 1.0: no 2.0 features (developer fields) are used
const PROFILE_VERSION = 2100; // 21.00
const MAX_LOCAL_TYPES = 16;
const FIT_EPOCH_MS = Date.UTC(1989, 11, 31);

/** FIT timestamps count seconds since 1989-12-31T00:00:00Z. */
export const fitTime = (d: Date) => Math.floor((d.getTime() - FIT_EPOCH_MS) / 1000);

const CRC_TABLE = [
  0x0000, 0xcc01, 0xd801, 0x1400, 0xf001, 0x3c00, 0x2800, 0xe401, 0xa001, 0x6c00, 0x7800, 0xb401,
  0x5000, 0x9c01, 0x8801, 0x4400,
];

/** The FIT CRC-16, computed a nibble at a time as the protocol describes. */
export function fitCrc(bytes: Uint8Array | number[]): number {
  let crc = 0;
  for (const byte of bytes) {
    for (const nibble of [byte & 0x0f, byte >> 4]) {
      const t = CRC_TABLE[crc & 0x0f];
      crc = ((crc >> 4) & 0x0fff) ^ t ^ CRC_TABLE[nibble];
    }
  }
  return crc;
}

function pushLE(out: number[], value: number, size: number): void {
  for (let i = 0; i < size; i++) out.push(Math.floor(value / 2 ** (8 * i)) & 0xff);
}

export class FitWriter {
  #data: number[] = [];
  #locals = new Map<MessageType, number>();

  /** Writes one data message; null values become the type's "invalid" marker. */
  write(type: MessageType, values: readonly (number | string | null)[]): void {
    let local = this.#locals.get(type);
    if (local === undefined) {
      local = this.#locals.size;
      if (local >= MAX_LOCAL_TYPES) throw new RangeError('too many FIT message types');
      this.#locals.set(type, local);
      this.#define(type, local);
    }
    this.#data.push(local);
    type.fields.forEach(([, base], i) => this.#value(base, values[i] ?? null));
  }

  #define(type: MessageType, local: number): void {
    // Definition header, reserved byte, little-endian architecture, global number.
    this.#data.push(0x40 | local, 0, 0);
    pushLE(this.#data, type.global, 2);
    this.#data.push(type.fields.length);
    for (const [num, base] of type.fields) {
      const t = BASE_TYPES[base];
      this.#data.push(num, t.size, t.code);
    }
  }

  #value(base: BaseType, value: number | string | null): void {
    const t = BASE_TYPES[base];
    if (typeof value === 'string') {
      const bytes = new Uint8Array(t.size);
      // encodeInto never splits a character; the last byte stays zero.
      new TextEncoder().encodeInto(value, bytes.subarray(0, t.size - 1));
      this.#data.push(...bytes);
      return;
    }
    const n = value === null ? t.invalid : Math.round(value);
    pushLE(this.#data, n >= 0 && n <= t.max ? n : t.invalid, t.size);
  }

  /** The complete file: header, messages and trailing CRC. */
  finish(): Uint8Array {
    const header: number[] = [HEADER_SIZE, PROTOCOL_VERSION];
    pushLE(header, PROFILE_VERSION, 2);
    pushLE(header, this.#data.length, 4);
    header.push(...new TextEncoder().encode('.FIT'));
    pushLE(header, fitCrc(header), 2);
    const file = [...header, ...this.#data];
    pushLE(file, fitCrc(file), 2);
    return Uint8Array.from(file);
  }
}
