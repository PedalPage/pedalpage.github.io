<script lang="ts">
  import { riddenKcal } from '#lib/core/session/block-stats';
  import type { RideView } from '#lib/ride.svelte';
  import { settings } from '#lib/settings.svelte';

  let { view }: { view: RideView } = $props();

  const powerW = $derived(view.input.powerW);
</script>

<span>
  {#if settings.weightKg}
    {powerW === null ? '—' : (powerW / settings.weightKg).toFixed(1)} W/kg ·
  {/if}
  {Math.round(riddenKcal(view.stats))} kcal
</span>

<style>
  span {
    white-space: nowrap;
  }
</style>
