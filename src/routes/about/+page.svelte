<script lang="ts">
  import { version } from '$app/env';
  import { asset } from '$app/paths';
  import Disclaimer from '#lib/components/Disclaimer.svelte';

  const SOURCE_URL = 'https://github.com/PedalPage/pedalpage.github.io';
</script>

<svelte:head><title>About – PedalPage</title></svelte:head>

<div class="text">
  <h1>About PedalPage</h1>
  <p>
    Version {version}. <a href="{SOURCE_URL}/blob/main/CHANGELOG.md" rel="external">What is new</a>
  </p>
  <p>
    An indoor cycling trainer in the browser. Your rides and settings stay in this browser; nothing
    is sent anywhere.
  </p>

  <h2 id="disclaimer">Disclaimer</h2>
  <Disclaimer />

  <h2>License and credits</h2>
  <p>
    PedalPage is free software under the
    <a href="{SOURCE_URL}/blob/main/LICENSE" rel="external">AGPL-3.0</a>, with its
    <a href={SOURCE_URL} rel="external">source code</a> on GitHub. It is built with:
  </p>
  <ul>
    <li>Svelte (<a href={asset('licenses/svelte.txt')} rel="external">MIT</a>)</li>
    <li>SvelteKit (<a href={asset('licenses/sveltekit.txt')} rel="external">MIT</a>)</li>
    <li>Dexie.js (<a href={asset('licenses/dexie.txt')} rel="external">Apache-2.0</a>)</li>
    <li>
      Barlow Semi Condensed font (<a
        href={asset('licenses/barlow-semi-condensed.txt')}
        rel="external"
      >
        OFL-1.1
      </a>)
    </li>
  </ul>
</div>
