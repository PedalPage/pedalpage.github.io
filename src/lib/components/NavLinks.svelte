<script lang="ts">
  import { resolve } from '$app/paths';
  import { page } from '$app/state';

  const current = (path: string) => (page.url.pathname.startsWith(path) ? 'page' : undefined);
</script>

<a href={resolve('/(app)/ride')} aria-current={current(resolve('/(app)/ride'))}>Ride</a>
<a href={resolve('/(app)/history')} aria-current={current(resolve('/(app)/history'))}>History</a>
<a href={resolve('/(app)/devices')} aria-current={current(resolve('/(app)/devices'))}>Devices</a>
<a href={resolve('/(app)/settings')} aria-current={current(resolve('/(app)/settings'))}>Settings</a>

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
