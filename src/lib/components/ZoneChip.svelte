<script lang="ts">
  import { blockZone } from '#lib/core/workout/profile';
  import type { FlatBlock } from '#lib/core/workout/workout';

  let { block }: { block: FlatBlock } = $props();

  const zone = $derived(blockZone(block));
</script>

<span
  style:background={zone === null ? 'var(--border)' : `var(--zone-${zone})`}
  style:color={zone === null ? 'var(--text)' : `var(--zone-${zone}-ink)`}
>
  {zone === null ? 'Free' : `Z${zone}`}
</span>

<style>
  span {
    display: inline-grid;
    flex: none;
    place-items: center;
    width: 34px;
    height: 30px;
    border-radius: 6px;
    font-size: 15px;
    font-weight: 700;
  }
</style>
