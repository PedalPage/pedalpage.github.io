/** A BLE packet that does not match the layout its flags declare. */
export class BleParseError extends Error {
  override name = 'BleParseError';
}

/** Sequential little-endian reader over a GATT value; BLE uses little-endian throughout. */
export class ByteReader {
  #offset = 0;

  constructor(private readonly view: DataView) {}

  get remaining(): number {
    return this.view.byteLength - this.#offset;
  }

  #take(size: number): number {
    if (size > this.remaining) {
      throw new BleParseError(
        `need ${size} byte(s) at offset ${this.#offset}, packet has ${this.view.byteLength}`,
      );
    }
    const at = this.#offset;
    this.#offset += size;
    return at;
  }

  skip(size: number): void {
    this.#take(size);
  }

  u8(): number {
    return this.view.getUint8(this.#take(1));
  }

  u16(): number {
    return this.view.getUint16(this.#take(2), true);
  }

  s16(): number {
    return this.view.getInt16(this.#take(2), true);
  }

  u24(): number {
    const at = this.#take(3);
    return this.view.getUint16(at, true) | (this.view.getUint8(at + 2) << 16);
  }

  u32(): number {
    return this.view.getUint32(this.#take(4), true);
  }
}
