<script lang="ts">
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import Icon from '#lib/components/Icon.svelte';

  const links = [
    {
      href: resolve('/(app)/ride'),
      label: 'Ride',
      icon: 'M9.5 16a4 4 0 1 1-8 0a4 4 0 1 1 8 0M22.5 16a4 4 0 1 1-8 0a4 4 0 1 1 8 0M5.5 16h6l4-7.5H9zM11.5 16l-3-9M7 7h3.5M18.5 16L14.8 5.5h2.7',
    },
    {
      href: resolve('/(app)/history'),
      label: 'History',
      icon: 'M3 21h18M6 17v-5M12 17V5M18 17V9',
    },
    {
      href: resolve('/(app)/devices'),
      label: 'Devices',
      icon: 'M12 12h.01M8.5 15.5a5 5 0 0 1 0-7M15.5 8.5a5 5 0 0 1 0 7M5.6 18.4a9 9 0 0 1 0-12.8M18.4 5.6a9 9 0 0 1 0 12.8',
    },
    {
      href: resolve('/(app)/settings'),
      label: 'Settings',
      icon: 'M4 7h9M17 7h3M4 17h3M11 17h9M17 7a2 2 0 1 1-4 0a2 2 0 1 1 4 0M11 17a2 2 0 1 1-4 0a2 2 0 1 1 4 0',
    },
  ];
</script>

{#each links as { href, label, icon } (href)}
  <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved in the list above -->
  <a {href} aria-current={page.url.pathname.startsWith(href) ? 'page' : undefined}>
    <Icon path={icon} line size={24} />
    {label}
  </a>
{/each}

<style>
  a {
    display: flex;
    gap: 10px;
    align-items: center;
    padding: 8px 10px;
    border-radius: 8px;
    color: var(--muted);
    text-decoration: none;
  }

  a:hover,
  [aria-current] {
    background: var(--button);
    color: var(--text);
  }
</style>
