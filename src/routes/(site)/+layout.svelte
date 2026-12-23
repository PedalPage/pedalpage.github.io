<script lang="ts">
  import { resolve } from '$app/paths';
  import { onMount } from 'svelte';
  import { colorBrowserBar } from '#lib/browser-bar';
  import Logo from '#lib/components/Logo.svelte';
  import { SOURCE_URL } from '#lib/links';

  let { children } = $props();

  onMount(colorBrowserBar);
</script>

<svelte:head>
  <script
    data-goatcounter="https://pedalpage.goatcounter.com/count"
    async
    src="https://gc.zgo.at/count.js"
  ></script>
</svelte:head>

<!-- Every link loads its page anew: the visitor counter must never run in the app. -->
<div class="site" data-sveltekit-reload>
  <header class="side">
    <div class="in">
      <a class="brand" href={resolve('/(site)')}><Logo size={36} /> PedalPage</a>
      <nav>
        <a href={resolve('/(site)/guide')}>Guide</a>
        <a href={resolve('/(site)#need')}>What you need</a>
      </nav>
    </div>
  </header>

  <main>{@render children()}</main>

  <footer class="side">
    <div class="in">
      <span>Free software under the AGPL-3.0. Use it at your own risk.</span>
      <a href={resolve('/(app)/privacy')}>Privacy</a>
      <a href={resolve('/(app)/terms')}>Terms</a>
      <a href={SOURCE_URL} rel="external">GitHub</a>
    </div>
  </footer>
</div>

<style>
  .site {
    overflow-x: clip;
    font-size: 18px;
  }

  :global(body:has(.site)) {
    background: var(--surface);
  }

  /* :where gives way to the margins the pages set themselves. */
  :global(:where(.site) :where(h1, h2, h3, p)) {
    margin: 0;
  }

  /* A section fills the screen, its content lines up with the header. */
  .site :global(.side) {
    padding-inline: max(5vw, 20px);
  }

  .site :global(.in) {
    max-width: 1200px;
    margin: 0 auto;
  }

  header .in,
  footer .in {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 24px;
    align-items: center;
    padding: 18px 0;
  }

  .brand {
    display: flex;
    gap: 10px;
    align-items: center;
    margin-right: auto;
    font-size: 24px;
    font-weight: 700;
  }

  nav {
    display: flex;
    gap: 24px;
  }

  nav a,
  footer a {
    padding: 10px 0;
  }

  header a {
    text-decoration: none;
  }

  header a:hover {
    text-decoration: underline;
  }

  footer {
    border-top: 1px solid var(--border);
    color: var(--muted);
  }

  footer span {
    flex-grow: 1;
  }
</style>
