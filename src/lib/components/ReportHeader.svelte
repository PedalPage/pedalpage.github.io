<script lang="ts">
  import type { Snippet } from 'svelte';
  import RideDownloads from '#lib/components/RideDownloads.svelte';
  import type { RecordedSample, RecordedSession } from '#lib/core/recording';

  interface Props {
    title: string;
    /** Missing until the ride is stored. */
    ride: { session: RecordedSession; samples: RecordedSample[] } | undefined;
    /** More buttons after the downloads. */
    children?: Snippet;
  }
  let { title, ride, children }: Props = $props();
</script>

<header>
  <h1>{title}</h1>
  <div>
    {#if ride && ride.samples.length > 0}<RideDownloads {...ride} />{/if}
    {@render children?.()}
  </div>
</header>

<style>
  header,
  div {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }

  header {
    gap: 8px 24px;
    justify-content: space-between;
    margin: 8px 0;
  }

  h1,
  div > :global(p) {
    margin: 0;
  }
</style>
