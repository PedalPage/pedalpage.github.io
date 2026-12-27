import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ControlPointResult } from '../core/ble/ftms';
import { ErgWriter } from './erg-writer';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const settle = () => vi.advanceTimersByTimeAsync(0);

const CONTROL = [0x00];
const FLAT_ROAD = [0x11, 0, 0, 0, 0, 40, 51];
const STOP = [0x08, 0x01];
const power = (w: number) => [0x05, w & 0xff, w >> 8];

function setup(answer: (bytes: number[]) => Promise<ControlPointResult> = async () => 'success') {
  const writes: number[][] = [];
  const linkDown = vi.fn();
  const erg = new ErgWriter((bytes) => {
    writes.push([...bytes]);
    return answer([...bytes]);
  }, linkDown);
  return { erg, writes, linkDown };
}

describe('ErgWriter', () => {
  it('requests control once, then sets targets', async () => {
    const { erg, writes } = setup();
    erg.setTarget(200);
    await settle();
    erg.setTarget(201);
    await settle();
    expect(writes).toEqual([CONTROL, power(200), power(201)]);
  });

  it('keeps only the latest target while a write is in flight', async () => {
    const answers: (() => void)[] = [];
    const { erg, writes } = setup(
      () => new Promise((resolve) => answers.push(() => resolve('success'))),
    );
    const answerNext = async () => {
      answers.shift()?.();
      await settle();
    };
    erg.setTarget(200);
    await answerNext();
    for (const w of [201, 202, 203]) erg.setTarget(w);
    expect(writes).toEqual([CONTROL, power(200)]);
    await answerNext();
    await answerNext();
    expect(writes).toEqual([CONTROL, power(200), power(203)]);
  });

  it('re-sends the target every 10 s until released', async () => {
    const { erg, writes } = setup();
    erg.setTarget(200);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(writes).toEqual([CONTROL, power(200), power(200), power(200)]);
    erg.setTarget(null);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(writes.slice(4)).toEqual([FLAT_ROAD]);
  });

  it('falls back to Stop on a trainer without simulation, then asks for control again', async () => {
    const { erg, writes } = setup(async (bytes) =>
      bytes[0] === 0x11 ? 'op-code-not-supported' : 'success',
    );
    for (const target of [200, null, 210]) {
      erg.setTarget(target);
      await settle();
    }
    expect(writes).toEqual([CONTROL, power(200), FLAT_ROAD, STOP, CONTROL, power(210)]);
  });

  it('asks for control, then sets a slope; a release makes the road flat again', async () => {
    const { erg, writes } = setup();
    erg.setSlope(-1.5);
    await settle();
    erg.setTarget(null);
    await settle();
    expect(writes).toEqual([CONTROL, [0x11, 0, 0, 0x6a, 0xff, 40, 51], FLAT_ROAD]);
  });

  it('a slope ends the ERG target, and a target ends the slope', async () => {
    const { erg, writes } = setup();
    erg.setTarget(200);
    await settle();
    erg.setSlope(3);
    await vi.advanceTimersByTimeAsync(20_000);
    erg.setTarget(200);
    await settle();
    expect(writes).toEqual([CONTROL, power(200), [0x11, 0, 0, 0x2c, 0x01, 40, 51], power(200)]);
  });

  it('writes nothing when released before any target', async () => {
    const { erg, writes } = setup();
    erg.setTarget(null);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(writes).toEqual([]);
  });

  it('asks for control again when the trainer took it back', async () => {
    let refuse = true;
    const { erg, writes } = setup(async (bytes) => {
      if (bytes[0] !== 0x05 || !refuse) return 'success';
      refuse = false;
      return 'control-not-permitted';
    });
    erg.setTarget(200);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(writes).toEqual([CONTROL, power(200), CONTROL, power(200)]);
  });

  it('sends a refused slope again, without Stop', async () => {
    let refuse = true;
    const { erg, writes } = setup(async (bytes) => {
      if (bytes[0] !== 0x11 || !refuse) return 'success';
      refuse = false;
      return 'control-not-permitted';
    });
    erg.setSlope(0);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(writes).toEqual([CONTROL, FLAT_ROAD, CONTROL, FLAT_ROAD]);
  });

  it('asks again for the control it needs for a slope', async () => {
    let refuse = true;
    const { erg, writes } = setup(async () => {
      if (!refuse) return 'success';
      refuse = false;
      return 'operation-failed';
    });
    erg.setSlope(0);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(writes).toEqual([CONTROL, CONTROL, FLAT_ROAD]);
  });

  it('retries one failed write', async () => {
    let failures = 1;
    const { erg, writes, linkDown } = setup(async () => {
      if (failures-- > 0) throw new Error('no answer');
      return 'success';
    });
    erg.setTarget(200);
    await settle();
    expect(writes).toEqual([CONTROL, CONTROL, power(200)]);
    expect(linkDown).not.toHaveBeenCalled();
  });

  it('reports the link down after two failures in a row, then stays silent', async () => {
    const { erg, writes, linkDown } = setup(async () => {
      throw new Error('no answer');
    });
    erg.setTarget(200);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(writes).toHaveLength(2);
    expect(linkDown).toHaveBeenCalledTimes(1);
  });
});
