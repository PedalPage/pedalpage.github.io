<script lang="ts">
  import type { FtpTestResult } from '#lib/core/ftp-test';
  import { settings } from '#lib/settings.svelte';

  let { result }: { result: FtpTestResult } = $props();
</script>

<section aria-label="FTP test">
  {#if result.complete}
    <p class="result">
      FTP test: <strong>{result.ftpW} W</strong>
    </p>
    <p>
      95% of the {result.averageW.toFixed(0)} W average of the 20 minutes.
      {#if result.hrBpm !== null}
        Average heart rate: {Math.round(result.hrBpm)} bpm, an estimate of your threshold heart rate.
      {/if}
    </p>
    {#if settings.ftpW === result.ftpW}
      <p>This is your current FTP.</p>
    {:else}
      <button onclick={() => settings.setRider(result.ftpW, settings.weightKg)}>
        Use {result.ftpW} W instead of {settings.ftpW} W
      </button>
      <p class="hint">Rides already in the history keep the FTP they were ridden with.</p>
    {/if}
  {:else}
    <p>No result from the FTP test: {result.reason}.</p>
  {/if}
</section>

<style>
  section {
    width: fit-content;
    margin: 12px 0;
    padding: 12px 20px;
    border-radius: 12px;
    background: var(--surface);
  }

  p {
    margin: 4px 0;
  }

  .result {
    font-size: 24px;
  }

  .hint {
    color: var(--muted);
    font-size: 14px;
  }
</style>
