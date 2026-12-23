<script lang="ts">
  import { DEFAULT_WEIGHT_KG } from '#lib/core/speed';
  import { SOUND_SETS } from '#lib/core/sound-sets';
  import { THEME_GROUPS, THEMES } from '#lib/core/theme';
  import { playCue } from '#lib/services/sound';
  import { settings } from '#lib/settings.svelte';

  const options = $derived(settings.rideOptions);

  // Follow the stored values until edited, and again after an import.
  let ftpW = $derived(settings.ftpW);
  let weightKg = $derived(settings.weightKg);
  let message = $state('');
  let error = $state('');

  async function run(action: () => Promise<string>) {
    message = '';
    error = '';
    try {
      message = await action();
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
  }

  /** As it sounds in a ride: the last 3 seconds of a block, then the change. */
  function testBlockChange(change: 'harder' | 'easier') {
    (['countdown', 'countdown', 'countdown', change] as const).forEach((cue, i) =>
      setTimeout(() => playCue(cue, options), i * 1000),
    );
  }

  function saveRider(e: SubmitEvent) {
    e.preventDefault();
    const value = ftpW;
    if (value === undefined) return;
    void run(async () => {
      // An emptied number field gives null.
      await settings.setRider(value, weightKg ?? undefined);
      return 'Saved.';
    });
  }

  function importBackup(e: Event & { currentTarget: HTMLInputElement }) {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!file) return;
    void run(async () => {
      const { added, skipped } = await settings.importBackup(file);
      return `Backup imported: ${added} new rides, ${skipped} already here.`;
    });
  }

  function exportBackup() {
    void run(async () => {
      await settings.exportBackup();
      return 'Backup downloaded.';
    });
  }
</script>

<svelte:head><title>Settings – PedalPage</title></svelte:head>

<h1>Settings</h1>
{#if message}<p role="status">{message}</p>{/if}
{#if error}<p class="error" role="alert">{error}</p>{/if}

<h2>Rider</h2>
<form onsubmit={saveRider}>
  <label>
    Functional threshold power
    <input type="number" min="50" max="600" step="1" required bind:value={ftpW} /> W
  </label>
  <label>
    Weight
    <input type="number" min="30" max="200" step="0.1" bind:value={weightKg} /> kg
  </label>
  <button>Save</button>
</form>
<p>
  Speed and distance are computed from your power and weight on a flat road, because the speed of a
  trainer in ERG mode depends on the gear. Without a weight, {DEFAULT_WEIGHT_KG} kg is used.
</p>

<h2>During the ride</h2>
<div class="options">
  <label>
    <input
      type="checkbox"
      checked={options.sound}
      onchange={(e) => settings.setRideOptions({ sound: e.currentTarget.checked })}
    />
    Sounds: the last 3 seconds of a block, the change, the heart rate limit and drinking
  </label>
  <div class="indented" role="group" aria-label="Sound set">
    {#each SOUND_SETS as { id, name } (id)}
      <button
        aria-pressed={options.soundSet === id}
        onclick={() => {
          void settings.setRideOptions({ soundSet: id });
          playCue('harder', settings.rideOptions);
        }}
      >
        {name}
      </button>
    {/each}
  </div>
  <label class="indented">
    Volume
    <input
      type="range"
      min="5"
      max="100"
      step="5"
      value={options.volume}
      disabled={!options.sound}
      onchange={(e) => {
        void settings.setRideOptions({ volume: e.currentTarget.valueAsNumber });
        playCue('harder', settings.rideOptions);
      }}
    />
  </label>
  <p class="indented">
    Test sound:
    <button onclick={() => testBlockChange('harder')}>Harder block</button>
    <button onclick={() => testBlockChange('easier')}>Easier block</button>
    <button onclick={() => playCue('drink', options)}>Drink</button>
    <button onclick={() => playCue('heart-rate', options)}>Heart rate limit</button>
  </p>
  <label>
    <input
      type="checkbox"
      checked={options.drink}
      onchange={(e) => settings.setRideOptions({ drink: e.currentTarget.checked })}
    />
    Remind me to drink
  </label>
  <label class="indented">
    every
    <input
      type="number"
      min="1"
      max="120"
      step="1"
      value={options.drinkEveryMin}
      disabled={!options.drink}
      onchange={(e) => {
        const { valueAsNumber: minutes, validity } = e.currentTarget;
        if (validity.valid && minutes) void settings.setRideOptions({ drinkEveryMin: minutes });
        else e.currentTarget.valueAsNumber = options.drinkEveryMin;
      }}
    />
    minutes ridden
  </label>
  <label>
    <input
      type="checkbox"
      checked={options.cadenceGuard}
      onchange={(e) => settings.setRideOptions({ cadenceGuard: e.currentTarget.checked })}
    />
    Halve the load when my cadence drops below 60 rpm, until it is back at 75
  </label>
</div>

<h2>Theme</h2>
<div class="theme-groups">
  {#each THEME_GROUPS as group (group)}
    <div role="group" aria-label="{group} themes">
      <h3>{group}</h3>
      <div class="themes">
        {#each THEMES.filter((t) => t.group === group) as { id, name } (id)}
          <button
            data-theme={id}
            aria-pressed={settings.theme === id}
            onclick={() => run(async () => settings.setTheme(id).then(() => ''))}
          >
            {name}
            <span class="zones" aria-hidden="true">
              {#each [1, 2, 3, 4, 5, 6] as zone (zone)}
                <span style:background="var(--zone-{zone})"></span>
              {/each}
            </span>
          </button>
        {/each}
      </div>
    </div>
  {/each}
</div>

<h2>Backup</h2>
<p>
  Rides and settings live only in this browser. A backup moves them to another browser or computer.
  Importing adds the missing rides, keeps the existing ones, and takes over the FTP and weight of
  the backup.
</p>
<p><button onclick={exportBackup}>Export backup</button></p>
<label>
  Import backup: <input type="file" accept=".json,application/json" onchange={importBackup} />
</label>

<style>
  form {
    display: flex;
    flex-wrap: wrap;
    gap: 12px 24px;
    align-items: center;
  }

  .options {
    display: grid;
    gap: 8px;
    justify-items: start;
  }

  .indented {
    display: flex;
    flex-wrap: wrap;
    margin: 0;
    gap: 8px;
    align-items: center;
    padding-left: 24px;
  }

  .error {
    color: var(--error);
  }

  .theme-groups {
    display: flex;
    flex-wrap: wrap;
    gap: 16px 32px;
  }

  h3 {
    margin: 0 0 8px;
    font-size: 17px;
    font-weight: 600;
  }

  .themes {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
  }

  .themes button {
    padding: 10px 14px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    text-align: left;
  }

  button[aria-pressed='true'] {
    outline: 2px solid var(--text);
    outline-offset: 2px;
  }

  .zones {
    display: flex;
    margin-top: 6px;
  }

  .zones span {
    width: 26px;
    height: 18px;
  }

  input[type='number'] {
    width: 5em;
  }
</style>
