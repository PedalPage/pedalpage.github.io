<script lang="ts">
  import { resolve } from '$app/paths';
</script>

<footer>
  <a href={resolve('/(site)/guide')} data-sveltekit-reload>Guide</a>
  <a href={resolve('/(app)/about')}>About</a>
  <a href={resolve('/(app)/privacy')}>Privacy</a>
  <a href={resolve('/(app)/terms')}>Terms</a>
</footer>

<style>
  footer {
    display: flex;
    gap: 20px;
    margin-top: 24px;
    padding: 12px 16px;
    border-top: 1px solid var(--border);
    color: var(--muted);
    font-size: 15px;
  }
</style>
