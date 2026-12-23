<script lang="ts">
  import Icon from '#lib/components/Icon.svelte';
  import { ride } from '#lib/ride.svelte';

  let { labels = false }: { labels?: boolean } = $props();
</script>

<div class={{ labels }}>
  <button
    aria-label="Previous block"
    title="Previous block"
    onclick={() => ride.press('previous-block')}
  >
    <Icon path="M6 5h2v14H6zM20 5v14L9 12z" />
    {#if labels}Previous{/if}
  </button>
  <button aria-label="Next block" title="Next block" onclick={() => ride.press('next-block')}>
    {#if labels}Next{/if}
    <Icon path="M16 5h2v14h-2zM4 5v14l11-7z" />
  </button>
</div>

<style>
  div {
    display: flex;
    gap: 6px;
  }

  button {
    display: flex;
    gap: 8px;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    padding: 0;
  }

  .labels button {
    width: 130px;
  }
</style>
