<script lang="ts">
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import ReportHeader from '#lib/components/ReportHeader.svelte';
  import RideReport from '#lib/components/RideReport.svelte';
  import { rideStore } from '#lib/settings.svelte';

  const id = $derived(Number(page.params.id));

  async function load(rideId: number) {
    const session = await rideStore.session(rideId);
    return session?.finished ? { session, samples: await rideStore.samples(rideId) } : null;
  }

  async function remove(name: string) {
    if (!confirm(`Delete the ride "${name}"? This cannot be undone.`)) return;
    await rideStore.deleteSession(id);
    await goto(resolve('/(app)/history'));
  }
</script>

<svelte:head><title>Ride details – PedalPage</title></svelte:head>

<p><a href={resolve('/(app)/history')}>All rides</a></p>
{#await load(id) then ride}
  {#if ride}
    <ReportHeader title={ride.session.workout.name} {ride} />
    <p>{new Date(ride.session.startedAt).toLocaleString()} · FTP {ride.session.ftpW} W</p>
    <RideReport {...ride} />
    <button onclick={() => remove(ride.session.workout.name)}>Delete this ride</button>
  {:else}
    <h1>Ride not found</h1>
    <p>Rides are stored in the browser they were ridden in.</p>
  {/if}
{:catch e}
  <p role="alert">The ride could not be read: {e.message}</p>
{/await}
