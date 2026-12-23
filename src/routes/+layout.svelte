<script lang="ts">
  import '@fontsource/barlow-semi-condensed/500.css';
  import '@fontsource/barlow-semi-condensed/600.css';
  import '@fontsource/barlow-semi-condensed/700.css';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import { onMount } from 'svelte';
  import NavLinks from '#lib/components/NavLinks.svelte';
  import SimulatorBar from '#lib/components/SimulatorBar.svelte';
  import { ride } from '#lib/ride.svelte';
  import { requestPersistence } from '#lib/services/store';
  import { settings } from '#lib/settings.svelte';
  import { simulated } from '#lib/simulator';
  import '../app.css';

  let { children } = $props();

  const riding = $derived(
    page.url.pathname === resolve('/ride') &&
      ride.view !== undefined &&
      ride.view.state.status !== 'finished',
  );

  $effect(() => {
    document.documentElement.dataset.theme = settings.theme;
  });

  onMount(() => {
    void requestPersistence();
    void settings.load();
  });
</script>

{#if !riding}
  <header>
    <a class="brand" href={resolve('/')}>PedalPage</a>
    <nav><NavLinks /></nav>
  </header>
{/if}
{#if simulated}
  <SimulatorBar />
{/if}

<main class={{ riding }}>
  {@render children()}
</main>

<style>
  header {
    display: flex;
    flex-wrap: wrap;
    gap: 0 12px;
    align-items: center;
    padding: 0 16px;
    background: var(--surface);
    border-bottom: 1px solid var(--border);
    font-size: 15px;
    line-height: 1.4;
  }

  nav {
    display: flex;
  }

  .brand {
    font-weight: 700;
    text-decoration: none;
  }

  main {
    padding: 16px;
  }

  @media (min-width: 801px) {
    :global(#app:has(main.riding)) {
      display: flex;
      flex-direction: column;
      height: 100dvh;
      min-height: 640px;
    }

    .riding {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-height: 0;
    }
  }
</style>
