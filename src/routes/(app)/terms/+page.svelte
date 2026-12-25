<script lang="ts">
  import { resolve } from '$app/paths';
  import ContactEmail from '#lib/components/ContactEmail.svelte';
  import Disclaimer from '#lib/components/Disclaimer.svelte';
  import { ISSUES_URL, SOURCE_URL } from '#lib/links';
</script>

<svelte:head><title>Terms – PedalPage</title></svelte:head>

<div class="text">
  <h1>Terms of use</h1>
  <p>In effect from 23 December 2026.</p>

  <h2>What PedalPage is</h2>
  <p>
    A free app that runs in your browser, controls a smart trainer and records indoor rides. It
    needs no account. By riding with it you accept these terms.
  </p>

  <h2>Disclaimer</h2>
  <Disclaimer />

  <h2>Who can use it</h2>
  <p>If you are under 18, ride with it only if a parent or guardian agrees.</p>

  <h2>Other services</h2>
  <p>
    If you upload your rides to another service, such as Strava, its own terms apply. PedalPage has
    no influence on what happens to them there.
  </p>

  <h2>License</h2>
  <p>
    The code is free software under the
    <a href="{SOURCE_URL}/blob/main/LICENSE" rel="external">AGPL-3.0</a>. These terms do not limit
    the rights it gives you. The license does not cover the PedalPage name and logo.
  </p>

  <h2>Changes</h2>
  <p>
    The app can change or stop being available at any time. Keep backups of your rides. If these
    terms change, the new text and its date appear here, and the app asks you again when the
    disclaimer changes.
  </p>

  <h2>Your rights</h2>
  <p>Rights that the law of your country gives you as a consumer remain yours.</p>

  <p>
    See also the <a href={resolve('/(app)/privacy')}>privacy policy</a>. Questions:
    <a href={ISSUES_URL} rel="external">issues on GitHub</a>, or by email.
  </p>
  <p><ContactEmail /></p>
</div>
