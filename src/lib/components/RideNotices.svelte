<script lang="ts">
  import { drinkDue, textAt } from '#lib/core/session/cues';
  import { ride, type RideView } from '#lib/ride.svelte';
  import { drinkEveryS } from '#lib/settings.svelte';

  let { view }: { view: RideView } = $props();

  const text = $derived(textAt(view.blocks, view.state.positionS));
  const drink = $derived(drinkDue(view.state.elapsedS, drinkEveryS()));
</script>

<div role="status">
  {#if view.hrHigh}
    <p class="warning">
      Heart rate over the limit
      {#if view.offeredW !== null}
        <button onclick={() => ride.easeOff()}>Ease to {view.offeredW} W</button>
      {/if}
    </p>
  {/if}
  {#if view.backRpm !== null}
    <p class="notice">Low cadence: the load is halved until {view.backRpm} rpm</p>
  {/if}
  {#if text}<p class="text">{text}</p>{/if}
  {#if drink}<p class="notice">Time to drink</p>{/if}
</div>

<style>
  div {
    display: grid;
    gap: 4px;
  }

  p {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
    align-items: center;
    justify-content: var(--notice-align, center);
    margin: 0;
    font-weight: 600;
  }

  .warning {
    color: var(--warning);
  }

  .notice {
    color: var(--notice);
  }

  .text {
    font-size: 20px;
    line-height: 1.3;
  }

  button {
    min-height: 34px;
    background: var(--warning);
    color: var(--bg);
    font-weight: 600;
  }

  @media (pointer: coarse) {
    button {
      min-height: 44px;
    }
  }

  button:hover:not(:disabled) {
    background: var(--text);
  }
</style>
