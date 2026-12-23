<script lang="ts">
  import { resolve } from '$app/paths';
  import Logo from '#lib/components/Logo.svelte';
  import NavLinks from '#lib/components/NavLinks.svelte';

  let { riding }: { riding: boolean } = $props();
</script>

<!-- At the side, or at the bottom of a phone. -->
<nav class={{ riding }} aria-label="Main">
  <a
    class="brand"
    href={resolve('/(site)')}
    aria-label="PedalPage"
    title="PedalPage"
    data-sveltekit-reload
  >
    <Logo size={30} />
  </a>
  <NavLinks />
</nav>

<style>
  nav {
    position: sticky;
    top: 0;
    z-index: 1;
    display: flex;
    flex: none;
    flex-direction: column;
    gap: 6px;
    width: 76px;
    height: 100dvh;
    padding: 12px 6px;
    border-right: 1px solid var(--border);
    background: var(--surface);
    font-size: 14px;
    line-height: 1.2;
  }

  nav > :global(a) {
    flex-direction: column;
    gap: 3px;
  }

  nav > :global(a:last-child) {
    margin-top: auto;
  }

  .brand {
    display: grid;
    place-items: center;
    padding: 4px;
    margin-bottom: 8px;
  }

  /* Quieter, so that the numbers get the attention. */
  .riding {
    border-color: transparent;
    background: none;
  }

  .riding > :global(a:not(:hover)) {
    background: none;
    color: var(--muted);
  }

  /* RideMenu takes over on small screens, with the same limits. */
  @media (max-width: 980px), (max-height: 500px) {
    .riding {
      display: none;
    }
  }

  @media (max-width: 900px) and (orientation: portrait), (max-width: 600px) {
    nav {
      top: auto;
      bottom: 0;
      order: 1;
      flex-direction: row;
      width: auto;
      height: auto;
      padding: 4px 6px calc(4px + env(safe-area-inset-bottom));
      border-top: 1px solid var(--border);
      border-right: 0;
    }

    nav > :global(a) {
      flex: 1;
      padding-block: 6px;
    }

    nav > :global(a:last-child) {
      margin-top: 0;
    }

    .brand {
      display: none;
    }
  }
</style>
