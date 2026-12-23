<script lang="ts">
  let { path }: { path: string } = $props();
</script>

<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg>

<style>
  svg {
    flex: none;
    fill: currentcolor;
  }
</style>
