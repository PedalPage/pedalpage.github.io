<script lang="ts">
  import { asset, resolve } from '$app/paths';
  import { onMount } from 'svelte';
  import Logo from '#lib/components/Logo.svelte';
  import { SOURCE_URL } from '#lib/links';

  // The page is rendered at build time, where there is no browser to ask.
  let supported = $state(true);
  onMount(() => {
    supported = 'bluetooth' in navigator;
  });

  /** Zone, length and height of the bars; a drawing, not a real workout. */
  const skyline = [
    [2, 9, 34],
    [1, 4, 26],
    [3, 10, 56],
    [1, 4, 26],
    [4, 12, 72],
    [1, 4, 26],
    [5, 7, 86],
    [1, 3, 26],
    [6, 5, 100],
    [1, 3, 26],
    [2, 8, 34],
    [1, 6, 20],
  ];

  const features = [
    {
      title: 'Holds the watts for you',
      text: 'Opens your .zwo workouts and sets the resistance of a smart trainer, block by block.',
    },
    {
      title: 'Change it while riding',
      text: 'Add or take away watts and time for any block. Your averages are next to each target.',
    },
    {
      title: 'Looks after your heart rate',
      text: 'Set a limit on a block. When you stay over it, PedalPage offers a lower target.',
    },
    {
      title: 'Tests your FTP',
      text: 'Ride a 20 minute test and accept the new value, or leave it.',
    },
    {
      title: 'Goes to Strava',
      text: 'Download a .fit file after the ride and upload it as a virtual ride.',
    },
    {
      title: 'Keeps your data with you',
      text: 'No account. Rides stay in your browser, and the app works without internet.',
    },
  ];

  const steps = [
    {
      title: 'Pair',
      text: 'Connect your trainer, heart rate strap and cadence sensor from the browser.',
    },
    { title: 'Open a workout', text: 'Choose a .zwo file from your own collection.' },
    { title: 'Pedal', text: 'The clock starts when you do, and pauses when you stop.' },
  ];

  const needs = [
    {
      title: 'Tested',
      text: 'Van Rysel D100 trainer, a heart rate strap and a cadence sensor, with Chrome on Windows',
    },
    {
      title: 'Should work',
      text: 'Other Bluetooth trainers with FTMS, in Chrome or Edge on Windows, macOS and Android',
    },
    {
      title: 'Does not work',
      text: 'Safari, Firefox, iPhone and iPad: they cannot reach Bluetooth sensors from a page',
    },
  ];
</script>

<svelte:head>
  <title>PedalPage – ride structured workouts from a web page</title>
  <meta
    name="description"
    content="Free indoor cycling app in the browser. It controls your Bluetooth smart trainer, rides .zwo workouts in ERG mode and saves a .fit file for Strava. No account."
  />
  <script
    data-goatcounter="https://pedalpage.goatcounter.com/count"
    async
    src="https://gc.zgo.at/count.js"
  ></script>
</svelte:head>

<!-- Links to the app load it anew, so the visitor counter never runs in the app. -->
<div class="landing" data-theme="cool-warm" data-sveltekit-reload>
  <header class="side">
    <div class="in">
      <span class="brand"><Logo size={36} /> PedalPage</span>
      <nav>
        <a href="#start">How it works</a>
        <a href="#need">What you need</a>
      </nav>
    </div>
  </header>

  <main>
    <section class="hero">
      <div class="side">
        <div class="in opening">
          <h1>Ride the workout, not the software</h1>
          <div class="lead">
            <p>
              PedalPage controls your smart trainer from a web page. Open a .zwo file, pedal, and it
              holds the watts. Free, no account.
            </p>
            <a class="open" href={resolve('/(app)/ride')}>Open the app</a>
            {#if !supported}
              <p class="unsupported">
                This browser cannot connect to a trainer. Use Chrome or Edge on a computer or an
                Android phone.
              </p>
            {/if}
          </div>
        </div>
      </div>
      <div class="skyline" aria-hidden="true">
        {#each skyline as [zone, length, height], i (i)}
          <div
            style:flex-grow={length}
            style:height="{height}%"
            style:background="var(--zone-{zone})"
          ></div>
        {/each}
      </div>
    </section>

    <section class="side dark">
      <div class="in shots">
        <img
          class="desk"
          src={asset('landing/ride.webp')}
          width="2160"
          height="1290"
          alt="A ride in PedalPage: the workout profile, the list of blocks, and large numbers for power, cadence, heart rate and time left"
        />
        <img
          class="phone"
          src={asset('landing/ride-phone.webp')}
          width="780"
          height="1600"
          alt="The same ride on a phone"
        />
      </div>
    </section>

    <section class="side part">
      <div class="in">
        <h2>What it does while you ride</h2>
        <div class="features">
          {#each features as { title, text } (title)}
            <div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          {/each}
        </div>
      </div>
    </section>

    <section class="side part blue" id="start">
      <div class="in">
        <h2>Three steps to the first block</h2>
        <ol>
          {#each steps as { title, text } (title)}
            <li>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          {/each}
        </ol>
      </div>
    </section>

    <section class="side part" id="need">
      <div class="in">
        <h2>What you need</h2>
        <dl>
          {#each needs as { title, text } (title)}
            <div>
              <dt>{title}</dt>
              <dd>{text}</dd>
            </div>
          {/each}
        </dl>
      </div>
    </section>
  </main>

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
  .landing {
    --ink: #121419;
    --soft: #4c5058;
    --line: #c9ccd1;

    overflow-x: clip;
    background: #ffffff;
    color: var(--ink);
    color-scheme: light;
    font-size: 18px;
  }

  :global(body:has(.landing)) {
    background: #ffffff;
  }

  .landing :focus-visible {
    outline-color: var(--ink);
  }

  .side {
    padding-inline: max(5vw, 20px);
  }

  .in {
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
    flex-grow: 1;
    gap: 10px;
    align-items: center;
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

  nav a {
    text-decoration: none;
  }

  a:hover {
    text-decoration: underline;
  }

  h1,
  h2,
  h3,
  p {
    margin: 0;
  }

  h1 {
    flex: 2 1 480px;
    min-width: 0;
    font-size: clamp(42px, 6vw, 76px);
    line-height: 1.02;
    text-wrap: balance;
  }

  h2 {
    margin-bottom: 28px;
    font-size: clamp(30px, 4vw, 44px);
    line-height: 1.1;
  }

  h3 {
    margin-bottom: 6px;
    font-size: 24px;
    font-weight: 600;
    line-height: 1.2;
  }

  .hero {
    padding-top: clamp(28px, 4vw, 56px);
  }

  .opening {
    display: flex;
    flex-wrap: wrap;
    gap: 20px 64px;
    align-items: end;
  }

  .lead {
    flex: 1 1 320px;
    min-width: 0;
    color: var(--soft);
    font-size: 21px;
    line-height: 1.4;
  }

  .open {
    display: inline-flex;
    align-items: center;
    min-height: 52px;
    margin-top: 20px;
    padding: 0 28px;
    border-radius: 10px;
    background: var(--ink);
    color: #ffffff;
    font-size: 20px;
    font-weight: 600;
    text-decoration: none;
  }

  .unsupported {
    margin-top: 16px;
    color: #a32a1a;
    font-size: 18px;
  }

  .skyline {
    display: flex;
    gap: 4px;
    align-items: flex-end;
    height: clamp(200px, 30vw, 420px);
    margin-top: clamp(24px, 3vw, 40px);
  }

  .skyline div {
    flex-basis: 0;
  }

  .dark {
    padding-block: clamp(36px, 5vw, 72px);
    background: var(--bg);
  }

  .shots {
    display: flex;
    flex-wrap: wrap;
    gap: 28px;
    align-items: center;
    justify-content: center;
  }

  img {
    display: block;
    min-width: 0;
    height: auto;
    border: 1px solid #3a3d44;
  }

  .desk {
    flex: 4 1 min(560px, 100%);
    width: 100%;
    border-radius: 14px;
  }

  .phone {
    flex: 1 1 200px;
    width: 200px;
    max-width: 270px;
    border-radius: 22px;
  }

  .part {
    padding-block: clamp(48px, 7vw, 96px);
  }

  .features {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
    gap: 32px 40px;
  }

  .features div {
    padding-top: 16px;
    border-top: 1px solid var(--line);
  }

  .features p,
  dd,
  footer {
    color: var(--soft);
  }

  .blue {
    background: var(--zone-2);
  }

  ol {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
    gap: 16px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    padding: 24px;
    border-radius: 14px;
    background: #ffffff;
  }

  dl {
    margin: 0;
  }

  dl div {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 24px;
    padding: 14px 0;
    border-top: 1px solid var(--line);
  }

  dt {
    flex: 0 0 150px;
    font-size: 20px;
    font-weight: 600;
  }

  dd {
    flex: 1 1 280px;
    margin: 0;
  }

  footer {
    border-top: 1px solid var(--line);
  }

  footer span {
    flex-grow: 1;
  }
</style>
