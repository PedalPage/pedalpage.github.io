<script lang="ts">
  import Icon from '#lib/components/Icon.svelte';
  import StopButton from '#lib/components/StopButton.svelte';
  import type { SessionState } from '#lib/core/session/session';
  import { ride } from '#lib/ride.svelte';

  let { session, labels = false }: { session: SessionState; labels?: boolean } = $props();

  const paused = $derived(session.status === 'paused');
  const pauseLabel = $derived(paused ? 'Resume' : 'Pause');
</script>

<div class={{ labels }}>
  <button
    class="main"
    aria-label={pauseLabel}
    title={pauseLabel}
    disabled={session.status === 'armed'}
    onclick={() => ride.press(paused ? 'resume' : 'pause')}
  >
    <Icon path={paused ? 'M7 4v16l13-8z' : 'M6 5h4v14H6zM14 5h4v14h-4z'} />
    {#if labels}{pauseLabel}{/if}
  </button>
  <StopButton {labels} />
</div>

<style>
  div {
    display: flex;
    gap: 6px;
  }

  button {
    display: flex;
    gap: 8px;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    padding: 0;
  }

  .labels {
    gap: 10px;
  }

  .labels .main {
    width: auto;
    min-width: 130px;
    height: 48px;
    padding: 0 20px;
    font-weight: 600;
  }

  .main,
  .main:hover:not(:disabled) {
    background: var(--text);
    color: var(--bg);
  }
</style>
