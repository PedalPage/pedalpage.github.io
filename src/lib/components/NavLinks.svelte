<script lang="ts">
  import { resolve } from '$app/paths';
  import { page } from '$app/state';

  const current = (path: string) => (page.url.pathname.startsWith(path) ? 'page' : undefined);
</script>

<a href={resolve('/ride')} aria-current={current(resolve('/ride'))}>Ride</a>
<a href={resolve('/history')} aria-current={current(resolve('/history'))}>History</a>
<a href={resolve('/devices')} aria-current={current(resolve('/devices'))}>Devices</a>
<a href={resolve('/settings')} aria-current={current(resolve('/settings'))}>Settings</a>

<style>
  a {
    padding: 5px 10px;
    border-radius: 6px;
    color: var(--muted);
    text-decoration: none;
  }

  a:hover,
  [aria-current] {
    color: var(--text);
  }

  a:hover {
    background: var(--button);
  }
</style>
