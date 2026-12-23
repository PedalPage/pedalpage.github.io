<script lang="ts">
  import type { Snippet } from 'svelte';
  import { devices } from '#lib/devices.svelte';
  import type { DeviceRole } from '#lib/services/types';

  interface Props {
    role: DeviceRole;
    title: string;
    values: { label: string; value: number | null | undefined; unit: string }[];
    children?: Snippet;
  }

  let { role, title, values, children }: Props = $props();

  const STATUS = {
    disconnected: 'Not connected',
    connecting: 'Connecting…',
    connected: 'Connected',
    reconnecting: 'Connection lost, reconnecting…',
  };

  const device = $derived(devices.state[role]);
</script>

<section>
  <h2>{title}</h2>
  <p class={['status', { connected: device.status === 'connected' }]}>
    {STATUS[device.status]}
    {#if device.status !== 'disconnected'}· {device.name}{/if}
  </p>
  {#if device.error}
    <p class="error" role="alert">{device.error}</p>
  {/if}

  {#if device.status === 'connected'}
    <dl>
      {#each values as { label, value, unit } (label)}
        <div>
          <dt>{label}</dt>
          <dd>{value == null ? '—' : Math.round(value)} <small>{unit}</small></dd>
        </div>
      {/each}
    </dl>
    {@render children?.()}
  {/if}

  {#if device.status === 'disconnected'}
    <button onclick={() => devices.connect(role)}>Connect</button>
  {:else}
    <button onclick={() => devices.disconnect(role)}>Disconnect</button>
  {/if}
</section>

<style>
  section {
    padding: 16px;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 8px;
  }

  h2 {
    margin: 0;
    font-size: 17px;
  }

  .status {
    margin: 4px 0 12px;
    color: var(--muted);
  }

  .status.connected {
    color: var(--ok);
  }

  .error {
    color: var(--error);
  }

  dl {
    display: flex;
    gap: 24px;
    margin: 0 0 12px;
  }

  dt {
    color: var(--muted);
    font-size: 13px;
  }

  dd {
    margin: 0;
    font-size: 28px;
    font-variant-numeric: tabular-nums;
  }

  small {
    font-size: 14px;
    color: var(--muted);
  }
</style>
