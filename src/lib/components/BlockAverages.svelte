<script lang="ts">
  import { blockAverages, type BlockStats } from '#lib/core/session/block-stats';

  let { stats, index }: { stats: BlockStats; index: number } = $props();

  const averages = $derived(blockAverages(stats, index));
  const values = $derived([
    { unit: 'W', value: averages?.powerW },
    { unit: 'bpm', value: averages?.hrBpm },
    { unit: 'rpm', value: averages?.cadenceRpm },
  ]);
</script>

<span class="averages">
  {#each values as { unit, value } (unit)}
    <span>
      {value === null || value === undefined ? '—' : Math.round(value)} <small>{unit}</small>
    </span>
  {/each}
</span>

<style>
  .averages {
    display: flex;
    gap: 12px;
    white-space: nowrap;
  }

  small {
    color: var(--muted);
    font-size: 13px;
  }
</style>
