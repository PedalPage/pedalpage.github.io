<script lang="ts">
  import type { ActivitySummary } from '#lib/core/export/activity';
  import { formatDuration } from '#lib/core/workout/describe';

  let { summary, weightKg }: { summary: ActivitySummary; weightKg: number | undefined } = $props();

  const round = (v: number | null, unit = '') => (v === null ? '—' : `${Math.round(v)} ${unit}`);

  const perKg = $derived(
    summary.avgPowerW !== null && weightKg
      ? `, ${(summary.avgPowerW / weightKg).toFixed(1)} W/kg`
      : '',
  );

  const rows = $derived([
    ['Time', formatDuration(summary.timerS)],
    ['Distance', `${(summary.distanceM / 1000).toFixed(1)} km`],
    ['Average power', round(summary.avgPowerW, 'W') + perKg],
    ['Normalized power', round(summary.normalizedPowerW, 'W')],
    ['Average heart rate', round(summary.avgHrBpm, 'bpm')],
    ['Average cadence', round(summary.avgCadenceRpm, 'rpm')],
    ['Calories (estimate)', `${summary.kcal} kcal`],
    ['TSS', round(summary.tss)],
  ]);
</script>

<dl>
  {#each rows as [label, value] (label)}
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  {/each}
</dl>

<style>
  dl {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(125px, 1fr));
    gap: 12px 20px;
    margin: 12px 0;
    padding: 14px 20px;
    border-radius: 12px;
    background: var(--surface);
  }

  dt {
    color: var(--muted);
    font-size: 14px;
  }

  dd {
    margin: 0;
    font-size: 21px;
    font-weight: 600;
    line-height: 1.2;
    white-space: nowrap;
  }
</style>
