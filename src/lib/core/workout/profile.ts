// Geometry of the workout profile chart. Everything is in percent of the chart's box, so the
// chart scales with the page.
import { powerZone } from '../metrics';
import { totalDurationS, type FlatBlock } from './workout';

/** Measured watts by block index and by second within the block. */
export type PowerTrace = (number | null)[][];

/** Zones as the app colors them: 7 shares the color of 6. Null for free blocks. */
export function blockZone(block: FlatBlock): number | null {
  if (block.powerStart === null || block.powerEnd === null) return null;
  return Math.min(6, powerZone((block.powerStart + block.powerEnd) / 2));
}

/** FTP fraction at the top of the chart: room above the hardest block, 120% at least. */
export function profileTop(blocks: FlatBlock[]): number {
  const hardest = Math.max(0, ...blocks.flatMap((b) => [b.powerStart ?? 0, b.powerEnd ?? 0]));
  return Math.max(1.2, hardest * 1.1);
}

const FREE_BLOCK_HEIGHT = 40;

/** Heights of the block's left and right edge, in percent. */
export function blockHeights(block: FlatBlock, top: number): [number, number] {
  if (block.powerStart === null || block.powerEnd === null) {
    return [FREE_BLOCK_HEIGHT, FREE_BLOCK_HEIGHT];
  }
  return [(block.powerStart / top) * 100, (block.powerEnd / top) * 100];
}

/**
 * The measured power as SVG polylines on a 100 x 100 box, y downwards. Skipped parts split
 * the line. Long workouts are thinned to about `maxPoints`.
 */
export function traceLines(
  blocks: FlatBlock[],
  trace: PowerTrace,
  top: number,
  ftpW: number,
  maxPoints = 600,
): string[] {
  const total = totalDurationS(blocks);
  const every = Math.max(1, Math.ceil(total / maxPoints));
  const lines: string[][] = [];
  let lastS = -Infinity;
  for (const block of blocks) {
    const watts = trace[block.index] ?? [];
    // A block ridden, revisited and then shortened has more data than room.
    const end = Math.min(watts.length, block.durationS);
    for (let offset = 0; offset < end; offset += every) {
      const w = watts[offset];
      if (w === null || w === undefined) continue;
      const s = block.startS + offset;
      if (s - lastS > 2 * every) lines.push([]);
      const y = Math.max(0, 100 - (w / ftpW / top) * 100);
      lines[lines.length - 1].push(`${((s / total) * 100).toFixed(2)},${y.toFixed(1)}`);
      lastS = s;
    }
  }
  return lines.map((points) => points.join(' '));
}
