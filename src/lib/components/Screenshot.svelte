<script lang="ts">
  import { asset } from '$app/paths';

  interface Props {
    name: 'ride' | 'ride-phone' | 'devices' | 'report';
    width: number;
    height: number;
    alt: string;
  }
  let { name, width, height, alt }: Props = $props();
</script>

<!-- Lazy, so the browser loads only the one that is shown. -->
<img class="light" src={asset(`landing/${name}.webp`)} {width} {height} {alt} loading="lazy" />
<img class="dark" src={asset(`landing/${name}-dark.webp`)} {width} {height} {alt} loading="lazy" />

<style>
  img {
    display: block;
    width: 100%;
    height: auto;
    border: 1px solid var(--border);
    border-radius: 14px;
  }

  .dark,
  :global(:root[data-theme]:not([data-theme='light'])) .light {
    display: none;
  }

  :global(:root[data-theme]:not([data-theme='light'])) .dark {
    display: block;
  }
</style>
