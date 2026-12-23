<script lang="ts">
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import { onMount } from 'svelte';
  import Footer from '#lib/components/Footer.svelte';
  import Logo from '#lib/components/Logo.svelte';
  import NavLinks from '#lib/components/NavLinks.svelte';
  import SimulatorBar from '#lib/components/SimulatorBar.svelte';
  import { appUpdate } from '#lib/app-update.svelte';
  import { ride } from '#lib/ride.svelte';
  import { requestPersistence } from '#lib/services/store';
  import { settings } from '#lib/settings.svelte';
  import { simulated } from '#lib/simulator';

  let { children } = $props();

  const riding = $derived(
    page.url.pathname === resolve('/(app)/ride') &&
      ride.view !== undefined &&
      ride.view.state.status !== 'finished',
  );

  $effect(() => {
    // Until then the page has the theme that app.html took from the last visit.
    if (!settings.loaded) return;
    const root = document.documentElement;
    root.dataset.theme = settings.theme;
    localStorage.setItem('pedalpage-theme', settings.theme);
    const surface = getComputedStyle(root).getPropertyValue('--surface');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', surface);
  });

  onMount(() => {
    void requestPersistence();
    void settings.load();
    // Without the offline copy the app still works.
    appUpdate.start().catch((e: unknown) => console.warn('No offline copy:', e));
  });
</script>

{#if !riding}
  <header>
    <a class="brand" href={resolve('/(site)')} data-sveltekit-reload>
      <Logo size={20} /> PedalPage
    </a>
    <nav><NavLinks /></nav>
  </header>
{/if}
{#if appUpdate.ready && !ride.view}
  <p class="update" role="status">
    A new version of PedalPage is ready.
    <button onclick={() => appUpdate.restart()}>Restart</button>
  </p>
{/if}
{#if simulated}
  <SimulatorBar />
{/if}

<main class={{ riding }}>
  {@render children()}
</main>
{#if !riding}<Footer />{/if}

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
    display: flex;
    gap: 6px;
    align-items: center;
    font-weight: 700;
    text-decoration: none;
  }

  .update {
    display: flex;
    gap: 16px;
    align-items: center;
    margin: 0;
    padding: 8px 16px;
    border-bottom: 1px solid var(--border);
  }

  main {
    padding: 16px;
  }

  @media (max-height: 500px) {
    .riding {
      padding: 8px;
    }
  }

  @media (min-width: 801px) and (min-height: 501px) {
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
