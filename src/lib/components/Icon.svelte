<script lang="ts">
  let { path, line = false, size = 18 }: { path: string; line?: boolean; size?: number } = $props();
</script>

<svg class={{ line }} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
  <path d={path} />
</svg>

<style>
  svg {
    flex: none;
    fill: currentcolor;
  }

  .line {
    fill: none;
    stroke: currentcolor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
