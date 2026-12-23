<script lang="ts">
  import { asset, resolve } from '$app/paths';
  import PageMeta from '#lib/components/PageMeta.svelte';
  import { ISSUES_URL, SOURCE_URL } from '#lib/links';

  const contents = [
    ['prepare', 'Before the first ride'],
    ['pair', 'Pair your devices'],
    ['ride', 'Ride a workout'],
    ['limit', 'Heart rate limit'],
    ['after', 'After the ride, and Strava'],
    ['ftp', 'Test your FTP'],
    ['backup', 'Keep your rides safe'],
    ['install', 'Install it, also on Android'],
    ['problems', 'When something does not work'],
  ];
</script>

<PageMeta
  title="Guide – PedalPage"
  description="How to pair a smart trainer with PedalPage, ride a .zwo workout, upload the ride to Strava, keep your rides safe, and what to do when something does not work."
  path="guide"
/>

<div class="side">
  <article class="in">
    <h1>Guide</h1>
    <p>
      From pairing the trainer to the ride on Strava. No trainer at hand? On the Devices page, press
      <strong>Use the simulator</strong> and try everything with simulated power, cadence and heart rate.
      The rides in the pictures are made up too.
    </p>
    <ul class="contents">
      {#each contents as [id, title] (id)}
        <li><a href="#{id}">{title}</a></li>
      {/each}
    </ul>

    <h2 id="prepare">Before the first ride</h2>
    <ol>
      <li>
        Open <a href={resolve('/(app)/ride')}>the app</a> in Chrome or Edge, on a computer or an Android
        phone. Safari and Firefox cannot connect to a trainer.
      </li>
      <li>
        On <a href={resolve('/(app)/settings')}>Settings</a>, enter your FTP and your weight. The
        targets of a workout are percentages of your FTP. The weight is for the speed and the
        distance.
      </li>
      <li>
        Get a workout in a <strong>.zwo</strong> file. There are a few in the
        <a href="{SOURCE_URL}/tree/main/samples/workouts" rel="external">samples on GitHub</a>.
      </li>
    </ol>

    <h2 id="pair">Pair your devices</h2>
    <ol>
      <li>Close other apps that use the trainer. Most trainers accept one connection at a time.</li>
      <li>Pedal a little to wake the trainer up, and put the heart rate strap on.</li>
      <li>
        On <a href={resolve('/(app)/devices')}>Devices</a>, press <strong>Connect</strong> on the Trainer
        card and choose your trainer in the window of the browser.
      </li>
      <li>
        Do the same for the heart rate monitor. The cadence sensor is optional, for trainers that do
        not send cadence.
      </li>
      <li>
        To see that it works, set 100 W at <strong>Test ERG</strong> and pedal, then press
        <strong>Release</strong>.
      </li>
    </ol>
    <img
      src={asset('landing/devices.webp')}
      width="1800"
      height="900"
      loading="lazy"
      alt="The Devices page with a connected trainer, heart rate monitor and cadence sensor, each with its live values"
    />

    <h2 id="ride">Ride a workout</h2>
    <ol>
      <li>
        On <a href={resolve('/(app)/ride')}>Ride</a>, choose the .zwo file. The workout opens right
        away; there is no start button.
      </li>
      <li>Pedal. The clock starts when you do, pauses when you stop, and goes on with you.</li>
      <li>
        The trainer holds the watts, so you only keep the cadence. A number that is off its target
        changes color.
      </li>
    </ol>
    <img
      src={asset('landing/ride.webp')}
      width="2160"
      height="1290"
      loading="lazy"
      alt="A ride: the workout profile on top, the list of blocks on the left, and power, cadence, heart rate and time left in the middle"
    />
    <ul>
      <li>
        <strong>Too hard or too easy?</strong> The − and + buttons change the watts and the length of
        a block, also of one that is still to come.
      </li>
      <li><strong>Previous and Next</strong> jump between the blocks.</li>
      <li>
        <strong>Floating window</strong> keeps the numbers on top of a video or another program. It is
        only for computers.
      </li>
      <li>
        <strong>Stop</strong> asks you to press it a second time, so a ride does not end by accident.
      </li>
      <li>
        If the browser closes during a ride, open the Ride page again: you can continue the ride or
        save it as it is.
      </li>
      <li>
        Sounds, the reminder to drink and the help at low cadence are on
        <a href={resolve('/(app)/settings')}>Settings</a>.
      </li>
    </ul>

    <h2 id="limit">Heart rate limit</h2>
    <p>
      Press the heart next to a block, and set the highest heart rate, from which minute it counts,
      and the watts to ease to. When you stay over the limit, the app warns you and offers the lower
      target with one button. It never lowers the load for this without asking.
    </p>

    <h2 id="after">After the ride, and Strava</h2>
    <p>
      The summary shows your averages, a chart, and each block with its target. Every ride is also
      on the <a href={resolve('/(app)/history')}>History</a> page.
    </p>
    <img
      src={asset('landing/report.webp')}
      width="1800"
      height="1500"
      loading="lazy"
      alt="The summary of a ride: time, distance and averages, with charts of power, heart rate and cadence"
    />
    <ol>
      <li>Press <strong>Download .fit</strong>.</li>
      <li>
        Upload the file at
        <a href="https://www.strava.com/upload/select" rel="external">strava.com/upload/select</a>.
        Strava lists it as a virtual ride.
      </li>
      <li>Type the title and choose the bike on Strava; a file cannot bring these with it.</li>
    </ol>

    <h2 id="ftp">Test your FTP</h2>
    <p>
      Ride the
      <a href="{SOURCE_URL}/blob/main/samples/workouts/ftp-test-20-min.zwo" rel="external">
        20 minute FTP test
      </a>. In the test itself the trainer does not hold the watts: you decide how hard you go. Ride
      the 20 minutes in full and without a pause. The summary then shows 95% of your average as the
      new FTP, and you choose whether to use it. Any workout with a free block of exactly 20 minutes
      works the same way.
    </p>

    <h2 id="backup">Keep your rides safe</h2>
    <p>
      Your rides are only in this browser, on this device. Clearing the data of the browser deletes
      them. On <a href={resolve('/(app)/settings')}>Settings</a>, press
      <strong>Export backup</strong> from time to time and keep the file. With
      <strong>Import backup</strong> you can bring the rides to another browser or computer.
    </p>

    <h2 id="install">Install it, also on Android</h2>
    <p>
      In Chrome or Edge, use the install button in the address bar. On Android it is in the menu of
      Chrome. After the first visit the app also starts without internet. On a phone, keep the app
      in front during the ride: Android can stop it in the background.
    </p>

    <h2 id="problems">When something does not work</h2>
    <dl>
      <dt>The trainer is not in the list</dt>
      <dd>
        Pedal to wake it up, and close every other app that may be connected to it, on your phone
        too. Check that Bluetooth is on. On Android, allow Chrome to use nearby devices.
      </dd>
      <dt>“This device has no … service”</dt>
      <dd>
        The device does not offer what the app needs. A trainer needs FTMS, the common standard for
        control over Bluetooth. An update of the trainer’s own software may add it.
      </dd>
      <dt>“This sensor measures speed only, not cadence”</dt>
      <dd>Some sensors have two modes. Its manual tells how to switch it to cadence.</dd>
      <dt>The targets are far too hard or too easy</dt>
      <dd>Check the FTP on Settings.</dd>
      <dt>There is no sound</dt>
      <dd>Try the test sounds on Settings, and the volume there and on the device.</dd>
      <dt>The history is empty</dt>
      <dd>
        Rides belong to one browser on one device. Open the app where you rode, or import a backup.
      </dd>
      <dt>Something else</dt>
      <dd>
        Download the log at the bottom of the Devices page before you reload the page, and
        <a href={ISSUES_URL} rel="external">describe the problem on GitHub</a>. What you write there
        is public, and the log contains your heart rate, so attach it only if that is fine with you.
      </dd>
    </dl>
  </article>
</div>

<style>
  article {
    padding: clamp(28px, 4vw, 56px) 0 clamp(48px, 7vw, 96px);
  }

  article > :is(p, ul, ol, dl) {
    max-width: 760px;
  }

  h1 {
    margin-bottom: 16px;
    font-size: clamp(42px, 6vw, 76px);
    line-height: 1.02;
  }

  h2 {
    margin: 56px 0 14px;
    font-size: clamp(28px, 3vw, 36px);
    line-height: 1.15;
  }

  ul,
  ol {
    margin: 0;
    padding-left: 1.3em;
  }

  li + li {
    margin-top: 8px;
  }

  .contents {
    margin-top: 24px;
    padding: 0;
    columns: 2 260px;
    list-style: none;
  }

  .contents li {
    margin: 0;
    break-inside: avoid;
  }

  .contents a {
    display: inline-block;
    padding: 6px 0;
  }

  img {
    display: block;
    width: 100%;
    max-width: 1000px;
    height: auto;
    margin: 28px 0;
    border: 1px solid var(--line);
    border-radius: 14px;
  }

  dl {
    margin: 0;
  }

  dt {
    margin-top: 20px;
    font-size: 20px;
    font-weight: 600;
  }

  dd {
    margin: 2px 0 0;
    color: var(--soft);
  }
</style>
