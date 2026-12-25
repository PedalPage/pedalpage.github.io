<script lang="ts">
  import { resolve } from '$app/paths';
  import type { Snippet } from 'svelte';
  import Disclaimer from '#lib/components/Disclaimer.svelte';
  import { settings } from '#lib/settings.svelte';

  // Around everything that can load the trainer, so that nobody gets there without accepting.
  let { children }: { children: Snippet } = $props();
</script>

{#if settings.disclaimerAccepted}
  {@render children()}
{:else if settings.loaded}
  <div class="text">
    <h2>Before you start</h2>
    <Disclaimer />
    <p>
      This is part of the <a href={resolve('/(app)/terms')}>terms of use</a>. Your data stays on
      this device, see the <a href={resolve('/(app)/privacy')}>privacy policy</a>.
    </p>
    <button onclick={() => settings.acceptDisclaimer()}>I understand, I ride at my own risk</button>
  </div>
{/if}
