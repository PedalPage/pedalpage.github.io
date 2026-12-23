<script lang="ts">
  import Icon from '#lib/components/Icon.svelte';
  import { ride } from '#lib/ride.svelte';

  let { labels }: { labels: boolean } = $props();

  const ASK_MS = 4000;
  /** The second half of a double click is not an answer. */
  const DOUBLE_CLICK_MS = 500;

  let askedAt = $state<number>();

  $effect(() => {
    if (askedAt === undefined) return;
    const timer = setTimeout(() => (askedAt = undefined), ASK_MS);
    return () => clearTimeout(timer);
  });

  function click() {
    const now = performance.now();
    if (askedAt === undefined) askedAt = now;
    else if (now - askedAt > DOUBLE_CLICK_MS) ride.press('stop');
  }

  const asking = $derived(askedAt !== undefined);
  const label = $derived(asking ? 'Press again to stop the ride' : 'Stop the ride');
</script>

<button class={{ labels, asking }} aria-label={label} title={label} onclick={click}>
  <Icon path="M6 6h12v12H6z" />
  {#if labels}{asking ? 'Press again' : 'Stop'}{:else if asking}Sure?{/if}
</button>

<style>
  button {
    display: flex;
    gap: 8px;
    align-items: center;
    justify-content: center;
    min-width: 44px;
    height: 44px;
    padding: 0 12px;
  }

  .labels {
    height: 48px;
    padding: 0 20px;
  }

  .asking,
  .asking:hover:not(:disabled) {
    background: var(--warning);
    color: var(--bg);
  }
</style>
