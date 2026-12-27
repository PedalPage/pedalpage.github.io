<!-- Changes the slope of the free blocks, the same in every place. -->
<script lang="ts">
  import { formatSlope } from '#lib/core/session/slope';
  import { settings } from '#lib/settings.svelte';

  interface Props {
    /** Shown above the value. */
    label?: string;
    /** After every step, with the new slope in percent. */
    onchange?: (percent: number) => void;
  }
  let { label, onchange }: Props = $props();

  function tilt(steps: number) {
    void settings.tilt(steps);
    onchange?.(settings.rideOptions.slope);
  }
</script>

<span class="stepper">
  <button type="button" aria-label="Easier slope" onclick={() => tilt(-1)}>−</button>
  <span class="value">
    {label}
    <output>{formatSlope(settings.rideOptions.slope)}</output>
  </span>
  <button type="button" aria-label="Harder slope" onclick={() => tilt(1)}>+</button>
</span>

<style>
  .stepper {
    display: inline-flex;
    gap: var(--slope-gap, 4px);
    align-items: center;
    text-align: center;
  }

  /* As wide as the longest value, so the buttons stay in place. */
  output {
    display: block;
    min-width: 3.4em;
    font-size: var(--slope-font, inherit);
    font-weight: 600;
    line-height: 1;
  }

  button {
    flex: none;
    width: var(--slope-button-width, 40px);
    height: var(--slope-button-height, 40px);
    padding: 0;
    font-size: var(--slope-font, 20px);
    line-height: 1;
    touch-action: manipulation;
  }
</style>
