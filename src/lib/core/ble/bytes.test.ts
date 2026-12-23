import { describe, expect, it } from 'vitest';
import { BleParseError, ByteReader } from './bytes';
import { dv } from './test-utils';

describe('ByteReader', () => {
  it('reads little-endian unsigned and signed integers in sequence', () => {
    const r = new ByteReader(
      dv(0x01, 0x34, 0x12, 0xf6, 0xff, 0x01, 0x02, 0x03, 0x78, 0x56, 0x34, 0x12),
    );
    expect(r.u8()).toBe(0x01);
    expect(r.u16()).toBe(0x1234);
    expect(r.s16()).toBe(-10);
    expect(r.u24()).toBe(0x030201);
    expect(r.u32()).toBe(0x12345678);
    expect(r.remaining).toBe(0);
  });

  it('reads u32 values above 2^31 as positive', () => {
    expect(new ByteReader(dv(0xff, 0xff, 0xff, 0xff)).u32()).toBe(0xffffffff);
  });

  it('skips bytes', () => {
    const r = new ByteReader(dv(1, 2, 3));
    r.skip(2);
    expect(r.u8()).toBe(3);
  });

  it('throws BleParseError when reading past the end', () => {
    const r = new ByteReader(dv(0x01));
    expect(() => r.u16()).toThrow(BleParseError);
  });

  it('respects the DataView offset into a larger buffer', () => {
    const buf = new Uint8Array([0xaa, 0x05, 0x00]).buffer;
    expect(new ByteReader(new DataView(buf, 1)).u16()).toBe(5);
  });
});
