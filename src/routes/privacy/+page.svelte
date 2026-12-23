<script lang="ts">
  import { ISSUES_URL } from '#lib/links';
</script>

<svelte:head><title>Privacy – PedalPage</title></svelte:head>

<div class="text">
  <h1>Privacy policy</h1>
  <p>In effect from 23 December 2026.</p>
  <p>
    <strong>Your rides stay on your device.</strong> PedalPage has no account and no server that receives
    your data. We cannot see your rides, your heart rate or your settings.
  </p>

  <h2>What is stored on your device</h2>
  <ul>
    <li>
      Your rides: power, heart rate, cadence, speed, the workout, and what you write after a ride.
    </li>
    <li>Your settings, such as FTP, weight, sounds and colors.</li>
    <li>
      A log of the connection to your devices, for finding faults. Every ride turns it on; you can
      turn it off on the Devices page. It is gone when you reload the page.
    </li>
    <li>A copy of the app itself, so that it works without internet.</li>
  </ul>
  <p>
    All this is in the storage of your browser. PedalPage sets no cookies. You can delete a ride on
    its page in the history, and everything by clearing the data of this site in the browser.
  </p>

  <h2>Bluetooth</h2>
  <p>
    The browser connects only to the devices you choose. What they measure goes to the app in your
    browser and nowhere else.
  </p>

  <h2>Files you save</h2>
  <p>
    Ride files, backups, logs and copied summaries leave the app only when you save or copy them.
    They can contain health data such as your heart rate, so think about who you give them to. If
    you upload a ride to a service such as Strava, the privacy policy of that service applies.
  </p>

  <h2>Hosting</h2>
  <p>
    The app is hosted on GitHub Pages. Like any web host, GitHub receives your IP address when your
    browser loads the app or looks for a new version. See the
    <a
      href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement"
      rel="external"
    >
      privacy statement of GitHub
    </a>.
  </p>

  <h2>Statistics and ads</h2>
  <p>There are no statistics, no tracking and no ads.</p>

  <h2>Changes and questions</h2>
  <p>
    If this policy changes, the new text and its date appear here. Ask your questions in the
    <a href={ISSUES_URL} rel="external">issues on GitHub</a>. They are public, so leave out personal
    and health data.
  </p>
</div>
