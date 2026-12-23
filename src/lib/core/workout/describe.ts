// Workout values as text for the rider.
import type { BlockKind, FlatBlock } from './workout';

const BLOCK_LABELS: Record<BlockKind, string> = {
  warmup: 'Warm-up',
  cooldown: 'Cool-down',
  ramp: 'Ramp',
  steady: 'Steady',
  on: 'Interval',
  off: 'Recovery',
  free: 'Free ride',
  'max-effort': 'Max effort',
};

/** E.g. `Interval 2/3`. */
export function blockName({ kind, repeat }: Pick<FlatBlock, 'kind' | 'repeat'>): string {
  return BLOCK_LABELS[kind] + (repeat ? ` ${repeat.n}/${repeat.of}` : '');
}

const two = (n: number) => String(n).padStart(2, '0');

/** `m:ss`, or `h:mm:ss` from one hour. */
export function formatDuration(seconds: number): string {
  const s = Math.round(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`;
}

/** Power and, if the block has one, cadence. */
export function formatTargets(
  block: Pick<FlatBlock, 'powerStart' | 'powerEnd' | 'cadence'>,
  ftpW: number | undefined,
): string {
  const cadence = block.cadence === undefined ? '' : `, ${block.cadence} rpm`;
  return formatTarget(block, ftpW) + cadence;
}

/** Target power in watts, or in percent while the FTP is not set. */
export function formatTarget(
  block: Pick<FlatBlock, 'powerStart' | 'powerEnd'>,
  ftpW: number | undefined,
): string {
  if (block.powerStart === null || block.powerEnd === null) return '—';
  const unit = ftpW === undefined ? '%' : ' W';
  const start = Math.round(block.powerStart * (ftpW ?? 100));
  const end = Math.round(block.powerEnd * (ftpW ?? 100));
  return start === end ? `${start}${unit}` : `${start}–${end}${unit}`;
}
