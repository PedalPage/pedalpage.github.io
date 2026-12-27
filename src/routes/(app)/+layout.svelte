<script lang="ts">
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import { onMount } from 'svelte';
  import Footer from '#lib/components/Footer.svelte';
  import NavBar from '#lib/components/NavBar.svelte';
  import SimulatorBar from '#lib/components/SimulatorBar.svelte';
  import { colorBrowserBar } from '#lib/browser-bar';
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
    document.documentElement.dataset.theme = settings.theme;
    localStorage.setItem('pedalpage-theme', settings.theme);
    colorBrowserBar();
  });

  onMount(() => {
    void requestPersistence();
    void settings.load();
    // Without the offline copy the app still works.
    appUpdate.start().catch((e: unknown) => console.warn('No offline copy:', e));
  });
</script>

<div class={['app', { riding }]}>
  <NavBar {riding} />
  <div class="page">
    {#if appUpdate.ready && !ride.view}
      <p class="update" role="status">
        A new version of PedalPage is ready.
        <button onclick={() => appUpdate.restart()}>Restart</button>
      </p>
    {/if}
    {#if settings.error}<p class="error" role="alert">{settings.error}</p>{/if}
    {#if simulated}
      <SimulatorBar />
    {/if}
    <main>
      {@render children()}
    </main>
    {#if !riding}<Footer />{/if}
  </div>
</div>

<style>
  .app {
    display: flex;
    min-height: 100dvh;
  }

  .page {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
  }

  .update {
    display: flex;
    gap: 16px;
    align-items: center;
    margin: 0;
    padding: 8px 16px;
    border-bottom: 1px solid var(--border);
  }

  .error {
    margin: 0;
    padding: 8px 16px;
    color: var(--error);
  }

  main {
    flex: 1;
    padding: 16px;
  }

  @media (max-width: 900px) and (orientation: portrait), (max-width: 600px) {
    .app {
      flex-direction: column;
    }
  }

  @media (max-height: 500px) {
    .riding main {
      padding: 8px;
    }
  }

  @media (min-width: 981px) and (min-height: 501px) {
    .riding {
      height: 100dvh;
      min-height: 640px;
    }

    .riding main {
      display: flex;
      flex-direction: column;
      min-height: 0;
    }
  }
</style>
