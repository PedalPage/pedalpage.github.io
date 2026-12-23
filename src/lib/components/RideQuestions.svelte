<script lang="ts">
  import type { RecordedSample, RecordedSession, RideNotes } from '#lib/core/recording';
  import { summaryText } from '#lib/core/summary-text';
  import { rideStore } from '#lib/settings.svelte';

  let { session, samples }: { session: RecordedSession; samples: RecordedSample[] } = $props();

  let notes = $derived<RideNotes>(session.notes ?? {});
  let message = $state('');

  const NUMBERS = [
    { key: 'temperatureC', label: 'Room', unit: '°C', min: -10, max: 50, step: 0.5 },
    { key: 'drinkMl', label: 'Drink', unit: 'ml', min: 0, max: 10000, step: 1 },
    { key: 'sleepH', label: 'Sleep', unit: 'hours', min: 0, max: 24, step: 0.25 },
    { key: 'effort', label: 'Effort', unit: 'of 10', min: 1, max: 10, step: 1 },
  ] as const;

  async function save(changes: RideNotes) {
    notes = { ...notes, ...changes };
    try {
      await rideStore.updateNotes(session.id, notes);
      message = 'Saved.';
    } catch (e) {
      message = `Saving failed: ${e instanceof Error ? e.message : e}`;
    }
  }

  function saveNumber(key: (typeof NUMBERS)[number]['key'], input: HTMLInputElement) {
    if (!input.reportValidity()) return;
    void save({ [key]: input.value === '' ? undefined : input.valueAsNumber });
  }

  async function copy() {
    const startedAt = new Date(session.startedAt).toLocaleString();
    try {
      await navigator.clipboard.writeText(summaryText(session, samples, notes, startedAt));
      message = 'Summary copied.';
    } catch {
      message = 'The browser did not allow copying.';
    }
  }
</script>

<section aria-label="About the ride">
  <div class="fields">
    {#each NUMBERS as { key, label, unit, min, max, step } (key)}
      <label>
        {label}
        <input
          type="number"
          {min}
          {max}
          {step}
          value={notes[key] ?? ''}
          onchange={(e) => saveNumber(key, e.currentTarget)}
        />
        {unit}
      </label>
    {/each}
  </div>
  <label class="notes">
    Notes
    <textarea
      rows="2"
      value={notes.text ?? ''}
      onchange={(e) => save({ text: e.currentTarget.value.trim() || undefined })}></textarea>
  </label>
  <p>
    <button onclick={copy}>Copy summary</button>
    <span role="status">{message}</span>
  </p>
</section>

<style>
  section {
    display: grid;
    gap: 10px;
    max-width: 760px;
    margin: 12px 0;
    padding: 14px 20px;
    border-radius: 12px;
    background: var(--surface);
  }

  .fields {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 24px;
  }

  input {
    width: 5em;
  }

  .notes {
    display: grid;
  }

  textarea {
    padding: 8px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg);
    color: inherit;
    font: inherit;
    resize: vertical;
  }

  p {
    margin: 0;
  }

  span {
    margin-left: 8px;
    color: var(--muted);
  }
</style>
