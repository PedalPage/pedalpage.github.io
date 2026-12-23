<script lang="ts">
  import { compareRides, hrTrend, sameWorkout, type RideData } from '#lib/core/compare';
  import type { RecordedSession } from '#lib/core/recording';
  import type { BlockAverages } from '#lib/core/session/block-stats';
  import { blockName } from '#lib/core/workout/describe';
  import { rideStore } from '#lib/settings.svelte';

  let { session, samples }: RideData = $props();

  let chosen = $state<number>();

  async function earlierRides(): Promise<RecordedSession[]> {
    return (await rideStore.sessions()).filter(
      (s) =>
        s.finished && s.startedAt < session.startedAt && sameWorkout(s.workout, session.workout),
    );
  }

  const date = (s: RecordedSession) => new Date(s.startedAt).toLocaleDateString();
  const round = (v: number | null) => (v === null ? '—' : String(Math.round(v)));

  function difference(now: number | null, before: number | null): string {
    if (now === null || before === null) return '';
    const d = Math.round(now - before);
    return d > 0 ? `+${d}` : d < 0 ? `−${-d}` : '±0';
  }

  const METRICS: { key: keyof BlockAverages; name: string }[] = [
    { key: 'powerW', name: 'Power, W' },
    { key: 'hrBpm', name: 'Heart rate, bpm' },
    { key: 'cadenceRpm', name: 'Cadence, rpm' },
  ];
</script>

{#await earlierRides() then earlier}
  {#if earlier.length > 0}
    {@render comparison(earlier, earlier.find((s) => s.id === chosen) ?? earlier[0])}
  {/if}
{/await}

{#snippet comparison(earlier: RecordedSession[], other: RecordedSession)}
  <section aria-label="Comparison with an earlier ride">
    <h2>Compared with an earlier ride</h2>
    <label>
      The same workout on
      <select value={other.id} onchange={(e) => (chosen = Number(e.currentTarget.value))}>
        {#each earlier as s (s.id)}<option value={s.id}>{date(s)}</option>{/each}
      </select>
    </label>
    {#if other.ftpW !== session.ftpW}
      <p class="doubt">
        The FTP was {other.ftpW} W then and {session.ftpW} W now, so the targets differ.
      </p>
    {/if}
    {#await rideStore.samples(other.id) then before}
      <div class="scroll">
        <table>
          <thead>
            <tr>
              <th>Block</th>
              {#each METRICS as { key, name } (key)}<th>{name}</th>{/each}
              <th>Not quite comparable</th>
            </tr>
          </thead>
          <tbody>
            {#each compareRides({ session, samples }, { session: other, samples: before }) as row (row.block.index)}
              <tr>
                <td>{blockName(row.block)}</td>
                {#each METRICS as { key } (key)}
                  <td>
                    {round(row.before[key])} → <strong>{round(row.now[key])}</strong>
                    <span class={key === 'hrBpm' ? hrTrend(row.now[key], row.before[key]) : ''}>
                      {difference(row.now[key], row.before[key])}
                    </span>
                  </td>
                {/each}
                <td class="doubt">{row.doubts.join(', ')}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/await}
    <p class="hint">Heart rate differences under 3 bpm are noise and stay gray.</p>
  </section>
{/snippet}

<style>
  p {
    margin: 8px 0;
  }

  table {
    border-collapse: collapse;
  }

  th,
  td {
    padding: 6px 24px 6px 0;
    border-bottom: 1px solid var(--border);
    text-align: left;
  }

  th {
    color: var(--muted);
    font-size: 13px;
  }

  strong {
    font-weight: 600;
  }

  td span,
  .hint {
    color: var(--muted);
    font-size: 14px;
  }

  td .lower {
    color: var(--ok);
  }

  td .higher {
    color: var(--warning);
  }

  .doubt {
    color: var(--notice);
  }

  select {
    min-height: 36px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--surface);
    color: inherit;
    font: inherit;
  }
</style>
