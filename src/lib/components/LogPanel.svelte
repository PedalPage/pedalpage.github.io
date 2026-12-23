<script lang="ts">
  import { tick } from 'svelte';
  import { devices } from '#lib/devices.svelte';
  import { eventLog } from '#lib/services/event-log';

  const SHOWN_LINES = 500;
  const REFRESH_MS = 500;

  let text = $state('');
  // A log that was switched off stays in view.
  const shown = $derived(devices.logging || eventLog.tail(1) !== '');

  function clear() {
    eventLog.clear();
    text = eventLog.tail(SHOWN_LINES);
  }

  /** Follows the log while scrolled to the end; scrolling up freezes it for reading. */
  function follow(area: HTMLTextAreaElement) {
    const refresh = async () => {
      if (area.scrollHeight - area.scrollTop - area.clientHeight > 20) return;
      text = eventLog.tail(SHOWN_LINES);
      await tick();
      area.scrollTop = area.scrollHeight;
    };
    void refresh();
    const timer = setInterval(refresh, REFRESH_MS);
    return () => clearInterval(timer);
  }
</script>

<h2>Diagnostic log</h2>
<p>
  Records Bluetooth traffic to help find problems. Every ride turns it on. It stays in this tab
  until you download it; reloading the page starts a new log.
</p>
<label>
  <input
    type="checkbox"
    checked={devices.logging}
    onchange={(e) => devices.setLogging(e.currentTarget.checked)}
  /> Record log
</label>
<button onclick={() => devices.downloadLog()}>Download log</button>

{#if shown}
  <textarea readonly wrap="off" aria-label="Log" value={text} {@attach follow}></textarea>
  <p class="hint">
    Shows the last {SHOWN_LINES} lines; the download has all. Scroll up to pause, back down to continue.
  </p>
  <p class="clear"><button onclick={clear}>Clear log</button></p>
{/if}

<style>
  textarea {
    display: block;
    width: 100%;
    height: 420px;
    margin-top: 12px;
    padding: 8px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--surface);
    color: var(--text);
    font:
      12px/1.5 ui-monospace,
      Consolas,
      monospace;
  }

  /* Far from the download button, so it is not pressed by mistake. */
  .clear {
    text-align: right;
  }

  .hint {
    margin: 4px 0;
    color: var(--muted);
    font-size: 13px;
  }
</style>
