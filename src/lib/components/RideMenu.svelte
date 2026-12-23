<script lang="ts">
  import Icon from '#lib/components/Icon.svelte';
  import NavLinks from '#lib/components/NavLinks.svelte';
</script>

<!-- Takes the place of NavBar during a ride on small screens. -->
<button popovertarget="ride-menu" aria-label="Menu" title="Menu">
  <Icon path="M4 6h16v2H4zM4 11h16v2H4zM4 16h16v2H4z" />
</button>
<nav id="ride-menu" aria-label="Main" popover><NavLinks /></nav>

<style>
  button {
    display: grid;
    flex: none;
    place-items: center;
    width: 40px;
    padding: 0;
  }

  nav {
    inset: auto;
    margin: 6px 0;
    padding: 6px;
    border: 1px solid var(--border);
    border-radius: 10px;
    background: var(--surface);
    color: var(--text);
    position-area: bottom span-right;
  }

  nav:popover-open {
    display: grid;
    min-width: 150px;
  }

  @media (min-width: 981px) and (min-height: 501px) {
    button {
      display: none;
    }
  }
</style>
