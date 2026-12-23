<script lang="ts">
  import { resolve } from '$app/paths';
  import BackupReminder from '#lib/components/BackupReminder.svelte';
  import OtherRides from '#lib/components/OtherRides.svelte';
  import { formatDuration } from '#lib/core/workout/describe';
  import { rideStore } from '#lib/settings.svelte';

  async function load() {
    // An unfinished ride is running, or waits for a decision on the ride page.
    const finished = (await rideStore.sessions()).filter((s) => s.finished);
    return Promise.all(
      finished.map(async (session) => ({
        session,
        riddenS: await rideStore.riddenSeconds(session.id),
      })),
    );
  }
</script>

<svelte:head><title>History – PedalPage</title></svelte:head>

<h1>History</h1>
<BackupReminder />
<OtherRides />
{#await load() then rides}
  {#if rides.length === 0}
    <p>No rides yet. <a href={resolve('/(app)/ride')}>Ride a workout</a></p>
  {:else}
    <div class="scroll">
      <table>
        <thead><tr><th>Started</th><th>Workout</th><th>Ridden</th></tr></thead>
        <tbody>
          {#each rides as { session, riddenS } (session.id)}
            <tr>
              <td>{new Date(session.startedAt).toLocaleString()}</td>
              <td class="name">
                <a href={resolve('/(app)/history/[id]', { id: String(session.id) })}>
                  {session.workout.name}
                </a>
              </td>
              <td>{formatDuration(riddenS)}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
{:catch e}
  <p role="alert">The rides could not be read: {e.message}</p>
{/await}

<style>
  table {
    border-collapse: collapse;
    font-variant-numeric: tabular-nums;
  }

  th,
  td {
    padding: 8px 24px 8px 0;
    border-bottom: 1px solid var(--border);
    text-align: left;
  }

  /* Long names wrap also on a phone. */
  td.name {
    white-space: normal;
  }

  th {
    color: var(--muted);
    font-size: 13px;
  }
</style>
