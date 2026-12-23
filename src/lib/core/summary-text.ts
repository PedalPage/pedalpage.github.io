// A ride as plain text, to paste into a conversation with a coach.
import { aerobicStats } from './aerobic';
import { summarize } from './export/activity';
import { toActivity, type RecordedSample, type RecordedSession, type RideNotes } from './recording';
import { formatSteps, pausesOf, targetSteps } from './ridden';
import { adjustBlocks } from './session/adjustments';
import { blockAverages, blockStatsOf } from './session/block-stats';
import { blockName, formatDuration, formatTarget } from './workout/describe';
import { flatten } from './workout/workout';

const value = (v: number | null, unit: string) => (v === null ? null : `${Math.round(v)} ${unit}`);
const listed = (parts: (string | null)[]) => parts.filter((p) => p !== null).join(', ');

function noteLines({ temperatureC, drinkMl, sleepH, effort, text }: RideNotes): string[] {
  const line = (label: string, v: number | undefined, unit: string) =>
    v === undefined ? [] : [`${label}: ${v}${unit}`];
  return [
    ...line('Room', temperatureC, ' °C'),
    ...line('Drink', drinkMl, ' ml'),
    ...line('Sleep', sleepH, ' h'),
    ...line('Effort', effort, '/10'),
    ...(text ? [`Notes: ${text}`] : []),
  ];
}

export function summaryText(
  session: RecordedSession,
  samples: RecordedSample[],
  notes: RideNotes,
  startedAt: string,
): string {
  const { workout, ftpW, blockDeltas, lengthDeltas } = session;
  const planned = flatten(workout);
  const blocks = adjustBlocks(planned, blockDeltas, ftpW, lengthDeltas);
  const stats = blockStatsOf(samples);
  const sum = summarize(toActivity(session, samples, 0));
  const totals = listed([
    formatDuration(sum.timerS),
    value(sum.avgPowerW, 'W'),
    sum.normalizedPowerW === null ? null : `NP ${Math.round(sum.normalizedPowerW)} W`,
    value(sum.avgHrBpm, 'bpm'),
    value(sum.avgCadenceRpm, 'rpm'),
    sum.tss === null ? null : `TSS ${Math.round(sum.tss)}`,
    `FTP ${ftpW} W`,
  ]);
  const blockLines = blocks.flatMap((block, i) => {
    const ridden = blockAverages(stats, block.index);
    if (!ridden) return [];
    const steps = targetSteps(samples, planned[i], ftpW);
    const target = steps ? formatSteps(steps) : formatTarget(block, ftpW);
    const { endHrBpm, decoupling, doubts } = aerobicStats(samples, planned[i], ftpW);
    const averages = listed([
      value(ridden.powerW, 'W'),
      value(ridden.hrBpm, 'bpm'),
      value(ridden.cadenceRpm, 'rpm'),
      endHrBpm === null ? null : `last 4 min ${Math.round(endHrBpm)} bpm`,
      decoupling === null ? null : `decoupling ${decoupling.toFixed(1)}%`,
    ]);
    const doubt = doubts.length > 0 ? ` (${doubts.join(', ')})` : '';
    const length = formatDuration(ridden.seconds);
    return [`- ${blockName(block)}, ${length}, target ${target}: ${averages}${doubt}`];
  });
  const pauses = pausesOf(samples).map(
    (p) =>
      `- ${formatDuration(p.lengthS)} at ${formatDuration(p.atS)}, ${blockName(blocks[p.blockIndex])}`,
  );
  return [
    `${workout.name}, ${startedAt}`,
    totals,
    'Blocks:',
    ...blockLines,
    ...(pauses.length > 0 ? ['Pauses:', ...pauses] : ['No pauses']),
    ...noteLines(notes),
  ].join('\n');
}
