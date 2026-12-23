<script lang="ts">
  const supported = typeof navigator !== 'undefined' && 'bluetooth' in navigator;
</script>

<h1>PedalPage</h1>
<p>Indoor cycling trainer in the browser.</p>
{#if !supported}
  <p class="warn">Web Bluetooth is not available. Use Chrome or Edge on desktop or Android.</p>
{/if}

<style>
  .warn {
    color: var(--notice);
  }
</style>
