<script lang="ts">
  let { size = 24 }: { size?: number } = $props();
</script>

<!-- The same drawing is in static/icons/logo.svg. -->
<svg width={size} height={size} viewBox="0 0 40 40" fill="none" stroke-width="5" aria-hidden="true">
  <circle cx="21" cy="15" r="10" stroke="currentColor" />
  <path d="M11 15V35" stroke="currentColor" stroke-linecap="round" />
  <path d="M5 36H17" stroke="#e8703a" stroke-linecap="round" />
</svg>
